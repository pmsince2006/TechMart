/**
 * TechMart Test Suite — Phase 1: Security and Data Integrity Verification
 * Covers: Archived product access isolation, RBAC & customer data isolation,
 * deactivated session rejection, inventory & reservation atomicity, concurrency,
 * order transitions, idempotency, and refund guards.
 */

const crypto = require('crypto');
const { request } = require('./helpers');
const Product = require('../backend/models/Product');
const Order = require('../backend/models/Order');
const orderService = require('../backend/services/orderService');
const paymentService = require('../backend/services/paymentService');

async function runPhase1SecurityTests(assert, { adminCookie, customerCookie }) {
  console.log('\n--- 12. Testing Phase 1 Security & Data Integrity ---');

  const prevKeyId = process.env.RAZORPAY_KEY_ID;
  const prevKeySecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_ID = 'rzp_test_phase1_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_phase1_secret';

  let mockCounter = 100;
  let mockRefundStatus = 'pending';
  paymentService.setTestRazorpayClient({
    orders: {
      create: async (opts) => ({
        id: `order_p1_${++mockCounter}`,
        entity: 'order',
        amount: opts.amount,
        currency: opts.currency,
        receipt: opts.receipt,
        status: 'created'
      })
    },
    payments: {
      refund: async (paymentId, opts) => ({
        id: `rfnd_p1_${Date.now()}`,
        entity: 'refund',
        payment_id: paymentId,
        amount: opts.amount,
        status: mockRefundStatus
      })
    }
  });

  const validAddress = {
    fullName: 'Phase One Tester',
    phone: '9876543210',
    addressLine1: '10 Residency Road',
    city: 'Delhi',
    state: 'Delhi',
    postalCode: '110001',
    country: 'India'
  };

  // =========================================================================
  // 12.1 Out-of-Stock Protection & Removal of Product Archiving
  // =========================================================================
  const archCreate = await request({ path: '/api/products', method: 'POST', headers: { Cookie: adminCookie } }, {
    customId: 'prod-sec-p1',
    name: 'Security Test Speaker',
    category: 'Electronics',
    price: 5999,
    stockQuantity: 0,
    description: 'Security test item'
  });
  assert(archCreate.statusCode === 201 && archCreate.body.product.inStock === false, 'Admin creates product with stockQuantity=0 marked Out of Stock');

  const archEndpoint = await request({
    path: '/api/products/prod-sec-p1/archive',
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { isArchived: true });
  assert(archEndpoint.statusCode === 404, 'Archive endpoint is permanently removed (404)');

  const orderOutRes = await request({
    path: '/api/orders',
    method: 'POST',
    headers: { Cookie: customerCookie }
  }, {
    items: [{ productId: 'prod-sec-p1', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(orderOutRes.statusCode === 400, 'Customer cannot purchase zero-stock product (400)');

  // =========================================================================
  // 12.2 Auth, RBAC & Customer Isolation
  // =========================================================================
  const unauthChecks = await Promise.all([
    request({ path: '/api/admin/overview', method: 'GET' }),
    request({ path: '/api/admin/inventory', method: 'GET' }),
    request({ path: '/api/admin/customers', method: 'GET' }),
    request({ path: '/api/orders/fake_id/status', method: 'PATCH' }, { orderStatus: 'processing' }),
    request({ path: '/api/payments/fake_id/refund', method: 'POST' }, { reason: 'test' })
  ]);
  assert(unauthChecks.every(r => r.statusCode === 401), 'Unauthenticated requests to admin endpoints consistently return 401');

  const custAdminChecks = await Promise.all([
    request({ path: '/api/admin/overview', method: 'GET', headers: { Cookie: customerCookie } }),
    request({ path: '/api/admin/inventory', method: 'GET', headers: { Cookie: customerCookie } }),
    request({ path: '/api/admin/customers', method: 'GET', headers: { Cookie: customerCookie } }),
    request({ path: '/api/orders/fake_id/status', method: 'PATCH', headers: { Cookie: customerCookie } }, { orderStatus: 'processing' }),
    request({ path: '/api/payments/fake_id/refund', method: 'POST', headers: { Cookie: customerCookie } }, { reason: 'test' })
  ]);
  assert(custAdminChecks.every(r => r.statusCode === 403), 'Customer requests to admin endpoints consistently return 403');

  // Role self-promotion blocked on public registration
  const promoReg = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Role Escalate Test',
    email: 'escalate@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    role: 'admin'
  });
  assert(promoReg.statusCode === 201 && promoReg.body.user.role === 'customer', 'Public registration enforces customer role even if admin requested');
  const custOneCookie = promoReg.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];
  const custOneId = promoReg.body.user.id;

  // Order isolation between customers + ?all=true ignored for non-admin
  const custOneOrder = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: custOneCookie } }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p1_isolation_1'
  });
  assert(custOneOrder.statusCode === 201, 'Customer One creates order cleanly');
  const custOneOrderId = custOneOrder.body.order.orderId;

  const otherFetch = await request({
    path: `/api/orders/${custOneOrderId}`,
    method: 'GET',
    headers: { Cookie: customerCookie }
  });
  assert(otherFetch.statusCode === 404, 'Another customer cannot fetch Customer One order (404)');

  const spoofAllOrders = await request({
    path: '/api/orders?all=true',
    method: 'GET',
    headers: { Cookie: customerCookie }
  });
  assert(
    spoofAllOrders.statusCode === 200 && !spoofAllOrders.body.orders.some(o => o.orderId === custOneOrderId),
    'GET /api/orders?all=true scopes strictly to own orders for non-admin customer'
  );

  // =========================================================================
  // 13.3 Deactivated Customer Session Rejection & Reactivation
  // =========================================================================
  const meActive = await request({ path: '/api/auth/me', method: 'GET', headers: { Cookie: custOneCookie } });
  assert(meActive.statusCode === 200, 'Active customer session succeeds on /api/auth/me');

  const deactRes = await request({
    path: `/api/admin/customers/${custOneId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { isActive: false });
  assert(deactRes.statusCode === 200 && deactRes.body.customer.isActive === false, 'Admin deactivates customer');

  const existingSessMe = await request({ path: '/api/auth/me', method: 'GET', headers: { Cookie: custOneCookie } });
  const existingSessOrders = await request({ path: '/api/orders', method: 'GET', headers: { Cookie: custOneCookie } });
  assert(
    existingSessMe.statusCode === 403 && existingSessOrders.statusCode === 403,
    'Existing authenticated JWT session is immediately rejected (403) after deactivation'
  );

  const deactLogin = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'escalate@test.com',
    password: 'Password123!'
  });
  assert(deactLogin.statusCode === 403, 'Deactivated customer login attempt is rejected with 403');

  // Admin account protection
  const adminMe = await request({ path: '/api/auth/me', method: 'GET', headers: { Cookie: adminCookie } });
  const selfDeact = await request({
    path: `/api/admin/customers/${adminMe.body.user.id}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { isActive: false });
  assert(selfDeact.statusCode === 403, 'Admin cannot deactivate admin account (403)');

  const reactRes = await request({
    path: `/api/admin/customers/${custOneId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { isActive: true });
  assert(reactRes.statusCode === 200 && reactRes.body.customer.isActive === true, 'Admin reactivates customer');

  const reactLogin = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'escalate@test.com',
    password: 'Password123!'
  });
  assert(reactLogin.statusCode === 200, 'Reactivated customer can sign in again');

  // =========================================================================
  // 12.4 Global Inventory, Concurrency, Multi-Size & Order/Refund Integrity
  // =========================================================================
  await Product.create({
    customId: 'prod-p1-inv',
    name: 'Phase 1 Inventory Product',
    category: 'Electronics',
    price: 2500,
    stockQuantity: 2,
    inStock: true,
    image: '/images/products/p1-inv.jpg'
  });

  await Product.create({
    customId: 'cloth-p1-multi',
    name: 'Phase 1 Multi Size Shirt',
    catalogType: 'clothing',
    category: 'Fashion',
    department: 'Men',
    clothingType: 'Shirts',
    sizes: ['M', 'L'],
    price: 1500,
    stockQuantity: 2,
    inStock: true,
    image: '/images/products/p1-shirt.jpg'
  });

  // Multi-size same-product order requiring 2 + 1 = 3 units when global stock is 2 must reject cleanly
  const multiSizeFail = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [
      { productId: 'cloth-p1-multi', size: 'M', quantity: 2 },
      { productId: 'cloth-p1-multi', size: 'L', quantity: 1 }
    ],
    shippingAddress: validAddress
  });
  assert(multiSizeFail.statusCode === 400, 'Multi-size same-product checkout exceeding global stock fails cleanly (400)');
  const afterMultiFail = await Product.findOne({ customId: 'cloth-p1-multi' });
  assert(
    afterMultiFail.stockQuantity === 2,
    'Failed multi-size checkout leaves zero partial stock deduction'
  );

  // Reserve/deduct 1 unit via Razorpay create-order, verify global inventory update + release on failure
  const payHoldRes = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-p1-inv', quantity: 1 }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p1_hold_1'
  });
  assert(payHoldRes.statusCode === 201, 'Online checkout deducts 1 unit globally');

  const invDocAfterHold = await Product.findOne({ customId: 'prod-p1-inv' });
  assert(invDocAfterHold.stockQuantity === 1, 'Pending Razorpay order reduces global stockQuantity (2 -> 1)');

  // Fail payment & ensure stock restored cleanly
  const failRes = await request({ path: '/api/payments/failure', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: payHoldRes.body.orderId,
    razorpay_order_id: payHoldRes.body.razorpayOrderId,
    reason: 'Cancelled by tester'
  });
  assert(failRes.statusCode === 200, 'Payment failure releases global stock cleanly');
  const afterFailInv = await Product.findOne({ customId: 'prod-p1-inv' });
  assert(afterFailInv.stockQuantity === 2, 'Failed payment restores global stockQuantity back to 2');

  // Admin cancels pending_payment order; verify cancelled order cannot be confirmed via verifyPayment
  const cancelPending = await request({
    path: `/api/orders/${payHoldRes.body.orderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'cancelled' });
  assert(cancelPending.statusCode === 200 && cancelPending.body.order.orderStatus === 'cancelled', 'Admin cancels pending_payment order');

  const sigCancelled = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${payHoldRes.body.razorpayOrderId}|pay_cancelled_attempt`).digest('hex');
  const verifyCancelled = await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: payHoldRes.body.orderId,
    razorpay_order_id: payHoldRes.body.razorpayOrderId,
    razorpay_payment_id: 'pay_cancelled_attempt',
    razorpay_signature: sigCancelled
  });
  assert(verifyCancelled.statusCode === 409, 'Payment verification rejects already-cancelled order (409)');

  // Concurrent checkout oversell protection (1 unit left, 2 parallel checkouts)
  await request({
    path: '/api/admin/inventory/prod-p1-inv',
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { stockQuantity: 1 });

  const [c1, c2] = await Promise.all([
    request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
      items: [{ productId: 'prod-p1-inv', quantity: 1 }],
      shippingAddress: validAddress,
      idempotencyKey: 'idem_p1_race_a'
    }),
    request({ path: '/api/orders', method: 'POST', headers: { Cookie: customerCookie } }, {
      items: [{ productId: 'prod-p1-inv', quantity: 1 }],
      shippingAddress: validAddress,
      idempotencyKey: 'idem_p1_race_b'
    })
  ]);
  const successCount = [c1, c2].filter(r => r.statusCode === 201).length;
  const failCount = [c1, c2].filter(r => r.statusCode === 400 || r.statusCode === 409).length;
  const postRaceProd = await Product.findOne({ customId: 'prod-p1-inv' });
  assert(
    successCount === 1 && failCount === 1 && postRaceProd.stockQuantity === 0 && postRaceProd.inStock === false,
    'Concurrent checkout for 1 remaining unit permits strictly 1 order and sets inStock=false without negative stock'
  );

  // Cancel the winning order twice -> invalid second transition + single restock only
  const winningOrderId = (c1.statusCode === 201 ? c1 : c2).body.order.orderId;
  const cancelWin1 = await request({
    path: `/api/orders/${winningOrderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'cancelled' });
  const cancelWin2 = await request({
    path: `/api/orders/${winningOrderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'cancelled' });
  const afterRestockProd = await Product.findOne({ customId: 'prod-p1-inv' });
  assert(
    cancelWin1.statusCode === 200 && cancelWin2.statusCode === 400 && afterRestockProd.stockQuantity === 1 && afterRestockProd.inStock === true,
    'Order cancellation restocks global stock strictly once; repeat cancel rejected (400)'
  );

  // Calling releaseOrderReservation directly again on the already-restocked order is also a no-op
  const winningOrderDoc = await Order.findOne({ orderId: winningOrderId });
  await orderService.releaseOrderReservation(winningOrderDoc);
  const afterSecondRestock = await Product.findOne({ customId: 'prod-p1-inv' });
  assert(afterSecondRestock.stockQuantity === 1, 'Duplicate releaseOrderReservation is strictly idempotent');

  // Invalid order status transitions rejected
  const invalidTransition = await request({
    path: `/api/orders/${custOneOrderId}/status`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { orderStatus: 'delivered' });
  assert(invalidTransition.statusCode === 400, 'Invalid transition placed -> delivered rejected with 400');

  // COD refund rejected + Razorpay refund lifecycle (pending -> not refunded, processed + duplicate -> 409)
  const codRefund = await request({
    path: `/api/payments/${custOneOrderId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { reason: 'COD invalid refund test' });
  assert(codRefund.statusCode === 400, 'COD order refund rejected with 400');

  // Complete a paid Razorpay order
  const rzpCreate = await request({ path: '/api/payments/create-order', method: 'POST', headers: { Cookie: customerCookie } }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: validAddress,
    idempotencyKey: 'idem_p1_refund_1'
  });
  const rzpOrdId = rzpCreate.body.orderId;
  const rzpSig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${rzpCreate.body.razorpayOrderId}|pay_p1_refund_valid`).digest('hex');
  await request({ path: '/api/payments/verify', method: 'POST', headers: { Cookie: customerCookie } }, {
    orderId: rzpOrdId,
    razorpay_order_id: rzpCreate.body.razorpayOrderId,
    razorpay_payment_id: 'pay_p1_refund_valid',
    razorpay_signature: rzpSig
  });

  // Pending refund from gateway must NOT mark paymentStatus='refunded'
  mockRefundStatus = 'pending';
  const pendRefundRes = await request({
    path: `/api/payments/${rzpOrdId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { reason: 'Customer return' });
  assert(
    pendRefundRes.statusCode === 200 &&
    pendRefundRes.body.order.refundId &&
    pendRefundRes.body.order.paymentStatus === 'paid',
    'Gateway refund in pending status keeps paymentStatus=paid until confirmed'
  );

  // Duplicate refund request rejected with 409 Conflict
  const dupRefundRes = await request({
    path: `/api/payments/${rzpOrdId}/refund`,
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, { reason: 'Duplicate attempt' });
  assert(dupRefundRes.statusCode === 409, 'Duplicate refund initiation rejected with 409 Conflict');

  // Cleanup test products
  await Product.deleteMany({ customId: { $in: ['prod-sec-p1', 'prod-p1-inv', 'cloth-p1-multi'] } });

  paymentService.setTestRazorpayClient(null);
  process.env.RAZORPAY_KEY_ID = prevKeyId || '';
  process.env.RAZORPAY_KEY_SECRET = prevKeySecret || '';
}

module.exports = runPhase1SecurityTests;
