/**
 * TechMart — Stage 4D.2 Verification Suite: Checkout Workflow & Secure Order Creation
 * Verifies backend API endpoints, authoritative calculation engine, Option A shipping fee,
 * idempotency deduplication, customer isolation, and React SPA integration.
 */

import http from 'http';

const EXPRESS_URL = 'http://localhost:3000';
const VITE_URL = 'http://localhost:5173';

let totalPassed = 0;
let totalFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ [PASS] ${message}`);
    totalPassed++;
  } else {
    console.error(`  ✗ [FAIL] ${message}`);
    totalFailed++;
  }
}

function httpFetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {}
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data,
          json
        });
      });
    });

    req.on('error', reject);

    if (options.body) {
      const bodyStr = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      req.setHeader('Content-Type', 'application/json');
      req.setHeader('Content-Length', Buffer.byteLength(bodyStr));
      req.write(bodyStr);
    }

    req.end();
  });
}

async function main() {
  console.log('\n======================================================');
  console.log('  TechMart Stage 4D.2 Checkout & Order Creation Suite');
  console.log('======================================================\n');

  // 1. Verify Server Connectivity
  console.log('--- 1. Checking Backend and Vite Servers ---');
  try {
    const health = await httpFetch(`${EXPRESS_URL}/api/health`);
    assert(health.status === 200, 'Express backend active on port 3000');
  } catch (err) {
    console.error('Express is not running on port 3000:', err.message);
    process.exit(1);
  }

  try {
    const viteRes = await httpFetch(`${VITE_URL}/checkout`);
    assert(viteRes.status === 200, 'Vite dev server active and serves /checkout SPA route');
  } catch (err) {
    console.warn('Vite dev server warning:', err.message);
  }

  // 2. Unauthenticated Security Checks
  console.log('\n--- 2. Unauthenticated Order Access Guards ---');
  const unauthPost = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    body: { items: [], shippingAddress: {} }
  });
  assert(unauthPost.status === 401, 'Unauthenticated POST /api/orders returns 401 Unauthorized');

  const unauthGet = await httpFetch(`${EXPRESS_URL}/api/orders/ord_dummy_test`);
  assert(unauthGet.status === 401, 'Unauthenticated GET /api/orders/:id returns 401 Unauthorized');

  // 3. User Authentication
  console.log('\n--- 3. User Authentication for Checkout ---');
  // Register Customer Alpha dynamically
  const emailAlpha = `checkout.alpha.${Date.now()}@techmart.in`;
  const regAlpha = await httpFetch(`${EXPRESS_URL}/api/auth/register`, {
    method: 'POST',
    body: {
      name: 'Customer Alpha',
      email: emailAlpha,
      password: 'CustomerSecurePassword123!',
      confirmPassword: 'CustomerSecurePassword123!'
    }
  });
  assert(regAlpha.status === 201, 'Customer Alpha registered successfully');
  const cookieAlpha = regAlpha.headers['set-cookie']?.map((c) => c.split(';')[0]).join('; ');
  assert(Boolean(cookieAlpha), 'Customer Alpha session cookie obtained');

  // Register Customer Beta dynamically (for cross-user isolation testing)
  const emailBeta = `checkout.beta.${Date.now()}@techmart.in`;
  const regBeta = await httpFetch(`${EXPRESS_URL}/api/auth/register`, {
    method: 'POST',
    body: {
      name: 'Customer Beta',
      email: emailBeta,
      password: 'CustomerSecurePassword123!',
      confirmPassword: 'CustomerSecurePassword123!'
    }
  });
  assert(regBeta.status === 201, 'Customer Beta registered successfully');
  const cookieBeta = regBeta.headers['set-cookie']?.map((c) => c.split(';')[0]).join('; ');
  assert(Boolean(cookieBeta), 'Customer Beta session cookie obtained');

  // 4. Payload & Schema Validations
  console.log('\n--- 4. Payload & Schema Validations ---');
  const validAddress = {
    fullName: 'Rohan Sharma',
    addressLine1: 'Flat 402, Greenfield Apartments',
    addressLine2: 'Outer Ring Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560103',
    phone: '9876543210'
  };

  // Empty items
  const emptyItemsRes = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: { items: [], shippingAddress: validAddress }
  });
  assert(emptyItemsRes.status === 400, 'POST /api/orders with empty items array returns 400 Bad Request');

  // Missing address
  const missingAddrRes = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: { items: [{ productId: 'prod-1', quantity: 1 }], shippingAddress: null }
  });
  assert(missingAddrRes.status === 400, 'POST /api/orders with missing address returns 400 Bad Request');

  // Malformed / incomplete address
  const badPostalRes = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: { items: [{ productId: 'prod-1', quantity: 1 }], shippingAddress: { ...validAddress, postalCode: '' } }
  });
  assert(badPostalRes.status === 400, 'POST /api/orders with missing postalCode returns 400 Bad Request');

  // Nonexistent product
  const nonExistentRes = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: { items: [{ productId: 'non-existent-product-id', quantity: 1 }], shippingAddress: validAddress }
  });
  assert(nonExistentRes.status === 404, 'POST /api/orders with non-existent productId returns 404 Not Found');

  // Zero quantity
  const zeroQtyRes = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: { items: [{ productId: 'prod-1', quantity: 0 }], shippingAddress: validAddress }
  });
  assert(zeroQtyRes.status === 400, 'POST /api/orders with quantity 0 returns 400 Bad Request');

  // Invalid size variant
  const badSizeRes = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: { items: [{ productId: 'cloth-1', quantity: 1, size: 'INVALID_SIZE' }], shippingAddress: validAddress }
  });
  assert(badSizeRes.status === 400, 'POST /api/orders with invalid clothing size returns 400 Bad Request');

  // 5. Authoritative Pricing & Option A Delivery Fee (< ₹3,000)
  console.log('\n--- 5. Option A Delivery Fee: Under ₹3,000 Subtotal ---');
  // First, verify cloth-1 price (₹1,499 < ₹3,000)
  const cloth1Res = await httpFetch(`${EXPRESS_URL}/api/products/cloth-1`);
  const cloth1Price = cloth1Res.json.product.price;
  console.log(`  Catalog Price for cloth-1: ₹${cloth1Price}`);

  // Intentionally tamper with unitPrice, subtotal, shippingCharge, totalAmount
  const manipulatedOrder = {
    items: [
      { productId: 'cloth-1', quantity: 1, size: 'M', unitPrice: 1 }
    ],
    shippingAddress: validAddress,
    subtotal: 1,
    shippingCharge: 0,
    totalAmount: 1,
    idempotencyKey: `test_idem_${Date.now()}_under`
  };

  const createOrder1 = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: manipulatedOrder
  });

  assert(createOrder1.status === 201, 'POST /api/orders created successfully (201 Created)');
  const order1 = createOrder1.json.order;
  assert(Boolean(order1.orderId), `Order assigned custom orderId: ${order1.orderId}`);
  assert(order1.id === order1.orderId, 'order.id virtual correctly matches orderId');
  assert(order1.items[0].unitPrice === cloth1Price, 'Client price tampering ignored; authoritative price enforced');
  assert(order1.subtotal === cloth1Price, `Subtotal calculated authoritatively (₹${order1.subtotal})`);
  assert(order1.shippingCharge === 150, 'Option A Delivery Fee ₹150 enforced for subtotal < ₹3,000');
  assert(order1.totalAmount === cloth1Price + 150, `Total amount authoritatively equals subtotal + ₹150 (₹${order1.totalAmount})`);
  assert(order1.orderStatus === 'placed', 'Order status initialized to "placed"');
  assert(order1.paymentStatus === 'awaiting_payment', 'Payment status initialized to "awaiting_payment"');

  // 6. Option A Free Delivery (≥ ₹3,000 Subtotal)
  console.log('\n--- 6. Option A Delivery Fee: At or Above ₹3,000 Subtotal ---');
  const prod1Res = await httpFetch(`${EXPRESS_URL}/api/products/prod-1`);
  const prod1Price = prod1Res.json.product.price;
  console.log(`  Catalog Price for prod-1: ₹${prod1Price}`);

  const createOrder2 = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: {
      items: [{ productId: 'prod-1', quantity: 1 }],
      shippingAddress: validAddress,
      idempotencyKey: `test_idem_${Date.now()}_over`
    }
  });

  assert(createOrder2.status === 201, 'High-subtotal order created successfully (201 Created)');
  const order2 = createOrder2.json.order;
  assert(order2.subtotal === prod1Price, `Authoritative subtotal ₹${order2.subtotal} matches expected`);
  assert(order2.shippingCharge === 0, 'Option A Free Delivery (₹0) enforced for subtotal >= ₹3,000');
  assert(order2.totalAmount === prod1Price, 'Total amount strictly equals subtotal with no additional fees');

  // 7. Idempotency Key Deduplication
  console.log('\n--- 7. Idempotency Key Deduplication ---');
  const sharedKey = `idempotency_dup_key_${Date.now()}`;
  const firstReq = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: {
      items: [{ productId: 'prod-1', quantity: 1 }],
      shippingAddress: validAddress,
      idempotencyKey: sharedKey
    }
  });
  assert(firstReq.status === 201, 'First submission with idempotencyKey returns 201');
  const firstOrderId = firstReq.json.order.orderId;

  const replayReq = await httpFetch(`${EXPRESS_URL}/api/orders`, {
    method: 'POST',
    headers: { Cookie: cookieAlpha },
    body: {
      items: [{ productId: 'prod-1', quantity: 1 }],
      shippingAddress: validAddress,
      idempotencyKey: sharedKey
    }
  });
  assert(replayReq.status === 201, 'Duplicate submission returns 201 (or 200/cached)');
  assert(replayReq.json.order.orderId === firstOrderId, 'Duplicate submission returns original order without re-creating');

  // 8. Order Query & Customer Isolation
  console.log('\n--- 8. Order Query & Customer Data Isolation ---');
  // Customer Alpha queries their own order
  const getOrderOwner = await httpFetch(`${EXPRESS_URL}/api/orders/${firstOrderId}`, {
    headers: { Cookie: cookieAlpha }
  });
  assert(getOrderOwner.status === 200, 'Owner can retrieve their order details via GET /api/orders/:id');
  assert(getOrderOwner.json.order.orderId === firstOrderId, 'Returned order matches requested orderId');
  assert(getOrderOwner.json.order._id === undefined, 'Mongoose internal _id stripped from public response');
  assert(getOrderOwner.json.order.__v === undefined, 'Mongoose internal __v stripped from public response');

  // Customer Beta attempts to query Customer Alpha's order
  const getOrderForeign = await httpFetch(`${EXPRESS_URL}/api/orders/${firstOrderId}`, {
    headers: { Cookie: cookieBeta }
  });
  assert(getOrderForeign.status === 404, 'Non-owner receives 404 Not Found (Data Isolation preserved)');

  // 9. Vite Proxy Verification
  console.log('\n--- 9. Vite Dev Proxy to Express Backend ---');
  try {
    const proxyRes = await httpFetch(`${VITE_URL}/api/products/prod-1`);
    assert(proxyRes.status === 200, 'Vite dev server correctly proxies /api requests to Express');
  } catch (err) {
    console.warn('Vite proxy test warning:', err.message);
  }

  // Summary
  console.log('\n======================================================');
  console.log(`  VERIFICATION RESULTS:`);
  console.log(`  Passed: ${totalPassed}`);
  console.log(`  Failed: ${totalFailed}`);
  console.log(`  Success Rate: ${((totalPassed / (totalPassed + totalFailed)) * 100).toFixed(1)}%`);
  console.log('======================================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
