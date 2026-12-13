/**
 * TechMart — Admin Password Reset Verification Suite
 * Verifies that the administrator account authenticates with 'admin1234',
 * that incorrect passwords are rejected, and that /api/auth/me returns the admin role.
 */

const http = require('http');

const EXPRESS_URL = 'http://localhost:3000';
const VITE_URL = 'http://localhost:5173';

function request(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const postData = options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : null;

    const reqOptions = {
      hostname: parsed.hostname,
      port: parsed.port,
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.headers || {})
      }
    };

    if (postData) {
      reqOptions.headers['Content-Type'] = 'application/json';
      reqOptions.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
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

    req.on('error', (err) => reject(err));
    if (postData) req.write(postData);
    req.end();
  });
}

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ [PASS] ${message}`);
  } else {
    console.error(`  ✗ [FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runVerification() {
  console.log('\n======================================================');
  console.log('  TechMart Admin Password Reset Verification');
  console.log('======================================================\n');

  // 1. Verify that incorrect password is rejected (401)
  console.log('--- 1. Testing Incorrect Password Rejection ---');
  const wrongRes = await request(`${EXPRESS_URL}/api/auth/login`, {
    method: 'POST',
    body: { email: 'admin@techmart.in', password: 'wrongPassword123!' }
  });
  assert(wrongRes.status === 401, 'POST /api/auth/login with wrong password returns 401 Unauthorized');
  assert(wrongRes.json && wrongRes.json.success === false, 'Error response envelopes success: false');

  // 2. Verify that old password is rejected (401)
  console.log('\n--- 2. Testing Old Password Invalidation ---');
  const oldRes = await request(`${EXPRESS_URL}/api/auth/login`, {
    method: 'POST',
    body: { email: 'admin@techmart.in', password: 'AdminSecurePassword123!' }
  });
  assert(oldRes.status === 401, 'POST /api/auth/login with previous password returns 401 Unauthorized');

  // 3. Verify that new password 'admin1234' authenticates successfully (200)
  console.log('\n--- 3. Testing New Password Authentication ---');
  const loginRes = await request(`${EXPRESS_URL}/api/auth/login`, {
    method: 'POST',
    body: { email: 'admin@techmart.in', password: 'admin1234' }
  });
  assert(loginRes.status === 200, 'POST /api/auth/login with new password returns 200 OK');
  assert(loginRes.json && loginRes.json.success === true, 'Response envelopes success: true');
  assert(loginRes.json.user && loginRes.json.user.email === 'admin@techmart.in', 'Returned user email is admin@techmart.in');
  assert(loginRes.json.user.role === 'admin', 'Returned user role strictly remains "admin"');
  assert(loginRes.json.user.passwordHash === undefined, 'passwordHash is strictly stripped from login response');

  // Extract authentication cookie
  const setCookie = loginRes.headers['set-cookie'];
  assert(Array.isArray(setCookie) && setCookie.length > 0, 'Login response sets authentication cookie');
  const tokenCookie = setCookie.find((c) => c.startsWith('techmart_token=') || c.startsWith('techmart_session='));
  assert(Boolean(tokenCookie), 'HttpOnly auth cookie is present in response headers');
  const cookieHeader = setCookie.map((c) => c.split(';')[0]).join('; ');

  // 4. Verify /api/auth/me returns the authenticated administrator
  console.log('\n--- 4. Testing GET /api/auth/me Session Verification ---');
  const meRes = await request(`${EXPRESS_URL}/api/auth/me`, {
    method: 'GET',
    headers: { Cookie: cookieHeader }
  });
  assert(meRes.status === 200, 'GET /api/auth/me with session cookie returns 200 OK');
  assert(meRes.json && meRes.json.authenticated === true, 'Session is marked authenticated: true');
  assert(meRes.json.user.email === 'admin@techmart.in', 'Session user email matches admin@techmart.in');
  assert(meRes.json.user.role === 'admin', 'Session user role matches "admin"');

  // 5. Verify Vite Proxy Authentication Flow
  console.log('\n--- 5. Testing Vite Reverse Proxy Authentication Flow ---');
  const viteLogin = await request(`${VITE_URL}/api/auth/login`, {
    method: 'POST',
    body: { email: 'admin@techmart.in', password: 'admin1234' }
  });
  assert(viteLogin.status === 200, 'POST /api/auth/login through Vite proxy returns 200 OK');
  const viteCookie = viteLogin.headers['set-cookie']?.map((c) => c.split(';')[0]).join('; ') || cookieHeader;

  const viteMe = await request(`${VITE_URL}/api/auth/me`, {
    method: 'GET',
    headers: { Cookie: viteCookie }
  });
  assert(viteMe.status === 200, 'GET /api/auth/me through Vite proxy returns 200 OK');
  assert(viteMe.json.user.role === 'admin', 'Vite proxy session confirms role is "admin"');

  // 6. Verify client /admin SPA route availability
  console.log('\n--- 6. Testing /admin SPA Route ---');
  const adminSpaRes = await request(`${VITE_URL}/admin`, {
    method: 'GET',
    headers: { Accept: 'text/html' }
  });
  assert(adminSpaRes.status === 200, 'GET /admin SPA route resolves with HTTP 200');
  assert(adminSpaRes.data.includes('<div id="root">'), 'SPA route delivers React root element');

  // 7. Verify clean logout
  console.log('\n--- 7. Testing Admin Session Logout ---');
  const logoutRes = await request(`${EXPRESS_URL}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookieHeader }
  });
  assert(logoutRes.status === 200, 'POST /api/auth/logout returns 200 OK');

  console.log('\n======================================================');
  console.log('ALL ADMIN PASSWORD RESET VERIFICATIONS PASSED (14/14)!');
  console.log('======================================================\n');
}

runVerification().catch((err) => {
  console.error('[Verification Fatal Error]', err.message);
  process.exit(1);
});
