/**
 * TechMart — Razorpay Payment Gateway Service
 * Demonstrates: Test Mode SDK Integration, HMAC SHA256 Signature Verification,
 * Timing-Safe Comparison, Webhook Idempotency, and Payment Failure Recovery
 *
 * Security Rules:
 * - Never exposes RAZORPAY_KEY_SECRET or RAZORPAY_WEBHOOK_SECRET.
 * - Never prints credentials in console logs.
 * - Never trusts client-supplied amounts, currency, or payment success flags.
 */

const crypto = require('crypto');
const Razorpay = require('razorpay');
const config = require('../config/environment');
const Order = require('../models/Order');
const WebhookEvent = require('../models/WebhookEvent');
const orderService = require('./orderService');

// Optional mock client override strictly for isolated automated tests (TEST_MODE=true)
let testMockClient = null;

function setTestRazorpayClient(mockClient) {
  if (process.env.TEST_MODE === 'true') {
    testMockClient = mockClient;
  }
}

function getRazorpayClient() {
  if (process.env.TEST_MODE === 'true' && testMockClient) {
    return testMockClient;
  }

  if (!config.razorpay.isConfigured) {
    const err = new Error('Razorpay payment gateway is not configured on this server. You may use Pay on Delivery instead.');
    err.status = 503;
    throw err;
  }

  return new Razorpay({
    key_id: config.razorpay.keyId,
    key_secret: config.razorpay.keySecret
  });
}

/**
 * Performs timing-safe equality comparison on two hex/UTF-8 strings
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Generates and verifies HMAC SHA256 payment signature
 * Signature payload: `${razorpayOrderId}|${razorpayPaymentId}`
 */
function verifyPaymentSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const secret = config.razorpay.keySecret;
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  return timingSafeEqualStr(expected, String(razorpaySignature).trim());
}

/**
 * Verifies Razorpay webhook X-Razorpay-Signature against raw request Buffer
 */
function verifyWebhookSignature({ rawBody, signature }) {
  const webhookSecret = config.razorpay.webhookSecret;
  if (!webhookSecret || !rawBody || !signature) {
    return false;
  }

  const payloadBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(payloadBuffer)
    .digest('hex');

  return timingSafeEqualStr(expected, String(signature).trim());
}

/**
 * Returns public safe payment configuration (never returns secrets)
 */
function getPublicPaymentConfig() {
  return {
    razorpayEnabled: config.razorpay.isConfigured || Boolean(process.env.TEST_MODE === 'true' && testMockClient),
    mode: config.razorpay.isTestMode ? 'test' : 'live',
    keyId: config.razorpay.isConfigured ? config.razorpay.keyId : null,
    currency: 'INR',
    codEnabled: true
  };
}

/**
 * Creates a pending TechMart order (or prepares retry for existing pending/failed order)
 * and creates a linked Razorpay order using server-calculated total in paise.
 */
