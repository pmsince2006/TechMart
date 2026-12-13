/**
 * TechMart Test Suite — Orders & Secure Checkout Tests
 * Demonstrates: Authoritative financial recalculation, Delivery fee policy (Option A),
 * Idempotency, Size variant validation, and Cross-user order isolation
 */

const { request } = require('./helpers');
const Product = require('../backend/models/Product');

async function runOrderTests(assert) {
  console.log('\n--- 7. Testing Orders & Secure Checkout Workflow ---');

  const validAddress = {
    fullName: 'Aarav Patel',
    phone: '9876543210',
    addressLine1: '402 Lotus Residency, MG Road',
    addressLine2: 'Near Central Mall',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400001',
    country: 'India'
  };

  // 7.1 Unauthenticated order creation rejected
  const unauthRes = await request({ path: '/api/orders', method: 'POST' }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(unauthRes.statusCode === 401, 'Unauthenticated POST /api/orders rejected with 401');

  // Register Customer Alpha
  const regAlpha = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Customer Alpha',
    email: 'alpha.orders@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
  });
  const cookieAlpha = regAlpha.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  // Register Customer Beta (for cross-user testing)
  const regBeta = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Customer Beta',
    email: 'beta.orders@test.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
  });
  const cookieBeta = regBeta.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  // 7.2 Empty cart rejection
  const emptyRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [],
    shippingAddress: validAddress
  });
  assert(emptyRes.statusCode === 400 && emptyRes.body.success === false, 'POST /api/orders rejects empty cart with 400');

  // 7.3 Invalid shipping address rejection
  const invalidAddrRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: { fullName: '', city: '' }
  });
  assert(invalidAddrRes.statusCode === 400 && invalidAddrRes.body.success === false, 'POST /api/orders rejects invalid delivery address');

  // 7.4 Nonexistent product rejection (404)
  const nonExistentRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-non-existent-999', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(nonExistentRes.statusCode === 404 && nonExistentRes.body.success === false, 'POST /api/orders rejects non-existent product with 404');

  // 7.5 Out of stock product rejection
  // Mark a test product temporarily out of stock
  await Product.findOneAndUpdate({ customId: 'prod-3' }, { inStock: false });
  const oosRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-3', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(oosRes.statusCode === 400 && oosRes.body.message.includes('out of stock'), 'POST /api/orders rejects out-of-stock product');
  // Restore stock
  await Product.findOneAndUpdate({ customId: 'prod-3' }, { inStock: true });

  // 7.6 Invalid quantity rejection (0 or negative)
  const invalidQtyRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-1', quantity: 0 }],
    shippingAddress: validAddress
  });
  assert(invalidQtyRes.statusCode === 400, 'POST /api/orders rejects quantity <= 0 with 400');

  // 7.7 Invalid clothing size rejection
  const invalidSizeRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'cloth-1', quantity: 1, size: 'XXXXL-INVALID' }],
    shippingAddress: validAddress
  });
  assert(invalidSizeRes.statusCode === 400 && invalidSizeRes.body.message.includes('not available'), 'POST /api/orders rejects invalid clothing size variant');

  // 7.8 Client Price & Total Manipulation Immunity (Critical Security Check)
  // Client attempts to buy prod-1 (authoritative price ~14,999) with hacked price of 1 and hacked total of 1
  const hackedRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{
      productId: 'prod-1',
      quantity: 1,
      price: 1,
      unitPrice: 1,
      lineTotal: 1
    }],
    subtotal: 1,
    shippingCharge: 0,
    totalAmount: 1,
    shippingAddress: validAddress
  });
  assert(hackedRes.statusCode === 201 && hackedRes.body.success === true, 'Order created successfully');
  assert(hackedRes.body.order.items[0].unitPrice > 1, 'Server overwrote manipulated unit price with authoritative price from MongoDB');
  assert(hackedRes.body.order.subtotal > 1, 'Server recalculated subtotal authoritatively');
  assert(hackedRes.body.order.totalAmount > 1, 'Server recalculated total amount authoritatively');

  // 7.9 Option A Delivery Fee Calculation (Below ₹3,000 threshold)
  // cloth-1 price is ₹1,499. Subtotal is 1,499 (< 3,000) -> Shipping must be ₹150, Total must be ₹1,649
  const belowThresholdRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'cloth-1', quantity: 1, size: 'M' }],
    shippingAddress: validAddress
  });
  assert(belowThresholdRes.statusCode === 201, 'Order below threshold placed successfully');
  const belowOrder = belowThresholdRes.body.order;
  assert(belowOrder.subtotal < 3000, 'Subtotal is below ₹3,000');
  assert(belowOrder.shippingCharge === 150, 'Delivery fee is exactly ₹150 for subtotal under ₹3,000 (Option A)');
  assert(belowOrder.totalAmount === belowOrder.subtotal + 150, 'Total amount correctly equals subtotal + ₹150');

  // 7.10 Option A Delivery Fee Calculation (At or Above ₹3,000 threshold)
  // prod-1 price is ₹14,999 (>= 3,000) -> Shipping must be ₹0 (FREE), Total must be ₹14,999
  const aboveThresholdRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-1', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(aboveThresholdRes.statusCode === 201, 'Order above threshold placed successfully');
  const aboveOrder = aboveThresholdRes.body.order;
  assert(aboveOrder.subtotal >= 3000, 'Subtotal is at or above ₹3,000');
  assert(aboveOrder.shippingCharge === 0, 'Delivery fee is ₹0 (FREE Delivery) for subtotal >= ₹3,000');
  assert(aboveOrder.totalAmount === aboveOrder.subtotal, 'Total amount strictly equals subtotal');

  // 7.11 Idempotency Key Duplicate Prevention
  const testIdempotencyKey = 'idem_test_duplicate_key_' + Date.now();
  const firstSubmission = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'cloth-1', quantity: 1, size: 'S' }],
    shippingAddress: validAddress,
    idempotencyKey: testIdempotencyKey
  });
  assert(firstSubmission.statusCode === 201, 'First submission creates order');
  const firstOrderId = firstSubmission.body.order.orderId;

  // Immediate retry with identical idempotencyKey
  const duplicateSubmission = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'cloth-1', quantity: 1, size: 'S' }],
    shippingAddress: validAddress,
    idempotencyKey: testIdempotencyKey
  });
  assert(duplicateSubmission.body.order.orderId === firstOrderId, 'Second submission with identical idempotencyKey returns existing order without creating a duplicate');

  // 7.12 Cross-User Access Isolation
  // Customer Alpha created firstOrderId. Customer Beta attempts to fetch it.
  const crossUserFetch = await request({
    path: `/api/orders/${firstOrderId}`,
    method: 'GET',
    headers: { Cookie: cookieBeta }
  });
  assert(crossUserFetch.statusCode === 404, "Customer Beta cannot view Customer Alpha's order (404 Not Found)");

  // Customer Alpha can view their own order
  const ownerFetch = await request({
    path: `/api/orders/${firstOrderId}`,
    method: 'GET',
    headers: { Cookie: cookieAlpha }
  });
  assert(ownerFetch.statusCode === 200 && ownerFetch.body.order.orderId === firstOrderId, 'Customer Alpha can view their own order');

  // 7.13 Sanitized Order Payload Verification
  const sanitized = ownerFetch.body.order;
  assert(sanitized.id === firstOrderId, 'order.id is mapped to orderId');
  assert(!sanitized._id && !sanitized.__v, 'order._id and __v are stripped from response');
  assert(sanitized.paymentStatus === 'awaiting_payment', "Payment status accurately represents 'awaiting_payment'");
  assert(sanitized.orderStatus === 'placed', "Order status defaults to 'placed'");

  // 7.14 Shipping Fee Boundary Tests (₹2,999.99, ₹3,000.00, ₹3,000.01)
  console.log('\n--- 7.14 Running Shipping Fee Boundary Tests ---');
  // Seed boundary test products in techmart_test
  await Product.create([
    {
      customId: 'prod-bound-below',
      name: 'Boundary Test Item Below Threshold',
      price: 2999.99,
      category: 'Electronics',
      image: '/images/products/test-below.jpg',
      inStock: true
    },
    {
      customId: 'prod-bound-exact',
      name: 'Boundary Test Item Exact Threshold',
      price: 3000.00,
      category: 'Electronics',
      image: '/images/products/test-exact.jpg',
      inStock: true
    },
    {
      customId: 'prod-bound-above',
      name: 'Boundary Test Item Above Threshold',
      price: 3000.01,
      category: 'Electronics',
      image: '/images/products/test-above.jpg',
      inStock: true
    }
  ]);

  // Test Boundary 1: ₹2,999.99 -> Delivery fee ₹150, Total ₹3,149.99
  const boundBelowRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-bound-below', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(boundBelowRes.statusCode === 201, 'Boundary below order created (201)');
  assert(boundBelowRes.body.order.subtotal === 2999.99, 'Boundary below subtotal is ₹2,999.99');
  assert(boundBelowRes.body.order.shippingCharge === 150, '₹2,999.99 subtotal incurs flat delivery fee of ₹150');
  assert(boundBelowRes.body.order.totalAmount === 3149.99, '₹2,999.99 totalAmount strictly equals ₹3,149.99');

  // Test Boundary 2: ₹3,000.00 -> Free delivery (₹0), Total ₹3,000.00
  const boundExactRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-bound-exact', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(boundExactRes.statusCode === 201, 'Boundary exact order created (201)');
  assert(boundExactRes.body.order.subtotal === 3000.00, 'Boundary exact subtotal is ₹3,000.00');
  assert(boundExactRes.body.order.shippingCharge === 0, '₹3,000.00 subtotal qualifies for FREE delivery (₹0)');
  assert(boundExactRes.body.order.totalAmount === 3000.00, '₹3,000.00 totalAmount strictly equals ₹3,000.00');

  // Test Boundary 3: ₹3,000.01 -> Free delivery (₹0), Total ₹3,000.01
  const boundAboveRes = await request({ path: '/api/orders', method: 'POST', headers: { Cookie: cookieAlpha } }, {
    items: [{ productId: 'prod-bound-above', quantity: 1 }],
    shippingAddress: validAddress
  });
  assert(boundAboveRes.statusCode === 201, 'Boundary above order created (201)');
  assert(boundAboveRes.body.order.subtotal === 3000.01, 'Boundary above subtotal is ₹3,000.01');
  assert(boundAboveRes.body.order.shippingCharge === 0, '₹3,000.01 subtotal qualifies for FREE delivery (₹0)');
  assert(boundAboveRes.body.order.totalAmount === 3000.01, '₹3,000.01 totalAmount strictly equals ₹3,000.01');

  // 7.15 Customer Order History API (GET /api/orders)
  console.log('\n--- 7.15 Running Customer Order History Tests ---');
  // Unauthenticated GET /api/orders returns 401
  const unauthHistoryRes = await request({ path: '/api/orders', method: 'GET' });
  assert(unauthHistoryRes.statusCode === 401, 'Unauthenticated GET /api/orders rejected with 401');

  // Customer Alpha fetches order history
  const historyAlphaRes = await request({ path: '/api/orders', method: 'GET', headers: { Cookie: cookieAlpha } });
  assert(historyAlphaRes.statusCode === 200, 'Customer Alpha GET /api/orders returns 200 OK');
  assert(Array.isArray(historyAlphaRes.body.orders), 'Order history returns an array of orders');
  assert(historyAlphaRes.body.total >= 4, 'Total orders reflects all orders created by Customer Alpha');
  assert(historyAlphaRes.body.orders.every(o => o.orderId && o.totalAmount), 'Every order contains orderId and totalAmount');
  assert(historyAlphaRes.body.orders[0].createdAt >= historyAlphaRes.body.orders[1]?.createdAt, 'Orders sorted by newest first');

  // Customer Beta order history isolation (Beta has placed 0 orders)
  const historyBetaRes = await request({ path: '/api/orders', method: 'GET', headers: { Cookie: cookieBeta } });
  assert(historyBetaRes.statusCode === 200, 'Customer Beta GET /api/orders returns 200 OK');
  assert(historyBetaRes.body.total === 0, 'Customer Beta order history is isolated and initially empty (0 orders)');

  // Pagination on Order History
  const pageRes = await request({ path: '/api/orders?page=1&limit=2', method: 'GET', headers: { Cookie: cookieAlpha } });
  assert(pageRes.statusCode === 200, 'Paginated GET /api/orders?page=1&limit=2 returns 200 OK');
  assert(pageRes.body.count === 2, 'Page limit correctly limits orders returned to 2');
  assert(pageRes.body.page === 1, 'Page number correctly returned as 1');
  assert(pageRes.body.totalPages >= 2, 'Total pages calculated accurately for limit=2');
}

module.exports = runOrderTests;
