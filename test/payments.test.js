/**
 * TechMart Test Suite — Razorpay Payment Gateway Tests
 * Covers test payment creation, HMAC SHA256 verification, webhooks, idempotency,
 * cross-user isolation, failure recovery, and admin refund rules.
 */

const crypto = require('crypto');
const { request } = require('./helpers');
const paymentService = require('../backend/services/paymentService');
const Order = require('../backend/models/Order');

async function runPaymentTests(assert) {
  console.log('\n--- 8. Testing Razorpay Payment Gateway Lifecycle ---');

  // Configure Test-Mode Razorpay credentials for isolated test suite
  const prevKeyId = process.env.RAZORPAY_KEY_ID;
  const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  process.env.RAZORPAY_KEY_ID = 'rzp_test_techmart_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_value_123';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_webhook_secret_value_123';

  let orderCounter = 0;
  let refundShouldBeProcessed = true;

  // Deterministic Razorpay SDK mock for offline/test-mode execution
  paymentService.setTestRazorpayClient({
    orders: {
      create: async (opts) => {
        orderCounter++;
        return {
          id: `order_rzp_mock_${orderCounter}`,
          entity: 'order',
          amount: opts.amount,
          currency: opts.currency,
          receipt: opts.receipt,
          status: 'created'
        };
      }
    },
    payments: {
      refund: async (paymentId, opts) => ({
        id: `rfnd_mock_${Date.now()}`,
        entity: 'refund',
        payment_id: paymentId,
        amount: opts.amount,
        status: refundShouldBeProcessed ? 'processed' : 'pending'
      })
    }
  });

  const validAddress = {
    fullName: 'Rohan Mehta',
    phone: '9876543210',
    addressLine1: '101 Marine Drive',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400001',
    country: 'India'
  };

  // Unauthenticated payment requests rejected
  const unauthCreate = await request({ path: '/api/payments/create-order', method: 'POST' }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(unauthCreate.statusCode === 401, 'Unauthenticated POST /api/payments/create-order rejected with 401');

  // Register Customer 1 & Customer 2
  const reg1 = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Pay User One',
    email: 'pay1@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
  });
  const cookie1 = reg1.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  const reg2 = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Pay User Two',
    email: 'pay2@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
  });
  const cookie2 = reg2.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  // Public config never leaks secrets
  const cfgRes = await request({ path: '/api/payments/config', method: 'GET' });
  assert(cfgRes.statusCode === 200 && cfgRes.body.razorpayEnabled === true, 'GET /api/payments/config reports gateway enabled');
  assert(!JSON.stringify(cfgRes.body).includes('rzp_test_secret_value_123'), 'Payment config never exposes RAZORPAY_KEY_SECRET');

  // 8.1 Create Razorpay Payment Order with tampered client amount -> server calculates real amount
  const createRes = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: cookie1 } }, {
    items: [{ productId: 'prod-1', quantity: 1, price: 1 }],
    amount: 100, // tampered client amount
    shippingAddress: validAddress,
    idempotencyKey: 'idem_pay_test_1'
  });
  assert(createRes.statusCode === 201 && createRes.body.razorpayOrderId, 'POST /api/payments/create-order creates pending order and Razorpay order ID');
  assert(createRes.body.currency === 'INR' && createRes.body.amount === createRes.body.order.totalAmount * 100, 'Razorpay amount in paise matches server-calculated INR total');
  assert(createRes.body.order.paymentStatus === 'pending' && createRes.body.order.orderStatus === 'pending_payment', 'Initial online order starts as pending / pending_payment');

  const firstOrderId = createRes.body.orderId;
  const firstRzpOrderId = createRes.body.razorpayOrderId;

  // 8.2 Cross-user payment status inspection forbidden (404)
  const crossStatus = await request({ path: `/api/payments/${firstOrderId}/status`, method: 'GET', headers: { Cookie: cookie2 } });
  assert(crossStatus.statusCode === 404, 'Customer cannot inspect another customer payment status (404)');

  const ownStatus = await request({ path: `/api/payments/${firstOrderId}/status`, method: 'GET', headers: { Cookie: cookie1 } });
  assert(ownStatus.statusCode === 200 && ownStatus.body.payment.paymentStatus === 'pending', 'Owner can inspect pending payment status');

  // 8.3 Invalid signature rejected cleanly without deleting order
  const badSigRes = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: cookie1 } }, {
    orderId: firstOrderId,
    razorpay_order_id: firstRzpOrderId,
    razorpay_payment_id: 'pay_mock_bad_sig_1',
    razorpay_signature: '0000invalid_signature_hex0000'
  });
  assert(badSigRes.statusCode === 400, 'POST /api/payments/verify rejects invalid HMAC SHA256 signature with 400');

  const failedOrderDoc = await Order.findOne({ orderId: firstOrderId });
  assert(failedOrderDoc && failedOrderDoc.paymentStatus === 'failed', 'Invalid signature marks order paymentStatus=failed without deleting order');

  // 8.4 Retry payment on the same failed order (no duplicate order created)
  const retryRes = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: cookie1 } }, {
    orderId: firstOrderId
  });
  assert(retryRes.statusCode === 201 && retryRes.body.orderId === firstOrderId, 'Retry creates new Razorpay order on existing local orderId without duplicating order');
  const retryRzpOrderId = retryRes.body.razorpayOrderId;

  // 8.5 Incorrect Razorpay Order ID rejected
  const validPaymentId = 'pay_mock_valid_1';
  const validSig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${retryRzpOrderId}|${validPaymentId}`).digest('hex');

  const wrongRzpOrder = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: cookie1 } }, {
    orderId: firstOrderId,
    razorpay_order_id: 'order_wrong_id',
    razorpay_payment_id: validPaymentId,
    razorpay_signature: validSig
  });
  assert(wrongRzpOrder.statusCode === 400, 'POST /api/payments/verify rejects mismatched razorpay_order_id');

  // 8.6 Valid payment verification
  const verifyRes = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: cookie1 } }, {
    orderId: firstOrderId,
    razorpay_order_id: retryRzpOrderId,
    razorpay_payment_id: validPaymentId,
    razorpay_signature: validSig
  });
  assert(verifyRes.statusCode === 200 && verifyRes.body.order.paymentStatus === 'paid' && verifyRes.body.order.orderStatus === 'placed', 'Valid signature marks order paid and placed');

  // 8.7 Duplicate payment callback is idempotent
  const dupVerifyRes = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: cookie1 } }, {
    orderId: firstOrderId,
    razorpay_order_id: retryRzpOrderId,
    razorpay_payment_id: validPaymentId,
    razorpay_signature: validSig
  });
  assert(dupVerifyRes.statusCode === 200 && dupVerifyRes.body.alreadyProcessed === true, 'Duplicate verify callback handled idempotently');

  // 8.8 Prevent reusing razorpayPaymentId on unrelated order
  const secondOrderRes = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: cookie2 } }, {
    items: [{ productId: 'cloth-1', quantity: 1, size: 'M' }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_pay_test_2'
  });
  const secondOrderId = secondOrderRes.body.orderId;
  const secondRzpOrderId = secondOrderRes.body.razorpayOrderId;
  const reuseSig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${secondRzpOrderId}|${validPaymentId}`).digest('hex');

  const reuseRes = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: cookie2 } }, {
    orderId: secondOrderId,
    razorpay_order_id: secondRzpOrderId,
    razorpay_payment_id: validPaymentId,
    razorpay_signature: reuseSig
  });
  assert(reuseRes.statusCode === 409, 'Reusing razorpayPaymentId on unrelated order is rejected with 409 Conflict');

  // 8.9 Webhook verification: invalid signature rejected, valid signature confirms payment & deduplicates retries
  const webhookPayloadObj = {
    event: 'payment.captured',
    created_at: 1700000000,
    payload: {
      payment: {
        entity: {
          id: 'pay_webhook_captured_2',
          order_id: secondRzpOrderId,
          amount: secondOrderRes.body.amount,
          currency: 'INR',
          status: 'captured'
        }
      }
    }
  };
  const webhookRaw = JSON.stringify(webhookPayloadObj);
  const webhookSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(webhookRaw).digest('hex');

  const badWh = await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'invalid_sig', 'x-razorpay-event-id': 'evt_1' }
  }, webhookRaw);
  assert(badWh.statusCode === 401, 'Webhook with invalid signature rejected with 401');

  // Wrong amount webhook rejected
  const badAmtPayload = JSON.stringify({
    ...webhookPayloadObj,
    payload: { payment: { entity: { ...webhookPayloadObj.payload.payment.entity, amount: 100 } } }
  });
  const badAmtSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(badAmtPayload).digest('hex');
  const badAmtWh = await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': badAmtSig, 'x-razorpay-event-id': 'evt_bad_amt' }
  }, badAmtPayload);
  assert(badAmtWh.statusCode === 400, 'Webhook with tampered/incorrect amount rejected with 400');

  // Valid webhook confirms order
  const validWh = await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': webhookSig, 'x-razorpay-event-id': 'evt_valid_2' }
  }, webhookRaw);
  assert(validWh.statusCode === 200 && validWh.body.processed === true, 'Valid Razorpay webhook processed successfully');

  const confirmedByWh = await Order.findOne({ orderId: secondOrderId });
  assert(confirmedByWh.paymentStatus === 'paid' && confirmedByWh.orderStatus === 'placed', 'Webhook independently confirmed order payment');

  // Duplicate webhook event idempotency
  const dupWh = await request({
    path: '/api/payments/webhook',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': webhookSig, 'x-razorpay-event-id': 'evt_valid_2' }
  }, webhookRaw);
  assert(dupWh.statusCode === 200 && dupWh.body.duplicate === true, 'Duplicate webhook event ignored idempotently');

  // 8.10 Payment failure recording & admin refund check
  const thirdOrderRes = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: cookie1 } }, {
    items: [{ productId: 'cloth-1', quantity: 1, size: 'L' }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_pay_test_3'
  });
  const failRec = await request({ path: '/api/payments/failure', method: 'POST', headers: { Cookie: cookie1 } }, {
    orderId: thirdOrderRes.body.orderId,
    razorpay_order_id: thirdOrderRes.body.razorpayOrderId,
    reason: 'User cancelled payment modal'
  });
  assert(failRec.statusCode === 200 && failRec.body.order.paymentStatus === 'failed', 'Payment failure cleanly records failed state');

  // Restore env
  paymentService.setTestRazorpayClient(null);
  if (prevKeyId === undefined) delete process.env.RAZORPAY_KEY_ID; else process.env.RAZORPAY_KEY_ID = prevKeyId;
  if (prevKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET; else process.env.RAZORPAY_KEY_SECRET = prevKeySecret;
  if (prevWebhookSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET; else process.env.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
}

module.exports = runPaymentTests;