async function createPaymentOrder({ userId, items, shippingAddress, idempotencyKey, orderId }) {
  if (!userId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  const rzpClient = getRazorpayClient();

  let orderDoc;

  if (orderId) {
    // Payment Retry Flow on an existing order owned by user
    orderDoc = await Order.findOne({ orderId: String(orderId).trim(), userId });
    if (!orderDoc) {
      const err = new Error(`Order '${orderId}' not found.`);
      err.status = 404;
      throw err;
    }
    if (orderDoc.paymentProvider === 'cod') {
      const err = new Error('Pay on Delivery orders do not support online payment gateway retry.');
      err.status = 400;
      throw err;
    }
    if (orderDoc.paymentStatus === 'paid' || orderDoc.paymentStatus === 'refunded') {
      const err = new Error(`Order '${orderId}' has already been paid.`);
      err.status = 409;
      throw err;
    }
    if (orderDoc.orderStatus === 'cancelled') {
      const err = new Error(`Cancelled order '${orderId}' cannot be retried.`);
      err.status = 400;
      throw err;
    }

    // Ensure stock reservation is active before retrying payment
    await orderService.ensureOrderReservationForRetry(orderDoc);
  } else {
    // New online checkout attempt: create authoritative pending order + reserve stock
    orderDoc = await orderService.createPendingOnlineOrder({
      userId,
      items,
      shippingAddress,
      idempotencyKey
    });

    // If idempotent replay already has an active pending razorpayOrderId or is paid, return safely
    if (orderDoc.paymentStatus === 'paid') {
      return {
        alreadyPaid: true,
        keyId: config.razorpay.keyId || null,
        isTestMode: config.razorpay.isTestMode,
        orderId: orderDoc.orderId,
        razorpayOrderId: orderDoc.razorpayOrderId,
        amount: Math.round(orderDoc.totalAmount * 100),
        currency: 'INR',
        order: orderDoc.toJSON()
      };
    }

    if (orderDoc.orderStatus === 'cancelled') {
      const err = new Error(`Cancelled order '${orderDoc.orderId}' cannot be retried.`);
      err.status = 400;
      throw err;
    }

    if (orderDoc.paymentStatus === 'failed') {
      await orderService.ensureOrderReservationForRetry(orderDoc);
    }

    if (orderDoc.razorpayOrderId && orderDoc.paymentStatus === 'pending') {
      return {
        alreadyPaid: false,
        keyId: config.razorpay.keyId || null,
        isTestMode: config.razorpay.isTestMode,
        orderId: orderDoc.orderId,
        razorpayOrderId: orderDoc.razorpayOrderId,
        amount: Math.round(orderDoc.totalAmount * 100),
        currency: 'INR',
        order: orderDoc.toJSON()
      };
    }
  }

  const amountInPaise = Math.round(Number(orderDoc.totalAmount) * 100);
  if (!Number.isInteger(amountInPaise) || amountInPaise <= 0) {
    const err = new Error('Invalid calculated payment amount.');
    err.status = 400;
    throw err;
  }

  let rzpOrder;
  try {
    rzpOrder = await rzpClient.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderDoc.orderId,
      notes: {
        orderId: orderDoc.orderId,
        userId
      }
    });
  } catch (sdkErr) {
    // Mark failure reason & release reservation so stock is not stranded
    orderDoc.paymentStatus = 'failed';
    orderDoc.paymentFailureReason = 'Payment gateway order creation failed.';
    await orderDoc.save();
    await orderService.releaseOrderReservation(orderDoc, 'razorpay_order_create_failed');

    const err = new Error(sdkErr?.error?.description || sdkErr?.message || 'Unable to initialize Razorpay payment.');
    err.status = 502;
    throw err;
  }

  if (!rzpOrder || !rzpOrder.id || rzpOrder.currency !== 'INR' || Number(rzpOrder.amount) !== amountInPaise) {
    orderDoc.paymentStatus = 'failed';
    orderDoc.paymentFailureReason = 'Gateway returned mismatched currency or amount.';
    await orderDoc.save();
    await orderService.releaseOrderReservation(orderDoc, 'razorpay_amount_mismatch');

    const err = new Error('Payment gateway returned invalid order currency or amount.');
    err.status = 502;
    throw err;
  }

  orderDoc.razorpayOrderId = rzpOrder.id;
  orderDoc.paymentStatus = 'pending';
  orderDoc.paymentFailureReason = null;
  await orderDoc.save();

  return {
    alreadyPaid: false,
    keyId: config.razorpay.keyId || null,
    isTestMode: config.razorpay.isTestMode,
    orderId: orderDoc.orderId,
    razorpayOrderId: rzpOrder.id,
    amount: amountInPaise,
    currency: 'INR',
    order: orderDoc.toJSON()
  };
}

/**
 * Verifies Razorpay Checkout signature & marks TechMart order paid
 */
