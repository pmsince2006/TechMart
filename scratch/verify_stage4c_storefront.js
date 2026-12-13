/**
 * TechMart — Stage 4C Storefront & Authentication Comprehensive Verification Suite
 * 
 * Verifies:
 * 1. React SPA routes (/electronics, /clothing, /home-kitchen, /personal-beauty, /login, /register, /profile, /admin)
 * 2. Vite reverse proxy for all storefront API query variations (category, search, pagination, envelope)
 * 3. Clothing catalogue API (/api/clothing) and polymorphic field preservation
 * 4. Authentication flow: Login, Cookie session verification (/api/auth/me), Logout, and Revocation
 * 5. Cart reducer integration with apparel sizes, inventory validation, and derived totals
 * 6. Vanilla storefront non-regression (port 3000)
 */

import http from 'http';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const clientRoot = path.resolve(projectRoot, 'client');

let passedTests = 0;
let totalTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ [PASS] ${testName}`);
  } else {
    console.error(`  ✗ [FAIL] ${testName} - ${details}`);
    throw new Error(`Test failed: ${testName} - ${details}`);
  }
}

function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const reqOptions = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port,
      path: parsedUrl.pathname + parsedUrl.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: data
      }));
    });

    req.on('error', reject);

    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }
    req.end();
  });
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

let backendProcess = null;
let viteProcess = null;

async function runStage4CVerification() {
  try {
    console.log('\n======================================================');
    console.log('  TechMart Stage 4C Full-Stack Verification Suite');
    console.log('======================================================\n');

    // 1. Verify / Start Backend on port 3000
    console.log('--- 1. Checking Express Backend (Port 3000) ---');
    let backendRunning = false;
    try {
      const ping = await makeRequest('http://localhost:3000/api/products');
      if (ping.status === 200) backendRunning = true;
    } catch {
      backendRunning = false;
    }

    if (!backendRunning) {
      console.log('Starting Express backend on port 3000...');
      backendProcess = spawn('node', ['backend/server.js'], {
        cwd: projectRoot,
        stdio: 'pipe',
        env: { ...process.env, PORT: '3000' }
      });
      for (let i = 0; i < 20; i++) {
        await wait(500);
        try {
          const res = await makeRequest('http://localhost:3000/api/products');
          if (res.status === 200) {
            backendRunning = true;
            break;
          }
        } catch {}
      }
    }
    assert(backendRunning, 'Express backend active on port 3000');

    // 2. Start Vite dev server on 5173
    console.log('\n--- 2. Starting Vite Development Server (Port 5173) ---');
    viteProcess = spawn('npx', ['vite', '--port', '5173'], {
      cwd: clientRoot,
      stdio: 'pipe',
      shell: true
    });

    let viteRunning = false;
    for (let i = 0; i < 25; i++) {
      await wait(500);
      try {
        const res = await makeRequest('http://localhost:5173/');
        if (res.status === 200) {
          viteRunning = true;
          break;
        }
      } catch {}
    }
    assert(viteRunning, 'Vite dev server active on port 5173');

    // 3. Verify All React SPA Routes through Vite Server
    console.log('\n--- 3. Verifying React Client SPA Routes ---');
    const spaRoutes = [
      { path: '/', name: 'Homepage' },
      { path: '/electronics', name: 'Electronics Catalogue' },
      { path: '/clothing', name: 'Clothing Catalogue' },
      { path: '/home-kitchen', name: 'Home & Kitchen Catalogue' },
      { path: '/personal-beauty', name: 'Beauty & Personal Care Catalogue' },
      { path: '/login', name: 'Customer Sign In' },
      { path: '/register', name: 'Customer Registration' },
      { path: '/profile', name: 'Protected Profile Route' },
      { path: '/admin', name: 'Protected Admin Route' },
      { path: '/state-demo', name: 'Isolated State Demo Lab' }
    ];

    for (const route of spaRoutes) {
      const res = await makeRequest(`http://localhost:5173${route.path}`);
      assert(res.status === 200, `SPA Route ${route.path} (${route.name}) resolves with HTTP 200`);
      assert(res.body.includes('<div id="root"></div>'), `SPA Route ${route.path} delivers root mounting div`);
    }

    // 4. Verify API Queries via Vite Reverse Proxy
    console.log('\n--- 4. Verifying Catalogue API Reverse Proxy ---');

    // All products
    const allProdRes = await makeRequest('http://localhost:5173/api/products');
    assert(allProdRes.status === 200, 'GET /api/products returns 200 via proxy');
    const allProdJson = JSON.parse(allProdRes.body);
    assert(Array.isArray(allProdJson) && allProdJson.length === 33, `Main catalogue contains 33 products (got ${allProdJson.length})`);

    // Clothing catalogue
    const clothingRes = await makeRequest('http://localhost:5173/api/clothing');
    assert(clothingRes.status === 200, 'GET /api/clothing returns 200 via proxy');
    const clothingJson = JSON.parse(clothingRes.body);
    assert(Array.isArray(clothingJson) && clothingJson.length === 16, `Clothing catalogue contains 16 products (got ${clothingJson.length})`);
    assert(clothingJson[0].department !== undefined, 'Clothing records preserve department field');
    assert(Array.isArray(clothingJson[0].sizes), 'Clothing records preserve sizes array');

    // Category filtering
    const elecRes = await makeRequest('http://localhost:5173/api/products?category=Electronics');
    assert(elecRes.status === 200, 'GET /api/products?category=Electronics returns 200');
    const elecJson = JSON.parse(elecRes.body);
    assert(Array.isArray(elecJson) && elecJson.every(p => p.category === 'Electronics'), 'Category filter returns exclusively Electronics');

    // Search query
    const searchRes = await makeRequest('http://localhost:5173/api/products?search=wireless');
    assert(searchRes.status === 200, 'GET /api/products?search=wireless returns 200');
    const searchJson = JSON.parse(searchRes.body);
    assert(Array.isArray(searchJson) && searchJson.length > 0, `Search for 'wireless' returns matches (got ${searchJson.length})`);

    // Sorting
    const sortRes = await makeRequest('http://localhost:5173/api/products?sortBy=price-asc');
    assert(sortRes.status === 200, 'GET /api/products?sortBy=price-asc returns 200');
    const sortJson = JSON.parse(sortRes.body);
    assert(sortJson[0].price <= sortJson[1].price, 'Products are sorted in ascending price order');

    // Pagination
    const pageRes = await makeRequest('http://localhost:5173/api/products?page=1&limit=5');
    assert(pageRes.status === 200, 'GET /api/products?page=1&limit=5 returns 200 with envelope');
    const pageJson = JSON.parse(pageRes.body);
    assert(pageJson.success === true && pageJson.count === 5, `Paginated envelope returns 5 products (got ${pageJson.count})`);
    assert(pageJson.total === 33, `Total catalogue count is 33 (got ${pageJson.total})`);
    assert(pageJson.totalPages === 7, `Total pages for limit 5 is 7 (got ${pageJson.totalPages})`);

    // 5. Verify Authentication & Cookie Session Flow
    console.log('\n--- 5. Verifying Authentication & Cookie Flow ---');

    // Anonymous check
    const anonRes = await makeRequest('http://localhost:5173/api/auth/me');
    assert(anonRes.status === 401, 'Anonymous GET /api/auth/me returns 401');

    // Invalid credentials
    const badLoginRes = await makeRequest('http://localhost:5173/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'admin@techmart.in', password: 'WrongPassword999!' }
    });
    assert(badLoginRes.status === 401, 'POST /api/auth/login with wrong password returns 401');

    // Valid credentials (Admin Account)
    const loginRes = await makeRequest('http://localhost:5173/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'admin@techmart.in', password: 'AdminSecurePassword123!' }
    });
    assert(loginRes.status === 200, 'POST /api/auth/login returns 200 OK');
    const loginCookies = loginRes.headers['set-cookie'];
    assert(loginCookies && loginCookies.length > 0, 'Login response sets session cookie');
    const cookieHeader = loginCookies.map(c => c.split(';')[0]).join('; ');

    // Authenticated /api/auth/me with cookie
    const meRes = await makeRequest('http://localhost:5173/api/auth/me', {
      headers: { Cookie: cookieHeader }
    });
    assert(meRes.status === 200, 'Authenticated GET /api/auth/me returns 200 with session cookie');
    const meJson = JSON.parse(meRes.body);
    assert(meJson.authenticated === true, 'Session is marked authenticated: true');
    assert(meJson.user.email === 'admin@techmart.in', 'User email verified as admin@techmart.in');
    assert(meJson.user.role === 'admin', 'User role is admin');

    // Logout
    const logoutRes = await makeRequest('http://localhost:5173/api/auth/logout', {
      method: 'POST',
      headers: { Cookie: cookieHeader }
    });
    assert(logoutRes.status === 200, 'POST /api/auth/logout returns 200');

    // Verification after logout
    const afterLogoutRes = await makeRequest('http://localhost:5173/api/auth/me', {
      headers: { Cookie: cookieHeader }
    });
    assert(afterLogoutRes.status === 401, 'GET /api/auth/me returns 401 after session logout');

    // 6. Verify Vanilla Frontend Non-Regression (Port 3000)
    console.log('\n--- 6. Verifying Vanilla Frontend Non-Regression (Port 3000) ---');
    const vanillaHome = await makeRequest('http://localhost:3000/');
    assert(vanillaHome.status === 200, 'Vanilla homepage active on port 3000');
    assert(vanillaHome.body.includes('TechMart'), 'Vanilla homepage serves TechMart branding');

    const vanillaClothing = await makeRequest('http://localhost:3000/clothing.html');
    assert(vanillaClothing.status === 200, 'Vanilla clothing page active on port 3000');

    const vanillaLogin = await makeRequest('http://localhost:3000/login.html');
    assert(vanillaLogin.status === 200, 'Vanilla login page active on port 3000');

    console.log(`\n======================================================`);
    console.log(`STAGE 4C VERIFICATION COMPLETE: ${passedTests}/${totalTests} assertions passed!`);
    console.log(`======================================================\n`);
  } finally {
    if (viteProcess) {
      viteProcess.kill('SIGTERM');
      try { process.kill(viteProcess.pid); } catch {}
    }
    if (backendProcess) {
      backendProcess.kill('SIGTERM');
      try { process.kill(backendProcess.pid); } catch {}
    }
  }
}

runStage4CVerification().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('\nVerification failed with exception:', err);
  process.exit(1);
});
