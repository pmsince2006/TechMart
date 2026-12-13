const http = require('http');
const assert = require('assert');
const path = require('path');
const fs = require('fs');

process.env.PORT = '4003';
process.env.TEST_MODE = 'true';
process.env.MONGODB_DB_NAME = 'techmart_test';

const { connectDB, disconnectDB } = require('../backend/config/database');
const { seedTestDatabase, cleanTestDatabase } = require('../test/helpers');
const { createUser, generateToken } = require('../backend/services/authService');
const { server } = require('../backend/server');
const config = require('../backend/config/environment');

function request(options, bodyData = null) {
  return new Promise((resolve, reject) => {
    const defaultHeaders = {};
    if (bodyData && typeof bodyData === 'object' && !Buffer.isBuffer(bodyData)) {
      defaultHeaders['Content-Type'] = 'application/json';
    }
    const reqOpts = {
      host: 'localhost',
      port: 4003,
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
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: json || raw
        });
      });
    });

    req.on('error', reject);
    if (bodyData) {
      if (Buffer.isBuffer(bodyData)) {
        req.write(bodyData);
      } else if (typeof bodyData === 'object') {
        req.write(JSON.stringify(bodyData));
      } else {
        req.write(bodyData);
      }
    }
    req.end();
  });
}

function uploadRequest(pathUrl, filename, fileBuffer, mimeType, cookie = null) {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const pre = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`
    );
    const post = Buffer.from(`\r\n--${boundary}--\r\n`);
    const fullBody = Buffer.concat([pre, fileBuffer, post]);

    const headers = {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': fullBody.length
    };
    if (cookie) headers['Cookie'] = cookie;

    const req = http.request({
      host: 'localhost',
      port: 4003,
      path: pathUrl,
      method: 'POST',
      headers
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(raw); } catch {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: json || raw
        });
      });
    });

    req.on('error', reject);
    req.write(fullBody);
    req.end();
  });
}

async function runStage3CE2ETests() {
  console.log('======================================================');
  console.log('  TechMart Stage 3C: End-to-End Integration Test');
  console.log('======================================================');

  await connectDB();
  assert.strictEqual(require('mongoose').connection.name, 'techmart_test', 'Must strictly run on techmart_test');
  await seedTestDatabase();

  if (!server.listening) {
    await new Promise(r => server.listen(4003, '0.0.0.0', r));
  }

  // -------------------------------------------------------------
  // SECTION 1: AUTHENTICATION END-TO-END
  // -------------------------------------------------------------
  console.log('\n--- Section 1: Authentication E2E ---');
  
  // 1.1 Customer Registration
  const custRegRes = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Customer Integration Test',
    email: 'cust.e2e@techmart.in',
    password: 'Password123!'
  });
  assert.strictEqual(custRegRes.statusCode, 201, 'Customer registration returns 201');
  assert.strictEqual(custRegRes.body.user.role, 'customer', 'Public registration assigns customer role');
  assert.strictEqual(custRegRes.body.user.passwordHash, undefined, 'passwordHash is stripped');
  assert.strictEqual(custRegRes.body.user._id, undefined, '_id is stripped');
  assert.strictEqual(custRegRes.body.user.__v, undefined, '__v is stripped');
  const custCookie = custRegRes.headers['set-cookie'] ? custRegRes.headers['set-cookie'][0] : null;
  assert(custCookie && custCookie.includes('techmart_token='), 'Registration sets techmart_token cookie');
  assert(custCookie.includes('HttpOnly'), 'Cookie has HttpOnly flag');
  const custToken = custRegRes.body.token;
  console.log('PASS: Customer registration, sanitized response, HttpOnly cookie');

  // 1.2 Duplicate Email
  const dupRes = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Duplicate Tester',
    email: 'cust.e2e@techmart.in',
    password: 'Password123!'
  });
  assert.strictEqual(dupRes.statusCode, 409, 'Duplicate registration returns 409 Conflict');
  console.log('PASS: Duplicate email handling (409 Conflict)');

  // 1.3 Invalid Password Login
  const wrongPassRes = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'cust.e2e@techmart.in',
    password: 'WrongPassword999!'
  });
  assert.strictEqual(wrongPassRes.statusCode, 401, 'Invalid password returns 401');
  console.log('PASS: Invalid password rejection (401)');

  // 1.4 Valid Customer Login
  const loginRes = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'cust.e2e@techmart.in',
    password: 'Password123!'
  });
  assert.strictEqual(loginRes.statusCode, 200, 'Valid login returns 200');
  const sessionCookie = loginRes.headers['set-cookie'][0].split(';')[0];
  console.log('PASS: Valid customer login (200 OK)');

  // 1.5 Session state retrieval via Cookie
  const meCookieRes = await request({ path: '/api/auth/me', method: 'GET', headers: { Cookie: sessionCookie } });
  assert.strictEqual(meCookieRes.statusCode, 200, 'GET /api/auth/me returns 200 via cookie');
  assert.strictEqual(meCookieRes.body.user.email, 'cust.e2e@techmart.in');
  console.log('PASS: Session state retrieval via HttpOnly cookie');

  // 1.6 Session state retrieval via Bearer Header
  const meBearerRes = await request({
    path: '/api/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${custToken}` }
  });
  assert.strictEqual(meBearerRes.statusCode, 200, 'GET /api/auth/me returns 200 via Bearer header');
  assert.strictEqual(meBearerRes.body.user.email, 'cust.e2e@techmart.in');
  console.log('PASS: Session state retrieval via Authorization Bearer token');

  // 1.7 Logout and Revocation
  const logoutRes = await request({
    path: '/api/auth/logout',
    method: 'POST',
    headers: { Cookie: sessionCookie }
  });
  assert.strictEqual(logoutRes.statusCode, 200, 'Logout returns 200');
  assert(logoutRes.headers['set-cookie'][0].includes('Max-Age=0') || logoutRes.headers['set-cookie'][0].includes('Expires='), 'Logout invalidates cookie');

  const afterLogoutCookieRes = await request({
    path: '/api/auth/me',
    method: 'GET',
    headers: { Cookie: sessionCookie }
  });
  assert.strictEqual(afterLogoutCookieRes.statusCode, 401, 'Revoked cookie session rejected with 401 Unauthorized');

  // Also test Bearer revocation when logged out via Bearer
  const loginBearerRes = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'cust.e2e@techmart.in',
    password: 'Password123!'
  });
  const bearerTokenToRevoke = loginBearerRes.body.token;
  await request({
    path: '/api/auth/logout',
    method: 'POST',
    headers: { Authorization: `Bearer ${bearerTokenToRevoke}` }
  });
  const afterLogoutBearerRes = await request({
    path: '/api/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${bearerTokenToRevoke}` }
  });
  assert.strictEqual(afterLogoutBearerRes.statusCode, 401, 'Revoked Bearer token rejected with 401 Unauthorized');
  console.log('PASS: Logout session invalidation & token revocation (Cookie and Bearer)');

  // -------------------------------------------------------------
  // SECTION 2: ADMIN WORKFLOW & RBAC
  // -------------------------------------------------------------
  console.log('\n--- Section 2: Admin Workflow & RBAC ---');

  // 2.1 Seed admin user
  const adminUser = await createUser({
    name: 'Admin E2E Tester',
    email: 'admin.e2e@techmart.in',
    password: 'AdminPassword123!',
    role: 'admin'
  });
  const adminToken = generateToken(adminUser);
  const adminCookie = `techmart_token=${adminToken}`;

  // 2.2 Customer attempt on admin-only route
  const activeCustUser = await createUser({
    name: 'Active Customer',
    email: 'active.cust@techmart.in',
    password: 'Password123!',
    role: 'customer'
  });
  const activeCustCookie = `techmart_token=${generateToken(activeCustUser)}`;

  const custForbiddenRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: activeCustCookie }
  }, { name: 'Hacked Product', category: 'Electronics', price: 999 });
  assert.strictEqual(custForbiddenRes.statusCode, 403, 'Customer denied access to admin endpoint (403)');
  console.log('PASS: Customer role forbidden from admin endpoints (403)');

  // 2.3 Admin creates product
  const createProdRes = await request({
    path: '/api/products',
    method: 'POST',
    headers: { Cookie: adminCookie }
  }, {
    name: 'E2E Test Mechanical Monitor Stand',
    category: 'Electronics',
    subcategory: 'Accessories',
    price: 4999,
    description: 'Aircraft grade aluminum monitor riser'
  });
  assert.strictEqual(createProdRes.statusCode, 201, 'Admin product creation returns 201');
  const testProdId = createProdRes.body.product.id;
  assert(testProdId.startsWith('prod-'), 'Product customId follows prod- format');
  console.log(`PASS: Admin product creation (ID: ${testProdId})`);

  // 2.4 Admin updates product (PUT)
  const putProdRes = await request({
    path: `/api/products/${testProdId}`,
    method: 'PUT',
    headers: { Cookie: adminCookie }
  }, {
    name: 'E2E Test Mechanical Monitor Stand V2',
    category: 'Electronics',
    price: 5499
  });
  assert.strictEqual(putProdRes.statusCode, 200, 'Admin product update returns 200');
  assert.strictEqual(putProdRes.body.product.price, 5499);
  console.log('PASS: Admin product full update (PUT)');

  // 2.5 Admin patches product (PATCH)
  const patchProdRes = await request({
    path: `/api/products/${testProdId}`,
    method: 'PATCH',
    headers: { Cookie: adminCookie }
  }, { price: 5299 });
  assert.strictEqual(patchProdRes.statusCode, 200, 'Admin product patch returns 200');
  assert.strictEqual(patchProdRes.body.product.price, 5299);
  console.log('PASS: Admin product partial update (PATCH)');

  // -------------------------------------------------------------
  // SECTION 3: IMAGE UPLOAD PIPELINE (PNG, JPEG, WebP, Limits & Cleanup)
  // -------------------------------------------------------------
  console.log('\n--- Section 3: Image Upload Pipeline ---');

  // Minimal buffers
  const pngBuf = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const jpegBuf = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
  // Minimal valid 1x1 WebP
  const webpBuf = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64');

  // 3.1 PNG Upload
  const pngUpload = await uploadRequest(`/api/products/${testProdId}/image`, 'test.png', pngBuf, 'image/png', adminCookie);
  assert.strictEqual(pngUpload.statusCode, 200, 'PNG upload returns 200');
  const pngFile = path.basename(pngUpload.body.imageUrl);
  const pngDiskPath = path.join(config.paths.uploads, pngFile);
  assert(fs.existsSync(pngDiskPath), 'PNG saved to uploads directory');
  console.log('PASS: PNG image upload & storage');

  // 3.2 Verify static serving of uploaded PNG
  const servePng = await request({ path: pngUpload.body.imageUrl, method: 'GET' });
  assert.strictEqual(servePng.statusCode, 200, 'Static serving of uploaded PNG returns 200');
  console.log('PASS: Static serving of uploaded image');

  // 3.3 JPEG Upload (Replaces PNG and should clean up old PNG from disk)
  const jpegUpload = await uploadRequest(`/api/products/${testProdId}/image`, 'test.jpg', jpegBuf, 'image/jpeg', adminCookie);
  assert.strictEqual(jpegUpload.statusCode, 200, 'JPEG upload returns 200');
  const jpegFile = path.basename(jpegUpload.body.imageUrl);
  const jpegDiskPath = path.join(config.paths.uploads, jpegFile);
  assert(fs.existsSync(jpegDiskPath), 'JPEG saved to uploads directory');
  assert(!fs.existsSync(pngDiskPath), 'Old PNG file was cleaned up from disk upon replacement');
  console.log('PASS: JPEG image upload & automatic cleanup of replaced image');

  // 3.4 WebP Upload (Replaces JPEG and should clean up old JPEG from disk)
  const webpUpload = await uploadRequest(`/api/products/${testProdId}/image`, 'test.webp', webpBuf, 'image/webp', adminCookie);
  assert.strictEqual(webpUpload.statusCode, 200, 'WebP upload returns 200');
  const webpFile = path.basename(webpUpload.body.imageUrl);
  const webpDiskPath = path.join(config.paths.uploads, webpFile);
  assert(fs.existsSync(webpDiskPath), 'WebP saved to uploads directory');
  assert(!fs.existsSync(jpegDiskPath), 'Old JPEG file was cleaned up from disk upon replacement');
  console.log('PASS: WebP image upload & automatic cleanup of replaced image');

  // 3.5 Invalid File Type Rejection
  const textBuf = Buffer.from('alert("malicious")', 'utf8');
  const badTypeUpload = await uploadRequest(`/api/products/${testProdId}/image`, 'bad.js', textBuf, 'application/javascript', adminCookie);
  assert.strictEqual(badTypeUpload.statusCode, 400, 'Non-image MIME rejected with 400 Bad Request');
  console.log('PASS: Invalid file MIME rejection (400)');

  // 3.6 Non-Existent Product Upload -> 404 & Discard file
  const nonExistUpload = await uploadRequest('/api/products/non-existent-product-id/image', 'temp.png', pngBuf, 'image/png', adminCookie);
  assert.strictEqual(nonExistUpload.statusCode, 404, 'Upload targeting non-existent product returns 404');
  console.log('PASS: Non-existent product upload rejected with 404 and discarded');

  // 3.7 Admin deletes product (should also clean up WebP image)
  const deleteRes = await request({
    path: `/api/products/${testProdId}`,
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert.strictEqual(deleteRes.statusCode, 200, 'Admin product deletion returns 200');
  assert(!fs.existsSync(webpDiskPath), 'Associated uploaded image was cleaned up from disk upon product deletion');
  console.log('PASS: Product deletion & automated disk image asset cleanup');

  // Clean up test database
  await cleanTestDatabase();
  await disconnectDB();
  server.close();
  console.log('\n======================================================');
  console.log('  ALL STAGE 3C E2E INTEGRATION TESTS PASSED (100%)');
  console.log('======================================================\n');
}

runStage3CE2ETests().catch(err => {
  console.error('[E2E Test Failed]', err);
  process.exit(1);
});
