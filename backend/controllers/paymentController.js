/**
 * TechMart — Payment Controller
 * Handles Razorpay test-mode order creation, HMAC verification, webhook events,
 * failure recording, status lookup, and admin-initiated refunds.
 */

const paymentService = require('../services/paymentService');

/**
 * GET /api/payments/config
 * Returns safe public gateway availability (never returns secrets)
 */
async function getConfig(req, res) {
  return res.status(200).json({
    success: true,
    ...paymentService.getPublicPaymentConfig()
  });
}

/**
 * POST /api/payments/create-order
 */
async function createPaymentOrder(req, res, next) {
  try {
    const userId = req.user.id;
    const { items, shippingAddress, idempotencyKey, orderId } = req.body;

    const result = await paymentService.createPaymentOrder({
      userId,
      items,
      shippingAddress,
      idempotencyKey,
      orderId
    });

    return res.status(201).json({
      success: true,
      message: 'Payment order initialized successfully.',
      ...result
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

/**
 * POST /api/payments/verify
 */
async function verifyPayment(req, res, next) {
  try {
    const userId = req.user.id;
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    const result = await paymentService.verifyAndCompletePayment({
      userId,
      orderId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature
    });

    return res.status(200).json({
      success: true,
      message: result.alreadyProcessed
        ? 'Payment was already verified for this order.'
        : 'Payment verified and order confirmed successfully.',
      alreadyProcessed: result.alreadyProcessed,
      order: result.order
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

/**
 * POST /api/payments/failure
 */
async function recordFailure(req, res, next) {
  try {
    const userId = req.user.id;
    const { orderId, razorpay_order_id, reason } = req.body;

    const result = await paymentService.recordPaymentFailure({
      userId,
      orderId,
      razorpayOrderId: razorpay_order_id,
      reason
    });

    return res.status(200).json({
      success: true,
      message: 'Payment failure recorded cleanly.',
      ...result
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

/**
 * POST /api/payments/webhook
 * Uses rawBody captured in express.json verify hook and X-Razorpay-Signature header
 */
async function handleWebhook(req, res, next) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const eventId = req.headers['x-razorpay-event-id'];

    const result = await paymentService.processWebhook({
      rawBody: req.rawBody || JSON.stringify(req.body || {}),
      signature,
      eventId,
      payload: req.body
    });

    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

/**
 * GET /api/payments/:orderId/status
 */
async function getPaymentStatus(req, res, next) {
  try {
    const status = await paymentService.getPaymentStatus({
      orderId: req.params.orderId,
      userId: req.user.id,
      role: req.user.role || 'customer'
    });

    return res.status(200).json({
      success: true,
      payment: status
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

/**
 * POST /api/payments/:orderId/refund (Admin Only)
 */
async function initiateRefund(req, res, next) {
  try {
    const result = await paymentService.initiateRefund({
      orderId: req.params.orderId,
      reason: req.body?.reason
    });

    return res.status(200).json({
      success: true,
      message: result.order.paymentStatus === 'refunded'
        ? 'Refund confirmed and order marked refunded.'
        : 'Refund request submitted to Razorpay. Awaiting confirmation.',
      ...result
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

module.exports = {
  getConfig,
  createPaymentOrder,
  verifyPayment,
  recordFailure,
  handleWebhook,
  getPaymentStatus,
  initiateRefund
};
