/**
 * TechMart Test Suite — Phase 2: Checkout, Payment, Webhook & Refund Completion Tests
 * Covers: Missing-credential graceful fallback (COD still active), full COD lifecycle,
 * idempotent replay retry inventory re-acquisition, cancelled order retry rejection,
 * webhook overwrite protection (cancelled/refunded), refund.processed confirmation,
 * failed refund lock recovery, and customer refund RBAC rejection.
 */

const crypto = require('crypto');
const { request } = require('./helpers');
const Product = require('../backend/models/Product');
const Order = require('../backend/models/Order');
const Warehouse = require('../backend/models/Warehouse');
const InventoryReservation = require('../backend/models/InventoryReservation');
const paymentService = require('../backend/services/paymentService');

async function runPhase2PaymentTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 14. Testing Phase 2 Checkout & Payment End-to-End Integrity ---');

  const prevKeyId = process.env.RAZORPAY_KEY_ID;
  const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  const validAddress = {
    fullName: 'Phase Two Buyer',
    phone: '9876543210',
    addressLine1: '221B Linking Road',
    city: 'Delhi',
    state: 'Delhi',
    postalCode: '110001',
    country: 'India'
  };

  // Ensure wh_delhi active + clean test product
  await Warehouse.findOneAndUpdate(
    { warehouseId: 'wh_delhi' },
    {
      $set: {
        warehouseId: 'wh_delhi',
        warehouseName: 'TechMart Delhi Hub',
        city: 'Delhi',
        state: 'Delhi',
        country: 'India',
        fullAddress: 'Delhi Hub Test Address',
        isActive: true,
        processingTimeHours: 12
      }
    },
    { upsert: true }
  );

  await Product.findOneAndUpdate(
    { customId: 'prod-p2-test' },
    {
      $set: {
        customId: 'prod-p2-test',
        name: 'Phase 2 Studio DAC',
        category: 'Electronics',
        price: 2000, // < 3000 -> ₹150 shipping
        inStock: true,
        isArchived: false,
        image: '/images/products/p2-test.jpg',
        warehouseInventory: [{ warehouseId: 'wh_delhi', available: 5, reserved: 0 }]
      }
    },
    { upsert: true, new: true }
  );

  // =========================================================================
  // 14.1 Missing Razorpay Credentials Behavior + Independent COD Operation
  // =========================================================================
  paymentService.setTestRazorpayClient(null);
  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
  delete process.env.RAZORPAY_WEBHOOK_SECRET;

  const uncfgStatus = await request({ path: '/api/payments/config', method: 'GET' });
  assert(
    uncfgStatus.statusCode === 200 &&
    uncfgStatus.body.razorpayEnabled === false &&
    uncfgStatus.body.keyId === null &&
    uncfgStatus.body.codEnabled === true,
    'Without credentials, GET /api/payments/config reports razorpayEnabled=false, codEnabled=true, and null keyId'
  );

  const uncfgPayInit = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p2-test', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(uncfgPayInit.statusCode === 503, 'Without credentials, Razorpay create-order returns clear 503 directing to COD');

  // COD continues working cleanly even without Razorpay credentials & ignores tampered totalAmount
  const codOrderRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p2-test', quantity: 1, price: 1 }],
    totalAmount: 1, // tampered client total
    shippingCharge: 0,
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p2_cod_1'
  });
  assert(
    codOrderRes.statusCode === 201 &&
    codOrderRes.body.order.subtotal === 2000 &&
    codOrderRes.body.order.shippingCharge === 150 &&
    codOrderRes.body.order.totalAmount === 2150 &&
    codOrderRes.body.order.paymentProvider === 'cod' &&
    codOrderRes.body.order.paymentStatus === 'awaiting_payment',
    'COD checkout works without Razorpay credentials with authoritative ₹2000 + ₹150 = ₹2150'
  );

  const codId = codOrderRes.body.order.orderId;
  // Admin progresses COD order placed -> processing -> shipped -> delivered
  const st1 = await request({ path: `/api/orders/${codId}/status`, method: 'PATCH', headers: { Cookie: adminCookie } }, { orderStatus: 'processing' });
  const st2 = await request({ path: `/api/orders/${codId}/status`, method: 'PATCH', headers: { Cookie: adminCookie } }, { orderStatus: 'shipped' });
  const st3 = await request({ path: `/api/orders/${codId}/status`, method: 'PATCH', headers: { Cookie: adminCookie } }, { orderStatus: 'delivered' });
  const custViewDelivered = await request({ path: `/api/orders/${codId}`, method: 'GET', headers: { Cookie: customerCookie } });
  assert(
    st1.statusCode === 200 && st2.statusCode === 200 && st3.statusCode === 200 &&
    custViewDelivered.statusCode === 200 && custViewDelivered.body.order.orderStatus === 'delivered',
    'COD full lifecycle placed -> processing -> shipped -> delivered completes and reflects on customer receipt'
  );

  // =========================================================================
  // 14.2 Configure Test Mode Client & Verify Retry + Webhook Guards + Refund
  // =========================================================================
  process.env.RAZORPAY_KEY_ID = 'rzp_test_p2_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_p2_secret';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_test_p2_webhook_secret';

  let rzpSeq = 200;
  let refundMode = 'failed'; // first test failed refund, then pending -> webhook processed
  paymentService.setTestRazorpayClient({
    orders: {
      create: async (opts) => ({
        id: `order_p2_${++rzpSeq}`,
        entity: 'order',
        amount: opts.amount,
        currency: opts.currency,
        receipt: opts.receipt,
        status: 'created'
      })
    },
    payments: {
      refund: async (pid, opts) => ({
        id: `rfnd_p2_${Date.now()}`,
        entity: 'refund',
        payment_id: pid,
        amount: opts.amount,
        status: refundMode
      })
    }
  });

  // Create online order for 2 units (subtotal ₹4000 >= 3000 -> ₹0 shipping), fail it, then retry via idempotencyKey
  const online1 = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p2-test', quantity: 2 }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p2_online_1'
  });
  assert(
    online1.statusCode === 201 &&
    online1.body.order.subtotal === 4000 &&
    online1.body.order.shippingCharge === 0 &&
    online1.body.amount === 400000,
    'Online checkout above ₹3000 applies free shipping and passes 400000 paise to Razorpay'
  );

  await request({ path: '/api/payments/failure', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: online1.body.orderId,
    razorpay_order_id: online1.body.razorpayOrderId,
    reason: 'Dismissed modal'
  });
  let prodSnap = await Product.findOne({ customId: 'prod-p2-test' });
  // Started at 5, COD took 1 -> 4, online took 2 -> 2 reserved, fail released -> 4 available & 0 reserved
  assert(
    prodSnap.warehouseInventory[0].available === 4 && prodSnap.warehouseInventory[0].reserved === 0,
    'Payment failure returns 2 reserved units back to available stock'
  );

  // Replay exact same idempotencyKey -> must reuse same orderId AND re-reserve 2 units cleanly
  const replayRetry = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p2-test', quantity: 2 }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p2_online_1'
  });
  prodSnap = await Product.findOne({ customId: 'prod-p2-test' });
  assert(
    replayRetry.statusCode === 201 &&
    replayRetry.body.orderId === online1.body.orderId &&
    prodSnap.warehouseInventory[0].available === 2 &&
    prodSnap.warehouseInventory[0].reserved === 2,
    'Idempotent replay on failed online order re-reserves stock cleanly on existing orderId'
  );

  // Complete verification cleanly
  const payId2 = 'pay_p2_ok_1';
  const sig2 = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${replayRetry.body.razorpayOrderId}|${payId2}`).digest('hex');
  const verifyOk = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: online1.body.orderId,
    razorpay_order_id: replayRetry.body.razorpayOrderId,
    razorpay_payment_id: payId2,
    razorpay_signature: sig2
  });
  prodSnap = await Product.findOne({ customId: 'prod-p2-test' });
  assert(
    verifyOk.statusCode === 200 &&
    verifyOk.body.order.paymentStatus === 'paid' &&
    prodSnap.warehouseInventory[0].available === 2 &&
    prodSnap.warehouseInventory[0].reserved === 0,
    'Payment verification commits reservation cleanly (available=2, reserved=0)'
  );

  // Customer cannot trigger admin refund (403)
  const custRefund = await request({
    path: `/api/payments/${online1.body.orderId}/refund`,
    method: 'POST',
    headers: { Cookie: customerCookie }
  }, { reason: 'Self refund attempt' });
  assert(custRefund.statusCode === 403, 'Customer calling admin refund endpoint rejected with 403');

  // Failed gateway refund returns 502 and releases lock so admin can retry afterward
  refundMode = 'failed';
  const failedRefund = await request({
    path: `/api/payments/${online1.body.orderId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { reason: 'Gateway failure test' });
  const orderAfterFailRef = await Order.findOne({ orderId: online1.body.orderId });
  assert(
    failedRefund.statusCode === 502 &&
    orderAfterFailRef.paymentStatus === 'paid' &&
    orderAfterFailRef.refundId === null,
    'Failed Razorpay refund returns 502, keeps paymentStatus=paid, and clears refund lock for retry'
  );

  // Pending gateway refund keeps paymentStatus='paid', then refund.processed webhook marks 'refunded'
  refundMode = 'pending';
  const pendRefund = await request({
    path: `/api/payments/${online1.body.orderId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { reason: 'Pending webhook confirmation test' });
  assert(
    pendRefund.statusCode === 200 &&
    pendRefund.body.order.paymentStatus === 'paid' &&
    Boolean(pendRefund.body.order.refundId),
    'Pending Razorpay refund stores refundId while preserving paymentStatus=paid until webhook confirmation'
  );

  const refundWebhookBody = JSON.stringify({
    event: 'refund.processed',
    created_at: 1700000100,
    payload: {
      refund: {
        entity: {
          id: pendRefund.body.order.refundId,
          payment_id: payId2,
          order_id: replayRetry.body.razorpayOrderId,
          status: 'processed'
        }
      }
    }
  });
  const refundWhSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(refundWebhookBody).digest('hex');
  const refundWhRes = await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': refundWhSig, 'x-razorpay-event-id': 'evt_p2_refund_proc' }
  }, refundWebhookBody);
  const refundedOrder = await Order.findOne({ orderId: online1.body.orderId });
  assert(
    refundWhRes.statusCode === 200 &&
    refundedOrder.paymentStatus === 'refunded' &&
    Boolean(refundedOrder.refundedAt),
    'Verified refund.processed webhook transitions paid order to paymentStatus=refunded'
  );

  // Late duplicate payment.captured webhook on refunded order MUST NOT revert to paid
  const lateCapBody = JSON.stringify({
    event: 'payment.captured',
    created_at: 1700000200,
    payload: {
      payment: {
        entity: {
          id: payId2,
          order_id: replayRetry.body.razorpayOrderId,
          amount: 400000,
          currency: 'INR',
          status: 'captured'
        }
      }
    }
  });
  const lateCapSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(lateCapBody).digest('hex');
  await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': lateCapSig, 'x-razorpay-event-id': 'evt_p2_late_cap_refunded' }
  }, lateCapBody);
  const stillRefunded = await Order.findOne({ orderId: online1.body.orderId });
  assert(
    stillRefunded.paymentStatus === 'refunded',
    'Delayed payment.captured webhook cannot overwrite an already refunded order back to paid'
  );

  // Cancelled order retry rejected & late payment.captured webhook cannot overwrite cancelled order
  const cancInit = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p2-test', quantity: 1 }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p2_cancel_wh'
  });
  await request({
    path: `/api/orders/${cancInit.body.orderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'cancelled' });

  const retryCancelled = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: cancInit.body.orderId
  });
  assert(retryCancelled.statusCode === 400, 'Retry create-order on cancelled order rejected cleanly with 400');

  const cancWhBody = JSON.stringify({
    event: 'payment.captured',
    created_at: 1700000300,
    payload: {
      payment: {
        entity: {
          id: 'pay_p2_late_cancelled',
          order_id: cancInit.body.razorpayOrderId,
          amount: cancInit.body.amount,
          currency: 'INR',
          status: 'captured'
        }
      }
    }
  });
  const cancWhSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(cancWhBody).digest('hex');
  await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': cancWhSig, 'x-razorpay-event-id': 'evt_p2_late_cap_cancelled' }
  }, cancWhBody);
  const stillCancelled = await Order.findOne({ orderId: cancInit.body.orderId });
  assert(
    stillCancelled.orderStatus === 'cancelled' && stillCancelled.paymentStatus !== 'paid',
    'Delayed payment.captured webhook cannot overwrite a cancelled order or mark it paid'
  );

  // Clean up Phase 2 test docs & restore env
  await InventoryReservation.deleteMany({ orderId: { $in: [codId, online1.body.orderId, cancInit.body.orderId] } });
  await Product.deleteOne({ customId: 'prod-p2-test' });
  paymentService.setTestRazorpayClient(null);
  if (prevKeyId === undefined) delete process.env.RAZORPAY_KEY_ID; else process.env.RAZORPAY_KEY_ID = prevKeyId;
  if (prevKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET; else process.env.RAZORPAY_KEY_SECRET = prevKeySecret;
  if (prevWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET; else process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
}

module.exports = runPhase2PaymentTests;