async function verifyAndCompletePayment({
  userId,
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) {
  if (!userId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    const err = new Error('Missing required Razorpay verification fields (orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature).');
    err.status = 400;
    throw err;
  }

  const order = await Order.findOne({ orderId: String(orderId).trim(), userId });
  if (!order) {
    const err = new Error(`Order '${orderId}' not found.`);
    err.status = 404;
    throw err;
  }

  if (order.paymentProvider === 'cod') {
    const err = new Error('Pay on Delivery orders cannot be verified as online payments.');
    err.status = 400;
    throw err;
  }

  if (order.orderStatus === 'cancelled') {
    const err = new Error('Cancelled order cannot be confirmed via payment verification.');
    err.status = 409;
    throw err;
  }

  if (!order.razorpayOrderId || order.razorpayOrderId !== String(razorpayOrderId).trim()) {
    const err = new Error('Razorpay order ID does not match the expected order.');
    err.status = 400;
    throw err;
  }

  const cleanPaymentId = String(razorpayPaymentId).trim();

  // Prevent payment identifier reuse across unrelated orders
  const reusedOrder = await Order.findOne({
    razorpayPaymentId: cleanPaymentId,
    orderId: { $ne: order.orderId }
  });
  if (reusedOrder) {
    const err = new Error('This Razorpay payment ID is already associated with another order.');
    err.status = 409;
    throw err;
  }

  // Idempotent duplicate callback handling
  if (order.paymentStatus === 'paid') {
    if (order.razorpayPaymentId === cleanPaymentId) {
      return {
        alreadyProcessed: true,
        order: order.toJSON()
      };
    }
    const err = new Error('Order has already been paid using a different payment transaction.');
    err.status = 409;
    throw err;
  }

  // Verify HMAC SHA256 signature using server secret
  const isSignatureValid = verifyPaymentSignature({
    razorpayOrderId: order.razorpayOrderId,
    razorpayPaymentId: cleanPaymentId,
    razorpaySignature
  });

  if (!isSignatureValid) {
    order.paymentStatus = 'failed';
    order.paymentFailureReason = 'Invalid Razorpay payment signature verification.';
    await order.save();
    await orderService.releaseOrderReservation(order, 'invalid_signature');

    const err = new Error('Payment signature verification failed. Order has not been confirmed.');
    err.status = 400;
    throw err;
  }

  // Commit warehouse stock reservation safely (atomic guard prevents double decrement)
  await orderService.commitOrderReservation(order);

  order.paymentStatus = 'paid';
  order.orderStatus = order.orderStatus === 'pending_payment' ? 'placed' : order.orderStatus;
  order.razorpayPaymentId = cleanPaymentId;
  order.paymentVerifiedAt = new Date();
  order.paymentFailureReason = null;
  await order.save();

  return {
    alreadyProcessed: false,
    order: order.toJSON()
  };
}

/**
 * Handles client-reported Razorpay payment failure or modal dismissal
 */
async function recordPaymentFailure({ userId, orderId, razorpayOrderId, reason }) {
  if (!userId || !orderId) {
    const err = new Error('Order ID is required.');
    err.status = 400;
    throw err;
  }

  const order = await Order.findOne({ orderId: String(orderId).trim(), userId });
  if (!order) {
    const err = new Error(`Order '${orderId}' not found.`);
    err.status = 404;
    throw err;
  }

  if (order.paymentProvider === 'cod') {
    const err = new Error('Cannot record online payment failure on a COD order.');
    err.status = 400;
    throw err;
  }

  if (razorpayOrderId && order.razorpayOrderId && order.razorpayOrderId !== razorpayOrderId) {
    const err = new Error('Razorpay order ID mismatch.');
    err.status = 400;
    throw err;
  }

  // Never downgrade an already verified paid order
  if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') {
    return { order: order.toJSON(), downgraded: false };
  }

  order.paymentStatus = 'failed';
  order.paymentFailureReason = String(reason || 'Payment failed or was cancelled by the customer.').slice(0, 300);
  await order.save();

  // Release reserved warehouse units so other shoppers can purchase them
  await orderService.releaseOrderReservation(order, 'payment_failed');

  return { order: order.toJSON(), downgraded: true };
}

/**
 * Processes Razorpay webhooks idempotently using raw request body signature check
 */
