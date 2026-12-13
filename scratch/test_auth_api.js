/**
 * Comprehensive Integration Test Suite for TechMart Auth & API
 * Runs server on port 3999 and exercises all academic syllabus endpoints
 * 
 * CRITICAL TEST SAFETY: Uses isolated test fixtures (test_users.json)
 * so production backend/data/users.json is NEVER overwritten.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

// Set TEST PORT before requiring server logic
process.env.PORT = '3999';
process.env.TEST_MODE = 'true';
process.env.MONGODB_DB_NAME = 'techmart_test';

// CRITICAL TEST SAFETY: Use isolated temporary test storage
const TEST_USERS_PATH = path.join(__dirname, 'test_users_fixture.json');
fs.writeFileSync(TEST_USERS_PATH, '[]\n', 'utf8');
process.env.USERS_FILE = TEST_USERS_PATH;
const USERS_PATH = TEST_USERS_PATH;

const { connectDB, disconnectDB } = require('../backend/config/database');
const User = require('../backend/models/User');
const Product = require('../backend/models/Product');
const { seedTestDatabase } = require('../test/helpers');

// Require server
const { server } = require('../backend/server');

// Cleanup helper
async function cleanup() {
  try {
    if (fs.existsSync(TEST_USERS_PATH)) {
      fs.unlinkSync(TEST_USERS_PATH);
    }
  } catch (_) {}
  try {
    await User.deleteMany({});
    await disconnectDB();
  } catch (_) {}
}

// Helper to make HTTP requests
function request(options, bodyData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const rawBody = Buffer.concat(chunks).toString('utf8');
        let parsedJson = null;
        try {
          parsedJson = JSON.parse(rawBody);
        } catch (_) {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsedJson || rawBody
        });
      });
    });

    req.on('error', reject);

    if (bodyData) {
      const payload = typeof bodyData === 'string' ? bodyData : JSON.stringify(bodyData);
      req.setHeader('Content-Type', 'application/json');
      req.setHeader('Content-Length', Buffer.byteLength(payload));
      req.write(payload);
    }

    req.end();
  });
}

async function runTests() {
  console.log('--- Starting TechMart Auth & API Test Suite on Port 3999 ---\n');
  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${testName}`);
      failed++;
    }
  }

  try {
    await connectDB();
    await User.deleteMany({}); // Ensure clean state in techmart_test
    if ((await Product.countDocuments()) === 0) {
      await seedTestDatabase();
    }
    if (!server.listening) {
      await new Promise(r => server.listen(3999, '0.0.0.0', r));
    }

    // 1. Health check
    const healthRes = await request({ host: 'localhost', port: 3999, path: '/api/health', method: 'GET' });
    assert(healthRes.statusCode === 200 && healthRes.body.status === 'ok', 'GET /api/health returns 200 OK');

    // 2. Clothing Catalog check
    const clothingRes = await request({ host: 'localhost', port: 3999, path: '/api/clothing', method: 'GET' });
    assert(clothingRes.statusCode === 200 && Array.isArray(clothingRes.body), 'GET /api/clothing returns 200 with product list');

    // 3. Static routes
    const homeRes = await request({ host: 'localhost', port: 3999, path: '/', method: 'GET' });
    assert(homeRes.statusCode === 200 && homeRes.headers['content-type'].includes('text/html'), 'GET / serves index.html');

    const clothingPageRes = await request({ host: 'localhost', port: 3999, path: '/clothing', method: 'GET' });
    assert(clothingPageRes.statusCode === 200 && clothingPageRes.headers['content-type'].includes('text/html'), 'GET /clothing serves clothing.html');

    const loginPageRes = await request({ host: 'localhost', port: 3999, path: '/login', method: 'GET' });
    assert(loginPageRes.statusCode === 200 && loginPageRes.headers['content-type'].includes('text/html'), 'GET /login serves login.html');

    const regPageRes = await request({ host: 'localhost', port: 3999, path: '/register', method: 'GET' });
    assert(regPageRes.statusCode === 200 && regPageRes.headers['content-type'].includes('text/html'), 'GET /register serves register.html');

    const authCssRes = await request({ host: 'localhost', port: 3999, path: '/css/auth.css', method: 'GET' });
    assert(authCssRes.statusCode === 200 && authCssRes.headers['content-type'].includes('text/css'), 'GET /css/auth.css serves stylesheet');

    const authJsRes = await request({ host: 'localhost', port: 3999, path: '/js/auth.js', method: 'GET' });
    assert(authJsRes.statusCode === 200 && authJsRes.headers['content-type'].includes('application/javascript'), 'GET /js/auth.js serves script');

    const headerAuthJsRes = await request({ host: 'localhost', port: 3999, path: '/js/header-auth.js', method: 'GET' });
    assert(headerAuthJsRes.statusCode === 200 && headerAuthJsRes.headers['content-type'].includes('application/javascript'), 'GET /js/header-auth.js serves header auth script');

    const clothingCssRes = await request({ host: 'localhost', port: 3999, path: '/css/clothing.css', method: 'GET' });
    assert(clothingCssRes.statusCode === 200 && clothingCssRes.headers['content-type'].includes('text/css'), 'GET /css/clothing.css serves clothing stylesheet');

    // 4. Method Not Allowed (405) checks
    const wrongMethodReg = await request({ host: 'localhost', port: 3999, path: '/api/auth/register', method: 'GET' });
    assert(wrongMethodReg.statusCode === 405, 'GET /api/auth/register returns 405 Method Not Allowed');

    const wrongMethodLogin = await request({ host: 'localhost', port: 3999, path: '/api/auth/login', method: 'GET' });
    assert(wrongMethodLogin.statusCode === 405, 'GET /api/auth/login returns 405 Method Not Allowed');

    const wrongMethodMe = await request({ host: 'localhost', port: 3999, path: '/api/auth/me', method: 'POST' });
    assert(wrongMethodMe.statusCode === 405, 'POST /api/auth/me returns 405 Method Not Allowed');

    // 5. Validation failures on registration (400)
    const emptyReg = await request({ host: 'localhost', port: 3999, path: '/api/auth/register', method: 'POST' }, {});
    assert(emptyReg.statusCode === 400 && emptyReg.body.success === false, 'POST /api/auth/register with empty body returns 400 Bad Request');

    const shortPassReg = await request({ host: 'localhost', port: 3999, path: '/api/auth/register', method: 'POST' }, {
      name: 'Rohan Gupta',
      email: 'rohan@example.com',
      password: 'short',
      confirmPassword: 'short'
    });
    assert(shortPassReg.statusCode === 400 && shortPassReg.body.errors.some(e => e.includes('8 characters')), 'POST /api/auth/register with password < 8 chars returns 400 with specific error');

    const mismatchReg = await request({ host: 'localhost', port: 3999, path: '/api/auth/register', method: 'POST' }, {
      name: 'Rohan Gupta',
      email: 'rohan@example.com',
      password: 'password123',
      confirmPassword: 'differentpassword'
    });
    assert(mismatchReg.statusCode === 400 && mismatchReg.body.errors.some(e => e.includes('do not match')), 'POST /api/auth/register with mismatched passwords returns 400');

    // 6. Valid Registration (201 Created)
    const validReg = await request({ host: 'localhost', port: 3999, path: '/api/auth/register', method: 'POST' }, {
      name: 'Priya Sharma',
      email: 'Priya.Sharma@TechMart.in',
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!'
    });
    assert(validReg.statusCode === 201 && validReg.body.success === true, 'POST /api/auth/register with valid data returns 201 Created');
    assert(validReg.body.user && validReg.body.user.email === 'priya.sharma@techmart.in', 'Response returns normalized email in user object');
    assert(!validReg.body.user.password && !validReg.body.user.passwordHash, 'Response NEVER exposes password or passwordHash');

    // Verify registration issues valid session cookie
    const regSetCookie = validReg.headers['set-cookie'];
    assert(regSetCookie && regSetCookie.some(c => c.includes('techmart_session') || c.includes('techmart_token')), 'Registration issues genuine auth cookie');
    const regCookieStr = regSetCookie.find(c => c.includes('techmart_session') || c.includes('techmart_token')).split(';')[0];

    // Verify GET /api/auth/me works immediately after registration
    const meAfterReg = await request({
      host: 'localhost',
      port: 3999,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Cookie': regCookieStr }
    });
    assert(meAfterReg.statusCode === 200 && meAfterReg.body.authenticated === true, 'GET /api/auth/me confirms authenticated session immediately after registration');

    // Verify storage in isolated test database (MongoDB)
    const storedUser = await User.findOne({ email: 'priya.sharma@techmart.in' }).select('+passwordHash');
    assert(storedUser && storedUser.passwordHash.startsWith('$2'), 'User record is safely persisted with bcrypt hash ($2)');
    assert(!storedUser.password, 'Raw password is NEVER stored in database');

    // 7. Duplicate Registration (409 Conflict)
    const duplicateReg = await request({ host: 'localhost', port: 3999, path: '/api/auth/register', method: 'POST' }, {
      name: 'Priya Sharma Duplicate',
      email: 'priya.sharma@techmart.in', // case-insensitive check
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!'
    });
    assert(duplicateReg.statusCode === 409 && duplicateReg.body.success === false, 'Duplicate email registration returns 409 Conflict');

    // 8. Login validation & error handling
    const wrongPassLogin = await request({ host: 'localhost', port: 3999, path: '/api/auth/login', method: 'POST' }, {
      email: 'priya.sharma@techmart.in',
      password: 'WrongPassword456'
    });
    assert(wrongPassLogin.statusCode === 401 && wrongPassLogin.body.message === 'Invalid email address or password.', 'Login with wrong password returns 401 Unauthorized with generic message');

    const unknownUserLogin = await request({ host: 'localhost', port: 3999, path: '/api/auth/login', method: 'POST' }, {
      email: 'ghost@example.com',
      password: 'SomePassword123'
    });
    assert(unknownUserLogin.statusCode === 401 && unknownUserLogin.body.message === 'Invalid email address or password.', 'Login with unknown email returns 401 Unauthorized with generic message');

    // 9. Valid Login (200 OK)
    const validLogin = await request({ host: 'localhost', port: 3999, path: '/api/auth/login', method: 'POST' }, {
      email: 'PRIYA.sharma@TECHMART.in',
      password: 'SecurePassword123!'
    });
    assert(validLogin.statusCode === 200 && validLogin.body.success === true, 'Login with correct credentials returns 200 OK');
    assert(validLogin.body.user.name === 'Priya Sharma', 'Login response includes authenticated user name');

    // Check Set-Cookie header
    const setCookie = validLogin.headers['set-cookie'];
    assert(setCookie && setCookie.some(c => c.includes('techmart_session') || c.includes('techmart_token')), 'Login sets auth cookie');
    const sessionCookieStr = setCookie.find(c => c.includes('techmart_session') || c.includes('techmart_token')).split(';')[0];

    // 10. Session inspection (GET /api/auth/me)
    const meWithoutCookie = await request({ host: 'localhost', port: 3999, path: '/api/auth/me', method: 'GET' });
    assert(meWithoutCookie.statusCode === 401, 'GET /api/auth/me without session returns 401 Unauthorized');

    const meWithCookie = await request({
      host: 'localhost',
      port: 3999,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Cookie': sessionCookieStr }
    });
    assert(meWithCookie.statusCode === 200 && meWithCookie.body.user.email === 'priya.sharma@techmart.in', 'GET /api/auth/me with session returns 200 with user data');

    // 11. Logout (POST /api/auth/logout)
    const logoutRes = await request({
      host: 'localhost',
      port: 3999,
      path: '/api/auth/logout',
      method: 'POST',
      headers: { 'Cookie': sessionCookieStr }
    });
    assert(logoutRes.statusCode === 200 && logoutRes.body.success === true, 'POST /api/auth/logout returns 200 OK');
    assert(logoutRes.headers['set-cookie'].some(c => c.includes('1970') || c.includes('Max-Age=0')), 'Logout clears session cookie (Expires past / Max-Age=0)');

    const meAfterLogout = await request({
      host: 'localhost',
      port: 3999,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Cookie': sessionCookieStr }
    });
    assert(meAfterLogout.statusCode === 401, 'GET /api/auth/me returns 401 after session logout');

    console.log(`\n--- Test Results: ${passed} passed, ${failed} failed ---\n`);
    await cleanup();
    server.close(() => {
      process.exit(failed > 0 ? 1 : 0);
    });

  } catch (err) {
    console.error('Fatal test error:', err);
    await cleanup();
    server.close(() => {
      process.exit(1);
    });
  }
}

// Allow server 500ms to bind before testing
setTimeout(runTests, 500);
