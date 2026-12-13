/**
 * TechMart Test Suite — End-to-End Integration & Admin Order Workflow Tests
 */

const crypto = require('crypto');
const { request } = require('./helpers');
const { seedWarehouses } = require('../backend/scripts/seedWarehouses');
const Product = require('../backend/models/Product');
const paymentService = require('../backend/services/paymentService');

async function runIntegrationUpgradeTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 11. Testing Full-Stack Upgrade Integration & Admin Orders ---');

  await seedWarehouses();

  // Configure stock for prod-1: Delhi 5 units
  await request({ path: '/api/warehouses/inventory/prod-1', method: 'PUT', headers: { Cookie: adminCookie } }, {
    warehouseInventory: [
      { warehouseId: 'wh_delhi', available: 5 },
      { warehouseId: 'wh_hyderabad', available: 0 },
      { warehouseId: 'wh_kolkata', available: 0 }
    ]
  });

  const prevKeyId = process.env.RAZORPAY_KEY_ID;
  const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_ID = 'rzp_test_int_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_int_secret';

  let cnt = 0;
  paymentService.setTestRazorpayClient({
    orders: {
      create: async (opts) => {
        cnt++;
        return { id: `order_int_${cnt}`, amount: opts.amount, currency: 'INR', receipt: opts.receipt };
      }
    },
    payments: {
      refund: async (pid, opts) => ({ id: `rfnd_int_${Date.now()}`, payment_id: pid, amount: opts.amount, status: 'processed' })
    }
  });

  const addr = {
    fullName: 'Integration Customer',
    phone: '9876543210',
    addressLine1: '10 Connaught Place',
    city: 'Delhi',
    state: 'Delhi',
    postalCode: '110001',
    country: 'India'
  };

  // 11.1 Online payment creates reservation, verifies signature, commits stock ONCE
  const payInit = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-1', quantity: 2 }],
    shippingAddress: addr,
    idempotencyKey: 'idem_int_pay_1'
  });
  assert(payInit.statusCode === 201 && payInit.body.order.warehouseAllocation.warehouseId === 'wh_delhi', 'Online checkout allocates eligible warehouse snapshot');

  let prodCheck = await Product.findOne({ customId: 'prod-1' });
  let delhiStock = prodCheck.warehouseInventory.find(w => w.warehouseId === 'wh_delhi');
  assert(delhiStock.available === 3 && delhiStock.reserved === 2, 'Online checkout reserves 2 units (available 5->3, reserved 0->2)');

  const payId = 'pay_int_ok_1';
  const sig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${payInit.body.razorpayOrderId}|${payId}`).digest('hex');

  const verify1 = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: payInit.body.orderId,
    razorpay_order_id: payInit.body.razorpayOrderId,
    razorpay_payment_id: payId,
    razorpay_signature: sig
  });
  // Replay callback immediately
  const verify2 = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: payInit.body.orderId,
    razorpay_order_id: payInit.body.razorpayOrderId,
    razorpay_payment_id: payId,
    razorpay_signature: sig
  });
  assert(verify1.statusCode === 200 && verify2.statusCode === 200, 'Verify and duplicate verify both succeed cleanly');

  prodCheck = await Product.findOne({ customId: 'prod-1' });
  delhiStock = prodCheck.warehouseInventory.find(w => w.warehouseId === 'wh_delhi');
  assert(delhiStock.available === 3 && delhiStock.reserved === 0, 'Duplicate payment callbacks never decrement inventory twice (available=3, reserved=0)');

  // 11.2 Failed payment releases reserved units back to available
  const failInit = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: addr,
    idempotencyKey: 'idem_int_fail_1'
  });
  await request({ path: '/api/payments/failure', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: failInit.body.orderId,
    razorpay_order_id: failInit.body.razorpayOrderId,
    reason: 'Card declined'
  });
  prodCheck = await Product.findOne({ customId: 'prod-1' });
  delhiStock = prodCheck.warehouseInventory.find(w => w.warehouseId === 'wh_delhi');
  assert(delhiStock.available === 3 && delhiStock.reserved === 0, 'Failed online payment cleanly releases reservation back to available');

  // 11.3 COD order commits stock directly without online-paid flag
  const codRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: addr,
    idempotencyKey: 'idem_int_cod_1'
  });
  assert(codRes.statusCode === 201 && codRes.body.order.paymentStatus === 'awaiting_payment' && codRes.body.order.paymentProvider === 'cod', 'COD order commits cleanly without marking online-paid');

  prodCheck = await Product.findOne({ customId: 'prod-1' });
  delhiStock = prodCheck.warehouseInventory.find(w => w.warehouseId === 'wh_delhi');
  assert(delhiStock.available === 2 && delhiStock.reserved === 0, 'COD order decrements available directly (3->2)');

  // 11.4 Admin order management & state transition validation
  const custStatusChange = await request({
    path: `/api/orders/${payInit.body.orderId}/status`,
    method: 'PATCH',
    headers: { Cookie: customerCookie }
  }, { orderStatus: 'processing' });
  assert(custStatusChange.statusCode === 403, 'Customer cannot transition order status (403 Forbidden)');

  const invalidTrans = await request({
    path: `/api/orders/${payInit.body.orderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'delivered' }); // skipping processing & shipped!
  assert(invalidTrans.statusCode === 400, 'Admin cannot perform invalid state transition placed -> delivered');

  const toProcessing = await request({
    path: `/api/orders/${payInit.body.orderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'processing' });
  assert(toProcessing.statusCode === 200 && toProcessing.body.order.orderStatus === 'processing', 'Admin transitions order placed -> processing');

  // Admin filtered list check
  const adminFiltered = await request({
    path: '/api/orders?all=true&paymentStatus=paid&orderStatus=processing',
    method: 'GET',
    headers: { Cookie: adminCookie }
  });
  assert(adminFiltered.statusCode === 200 && adminFiltered.body.orders.some(o => o.orderId === payInit.body.orderId), 'Admin filtered order list finds matching order');

  // Admin refund on COD rejected, on Razorpay paid accepted
  const codRefund = await request({
    path: `/api/payments/${codRes.body.order.orderId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, {});
  assert(codRefund.statusCode === 400, 'Cannot initiate Razorpay refund on a COD order');

  const rzpRefund = await request({
    path: `/api/payments/${payInit.body.orderId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { reason: 'Verified test refund' });
  assert(rzpRefund.statusCode === 200 && rzpRefund.body.order.paymentStatus === 'refunded', 'Admin confirmed refund updates paymentStatus=refunded');

  // Restore
  paymentService.setTestRazorpayClient(null);
  if (prevKeyId === undefined) delete process.env.RAZORPAY_KEY_ID; else process.env.RAZORPAY_KEY_ID = prevKeyId;
  if (prevKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET; else process.env.RAZORPAY_KEY_SECRET = prevKeySecret;
  await Product.updateMany({ customId: 'prod-1' }, { $set: { warehouseInventory: [], inStock: true } });
}

module.exports = runIntegrationUpgradeTests;