async function processWebhook({ rawBody, signature, eventId, payload }) {
  const isValid = verifyWebhookSignature({ rawBody, signature });
  if (!isValid) {
    const err = new Error('Invalid Razorpay webhook signature.');
    err.status = 401;
    throw err;
  }

  if (!payload || typeof payload !== 'object' || !payload.event) {
    const err = new Error('Malformed webhook payload.');
    err.status = 400;
    throw err;
  }

  const eventType = String(payload.event);
  const paymentEntity = payload.payload?.payment?.entity || null;
  const orderEntity = payload.payload?.order?.entity || null;
  const refundEntity = payload.payload?.refund?.entity || null;

  const rzpOrderId = paymentEntity?.order_id || orderEntity?.id || refundEntity?.order_id || null;
  const rzpPaymentId = paymentEntity?.id || refundEntity?.payment_id || null;
  const derivedEventId = eventId
    ? String(eventId).trim()
    : `evt_${eventType}_${rzpPaymentId || rzpOrderId || 'unknown'}_${payload.created_at || ''}`;

  // Atomic check for duplicate webhook event
  const existingEvt = await WebhookEvent.findOne({ eventId: derivedEventId });
  if (existingEvt) {
    return { processed: false, duplicate: true, eventType, eventId: derivedEventId };
  }

  let targetOrder = null;
  if (rzpOrderId) {
    targetOrder = await Order.findOne({ razorpayOrderId: rzpOrderId });
  } else if (rzpPaymentId) {
    targetOrder = await Order.findOne({ razorpayPaymentId: rzpPaymentId });
  }

  if (targetOrder && targetOrder.paymentProvider === 'razorpay') {
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const entityAmount = Number(paymentEntity?.amount || orderEntity?.amount_paid || orderEntity?.amount);
      const entityCurrency = paymentEntity?.currency || orderEntity?.currency || 'INR';
      const expectedPaise = Math.round(Number(targetOrder.totalAmount) * 100);

      if (entityCurrency !== 'INR' || (!isNaN(entityAmount) && entityAmount !== expectedPaise)) {
        targetOrder.paymentFailureReason = `Webhook amount/currency mismatch (expected ${expectedPaise} INR, received ${entityAmount} ${entityCurrency}).`;
        await targetOrder.save();
        const err = new Error('Webhook payment amount or currency mismatch.');
        err.status = 400;
        throw err;
      }

      if (rzpPaymentId) {
        const reusedOrder = await Order.findOne({
          razorpayPaymentId: rzpPaymentId,
          orderId: { $ne: targetOrder.orderId }
        });
        if (reusedOrder) {
          const err = new Error('Webhook payment ID belongs to another order.');
          err.status = 409;
          throw err;
        }
      }

      if (
        targetOrder.paymentStatus !== 'paid' &&
        targetOrder.paymentStatus !== 'refunded' &&
        targetOrder.orderStatus !== 'cancelled'
      ) {
        await orderService.commitOrderReservation(targetOrder);
        targetOrder.paymentStatus = 'paid';
        targetOrder.orderStatus = targetOrder.orderStatus === 'pending_payment' ? 'placed' : targetOrder.orderStatus;
        if (rzpPaymentId) targetOrder.razorpayPaymentId = rzpPaymentId;
        targetOrder.paymentVerifiedAt = new Date();
        targetOrder.paymentFailureReason = null;
        await targetOrder.save();
      }
    } else if (eventType === 'payment.failed') {
      if (
        targetOrder.paymentStatus !== 'paid' &&
        targetOrder.paymentStatus !== 'refunded' &&
        targetOrder.orderStatus !== 'cancelled'
      ) {
        targetOrder.paymentStatus = 'failed';
        targetOrder.paymentFailureReason = paymentEntity?.error_description || paymentEntity?.error_reason || 'Payment failed at gateway.';
        await targetOrder.save();
        await orderService.releaseOrderReservation(targetOrder, 'webhook_payment_failed');
      }
    } else if (eventType === 'refund.processed') {
      if (targetOrder.paymentStatus === 'paid') {
        targetOrder.paymentStatus = 'refunded';
        targetOrder.refundId = refundEntity?.id || targetOrder.refundId || null;
        targetOrder.refundedAt = new Date();
        await targetOrder.save();
      }
    }
  }

  try {
    await WebhookEvent.create({
      eventId: derivedEventId,
      eventType,
      provider: 'razorpay',
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId
    });
  } catch (dupErr) {
    if (dupErr.code === 11000) {
      return { processed: false, duplicate: true, eventType, eventId: derivedEventId };
    }
    throw dupErr;
  }

  return {
    processed: true,
    duplicate: false,
    eventType,
    eventId: derivedEventId,
    orderId: targetOrder ? targetOrder.orderId : null
  };
}

/**
 * Returns sanitized payment status for an order (enforces ownership or admin)
 */
