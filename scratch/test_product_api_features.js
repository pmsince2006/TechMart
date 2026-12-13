const http = require('http');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

process.env.PORT = '4002';
process.env.TEST_MODE = 'true';
process.env.MONGODB_DB_NAME = 'techmart_test';

const { connectDB, disconnectDB } = require('../backend/config/database');
const { seedTestDatabase, cleanTestDatabase } = require('../test/helpers');
const { createUser, generateToken } = require('../backend/services/authService');
const { server } = require('../backend/server');

function makeRequest(options, body = null) {
  return new Promise((resolve, reject) => {
    const defaultHeaders = { 'Content-Type': 'application/json' };
    const reqOpts = {
      host: 'localhost',
      port: 4002,
      ...options,
      headers: { ...defaultHeaders, ...(options.headers || {}) }
    };

    const req = http.request(reqOpts, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(raw); } catch {}
        resolve({ statusCode: res.statusCode, headers: res.headers, body: json || raw });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runDetailedApiTests() {
  console.log('=== STAGE 3B: DETAILED PRODUCT API FEATURE VERIFICATION ===');
  await connectDB();
  assert.strictEqual(require('mongoose').connection.name, 'techmart_test', 'Must be techmart_test');
  await seedTestDatabase();

  if (!server.listening) {
    await new Promise(r => server.listen(4002, '0.0.0.0', r));
  }

  // Create admin for authorized actions
  const admin = await createUser({
    name: 'Admin Test',
    email: 'admin.stage3b@techmart.in',
    password: 'AdminPassword123!',
    role: 'admin'
  });
  const adminCookie = `techmart_token=${generateToken(admin)}`;

  // 1. Main catalogue retrieval
  const mainRes = await makeRequest({ path: '/api/products', method: 'GET' });
  assert.strictEqual(mainRes.statusCode, 200, 'Main catalogue retrieval returns 200');
  assert(Array.isArray(mainRes.body), 'Main catalogue returns array');
  assert.strictEqual(mainRes.body.length, 33, 'Main catalogue returns 33 items');
  console.log('PASS 1: Main catalogue retrieval (33 items)');

  // 2. Clothing catalogue retrieval
  const clothRes = await makeRequest({ path: '/api/clothing', method: 'GET' });
  assert.strictEqual(clothRes.statusCode, 200, 'Clothing catalogue retrieval returns 200');
  assert(Array.isArray(clothRes.body), 'Clothing catalogue returns array');
  assert.strictEqual(clothRes.body.length, 16, 'Clothing catalogue returns 16 items');
  assert(clothRes.body.every(c => c.department && c.clothingType), 'Clothing items have department and clothingType');
  console.log('PASS 2: Clothing catalogue retrieval (16 items)');

  // 3. Single-product retrieval
  const singleRes = await makeRequest({ path: '/api/products/prod-1', method: 'GET' });
  assert.strictEqual(singleRes.statusCode, 200, 'Single-product retrieval returns 200');
  assert.strictEqual(singleRes.body.product.id, 'prod-1', 'Single-product ID is prod-1');
  assert.strictEqual(singleRes.body.product._id, undefined, '_id is not exposed');
  assert.strictEqual(singleRes.body.product.__v, undefined, '__v is not exposed');
  console.log('PASS 3: Single-product retrieval (prod-1)');

  // 4. Search
  const searchRes = await makeRequest({ path: '/api/products?search=wireless', method: 'GET' });
  assert.strictEqual(searchRes.statusCode, 200);
  assert(searchRes.body.length > 0, 'Search finds wireless products');
  console.log(`PASS 4: Search keyword "wireless" returned ${searchRes.body.length} items`);

  // 5. Category filtering
  const catRes = await makeRequest({ path: '/api/products?category=Electronics', method: 'GET' });
  assert.strictEqual(catRes.statusCode, 200);
  assert(catRes.body.every(p => p.category.toLowerCase() === 'electronics'), 'All items belong to Electronics');
  console.log(`PASS 5: Category filter "Electronics" returned ${catRes.body.length} items`);

  // 6. Price filtering
  const priceRes = await makeRequest({ path: '/api/products?minPrice=2000&maxPrice=10000', method: 'GET' });
  assert.strictEqual(priceRes.statusCode, 200);
  assert(priceRes.body.every(p => p.price >= 2000 && p.price <= 10000), 'All items within price range');
  console.log(`PASS 6: Price filter ₹2,000 - ₹10,000 returned ${priceRes.body.length} items`);

  // 7. Sorting
  const sortRes = await makeRequest({ path: '/api/products?sortBy=price-asc', method: 'GET' });
  assert.strictEqual(sortRes.statusCode, 200);
  assert(Number(sortRes.body[0].price) <= Number(sortRes.body[sortRes.body.length - 1].price), 'Sorted in ascending order');
  console.log('PASS 7: Sorting price-asc works');

  // 8. Pagination
  const pageRes = await makeRequest({ path: '/api/products?page=2&limit=5', method: 'GET' });
  assert.strictEqual(pageRes.statusCode, 200);
  assert.strictEqual(pageRes.body.success, true);
  assert.strictEqual(pageRes.body.page, 2);
  assert.strictEqual(pageRes.body.limit, 5);
  assert.strictEqual(pageRes.body.total, 33);
  assert.strictEqual(pageRes.body.totalPages, 7);
  assert.strictEqual(pageRes.body.data.length, 5);
  console.log('PASS 8: Pagination envelope (page 2, limit 5, total 33, totalPages 7)');

  // 9. Product creation (Admin only)
  const createPayload = {
    name: 'Test Mechanical Keycap Set',
    category: 'Electronics',
    subcategory: 'Computer Gear',
    price: 2499,
    description: 'PBT doubleshot minimalist keycaps'
  };
  const createRes = await makeRequest({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, createPayload);
  assert.strictEqual(createRes.statusCode, 201);
  const createdId = createRes.body.product.id;
  assert(createdId.startsWith('prod-'), 'Generated ID starts with prod-');
  console.log(`PASS 9: Product creation (created ID: ${createdId})`);

  // 10. Product update (Admin only)
  const updateRes = await makeRequest({
    path: `/api/products/${createdId}`,
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, { name: 'Test Mechanical Keycap Set Updated', price: 2999 });
  assert.strictEqual(updateRes.statusCode, 200);
  assert.strictEqual(updateRes.body.product.name, 'Test Mechanical Keycap Set Updated');
  assert.strictEqual(updateRes.body.product.price, 2999);
  console.log('PASS 10: Product update (PUT)');

  // 11. Product deletion (Admin only)
  const deleteRes = await makeRequest({
    path: `/api/products/${createdId}`,
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert.strictEqual(deleteRes.statusCode, 200);
  console.log('PASS 11: Product deletion (DELETE)');

  // 12. Invalid product ID and 404 response
  const notFoundRes = await makeRequest({ path: `/api/products/${createdId}`, method: 'GET' });
  assert.strictEqual(notFoundRes.statusCode, 404);
  console.log('PASS 12: Invalid product ID returns 404');

  // Cleanup
  await cleanTestDatabase();
  await disconnectDB();
  server.close();
  console.log('\nAll 12 feature verification points passed successfully!');
}

runDetailedApiTests().catch(err => {
  console.error('[Feature Test Failed]', err);
  process.exit(1);
});
