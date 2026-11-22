/**
 * TechMart Test Suite — Authentication & JWT Tests
 */

const { request } = require('./helpers');

async function runAuthTests(assert) {
  console.log('\n--- 1. Testing Authentication & JWT Lifecycle ---');

  // 1.1 Empty body validation
  const emptyRes = await request({ path: '/api/auth/register', method: 'POST' }, {});
  assert(emptyRes.statusCode === 400 && emptyRes.body.success === false, 'POST /api/auth/register with empty body returns 400');

  // 1.2 Short password validation
  const shortPassRes = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Aarav Patel',
    email: 'aarav@example.com',
    password: 'short',
    confirmPassword: 'short'
  });
  assert(shortPassRes.statusCode === 400 && shortPassRes.body.errors.some(e => e.includes('8 characters')), 'POST /api/auth/register rejects password under 8 characters');

  // 1.3 Mismatched passwords validation
  const mismatchRes = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Aarav Patel',
    email: 'aarav@example.com',
    password: 'Password123!',
    confirmPassword: 'DifferentPassword123!'
  });
  assert(mismatchRes.statusCode === 400 && mismatchRes.body.errors.some(e => e.includes('do not match')), 'POST /api/auth/register rejects mismatched passwords');

  // 1.4 Valid Registration
  const regRes = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Aarav Patel',
    email: 'AARAV.patel@Example.COM',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!'
  });
  assert(regRes.statusCode === 201 && regRes.body.success === true, 'POST /api/auth/register returns 201 Created on valid input');
  assert(regRes.body.user && regRes.body.user.email === 'aarav.patel@example.com', 'Registration normalizes email to lowercase');
  assert(!regRes.body.user.password && !regRes.body.user.passwordHash, 'Response never exposes password or passwordHash');
  assert(regRes.body.user.role === 'customer', 'Public registration automatically assigns "customer" role');

  // Check HttpOnly Cookie issuance
  const regCookies = regRes.headers['set-cookie'];
  assert(regCookies && regCookies.some(c => c.includes('techmart_token') && c.includes('HttpOnly')), 'Registration sets HttpOnly JWT cookie');
  const userCookie = regCookies.find(c => c.includes('techmart_token')).split(';')[0];

  // 1.5 Verify /api/auth/me immediately after registration
  const meRes = await request({ path: '/api/auth/me', method: 'GET', headers: { Cookie: userCookie } });
  assert(meRes.statusCode === 200 && meRes.body.authenticated === true, 'GET /api/auth/me returns 200 with authenticated session');
  assert(meRes.body.user.email === 'aarav.patel@example.com', 'GET /api/auth/me returns verified user payload');

  // 1.6 Duplicate Registration
  const dupRes = await request({ path: '/api/auth/register', method: 'POST' }, {
    name: 'Aarav Duplicate',
    email: 'AARAV.PATEL@example.com',
    password: 'SecurePassword123!',
    confirmPassword: 'SecurePassword123!'
  });
  assert(dupRes.statusCode === 409 && dupRes.body.success === false, 'POST /api/auth/register returns 409 Conflict on existing email');

  // 1.7 Login: Wrong password
  const wrongPassRes = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'aarav.patel@example.com',
    password: 'WrongPassword999'
  });
  assert(wrongPassRes.statusCode === 401 && wrongPassRes.body.message.includes('Invalid email'), 'POST /api/auth/login returns 401 with generic message on wrong password');

  // 1.8 Login: Non-existent email
  const nonExistRes = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'unknown@example.com',
    password: 'SomePassword123!'
  });
  assert(nonExistRes.statusCode === 401 && nonExistRes.body.message.includes('Invalid email'), 'POST /api/auth/login returns 401 on non-existent account without enumerating user');

  // 1.9 Valid Login
  const loginRes = await request({ path: '/api/auth/login', method: 'POST' }, {
    email: 'AARAV.PATEL@EXAMPLE.COM',
    password: 'SecurePassword123!'
  });
  assert(loginRes.statusCode === 200 && loginRes.body.success === true, 'POST /api/auth/login returns 200 OK on correct credentials');
  assert(loginRes.body.token && typeof loginRes.body.token === 'string', 'Login returns valid signed JWT token string');
  assert(loginRes.body.user.name === 'Aarav Patel', 'Login returns authenticated user profile');

  const loginCookie = loginRes.headers['set-cookie'].find(c => c.includes('techmart_token')).split(';')[0];

  // 1.10 Logout
  const logoutRes = await request({ path: '/api/auth/logout', method: 'POST', headers: { Cookie: loginCookie } });
  assert(logoutRes.statusCode === 200 && logoutRes.body.success === true, 'POST /api/auth/logout returns 200 OK');

  // 1.11 /api/auth/me after logout
  const meAfterLogout = await request({ path: '/api/auth/me', method: 'GET', headers: { Cookie: loginCookie } });
  assert(meAfterLogout.statusCode === 401, 'GET /api/auth/me returns 401 Unauthorized after session logout (JWT invalidated)');

  // 1.12 Bearer token in Authorization header
  const authHeaderRes = await request({
    path: '/api/auth/me',
    method: 'GET',
    headers: { Authorization: `Bearer ${loginRes.body.token}` }
  });
  // Since this token was revoked in 1.10, verify it is rejected
  assert(authHeaderRes.statusCode === 401, 'Revoked token rejected even if passed via Authorization Bearer header');

  return { customerCookie: userCookie };
}

module.exports = runAuthTests;