async function getPaymentStatus({ orderId, userId, role = 'customer' }) {
  if (!orderId || !userId) {
    const err = new Error('Order ID and authentication are required.');
    err.status = 400;
    throw err;
  }

  const query = { orderId: String(orderId).trim() };
  if (role !== 'admin') {
    query.userId = userId;
  }

  const order = await Order.findOne(query);
  if (!order) {
    const err = new Error(`Order '${orderId}' not found.`);
    err.status = 404;
    throw err;
  }

  return {
    orderId: order.orderId,
    orderStatus: order.orderStatus,
    paymentProvider: order.paymentProvider,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    razorpayOrderId: order.razorpayOrderId || null,
    razorpayPaymentId: order.razorpayPaymentId || null,
    paymentVerifiedAt: order.paymentVerifiedAt || null,
    paymentFailureReason: order.paymentFailureReason || null,
    refundId: order.refundId || null,
    refundedAt: order.refundedAt || null,
    totalAmount: order.totalAmount
  };
}

/**
 * Admin-initiated refund via Razorpay SDK.
 * Never marks an order refunded until Razorpay confirms refund status === 'processed'.
 */
async function initiateRefund({ orderId, reason }) {
  const cleanOrderId = String(orderId).trim();
  const order = await Order.findOne({ orderId: cleanOrderId });
  if (!order) {
    const err = new Error(`Order '${orderId}' not found.`);
    err.status = 404;
    throw err;
  }

  if (order.paymentProvider !== 'razorpay') {
    const err = new Error('Only Razorpay online-paid orders can be refunded through the payment gateway.');
    err.status = 400;
    throw err;
  }

  if (order.paymentStatus === 'refunded') {
    const err = new Error('This order has already been refunded.');
    err.status = 409;
    throw err;
  }

  if (order.refundId) {
    const err = new Error(`A refund (${order.refundId}) has already been initiated for this order and is awaiting Razorpay confirmation.`);
    err.status = 409;
    throw err;
  }

  if (order.paymentStatus !== 'paid' || !order.razorpayPaymentId) {
    const err = new Error('Only verified paid orders with a Razorpay payment ID can be refunded.');
    err.status = 400;
    throw err;
  }

  // Acquire an atomic lock on refundId to guard against concurrent refund requests
  const lockToken = `rfnd_pending_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const lockedOrder = await Order.findOneAndUpdate(
    {
      orderId: cleanOrderId,
      paymentProvider: 'razorpay',
      paymentStatus: 'paid',
      $or: [{ refundId: null }, { refundId: { $exists: false } }]
    },
    { $set: { refundId: lockToken } },
    { new: true }
  );

  if (!lockedOrder) {
    const err = new Error('A refund for this order is already in progress or completed.');
    err.status = 409;
    throw err;
  }

  const rzpClient = getRazorpayClient();
  const amountInPaise = Math.round(Number(lockedOrder.totalAmount) * 100);

  let refund;
  try {
    refund = await rzpClient.payments.refund(lockedOrder.razorpayPaymentId, {
      amount: amountInPaise,
      notes: {
        orderId: lockedOrder.orderId,
        reason: String(reason || 'Admin initiated refund').slice(0, 200)
      }
    });
  } catch (sdkErr) {
    await Order.updateOne({ orderId: cleanOrderId, refundId: lockToken }, { $set: { refundId: null } });
    const err = new Error(sdkErr?.error?.description || sdkErr?.message || 'Unable to process Razorpay refund.');
    err.status = 502;
    throw err;
  }

  if (!refund || !refund.id || refund.status === 'failed') {
    await Order.updateOne({ orderId: cleanOrderId, refundId: lockToken }, { $set: { refundId: null } });
    const err = new Error('Razorpay refund initiation failed. Order payment status unchanged.');
    err.status = 502;
    throw err;
  }

  lockedOrder.refundId = refund.id;
  // Mark refunded ONLY if Razorpay confirms status === 'processed'
  if (refund.status === 'processed') {
    lockedOrder.paymentStatus = 'refunded';
    lockedOrder.refundedAt = new Date();
  }
  await lockedOrder.save();

  return {
    refund,
    order: lockedOrder.toJSON()
  };
}

module.exports = {
  setTestRazorpayClient,
  getPublicPaymentConfig,
  verifyPaymentSignature,
  verifyWebhookSignature,
  createPaymentOrder,
  verifyAndCompletePayment,
  recordPaymentFailure,
  processWebhook,
  getPaymentStatus,
  initiateRefund
};
