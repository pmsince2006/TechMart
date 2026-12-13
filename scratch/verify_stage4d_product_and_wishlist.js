/**
 * TechMart — Stage 4D.1 Verification Suite: Product Details & Wishlist
 * Verifies backend API endpoints, React SPA routes, and full-stack session handling
 */

import http from 'http';
import { spawn } from 'child_process';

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
  console.log('  TechMart Stage 4D.1 Product Details & Wishlist Suite');
  console.log('======================================================\n');

  // 1. Verify Express Backend
  console.log('--- 1. Checking Express Backend Connectivity (Port 3000) ---');
  try {
    const health = await httpFetch(`${EXPRESS_URL}/api/health`);
    assert(health.status === 200, 'Express backend active on port 3000');
  } catch (err) {
    console.error('Express is not running. Please start it on port 3000:', err.message);
    process.exit(1);
  }

  // 2. Product Details API Verification
  console.log('\n--- 2. Product Details API Verification (GET /api/products/:id) ---');
  const mainProdRes = await httpFetch(`${EXPRESS_URL}/api/products/prod-1`);
  assert(mainProdRes.status === 200, 'GET /api/products/prod-1 returns 200 OK');
  assert(mainProdRes.json && mainProdRes.json.success === true, 'Response envelopes success: true');
  assert(mainProdRes.json.product && mainProdRes.json.product.id === 'prod-1', 'Product customId is mapped to id');
  assert(typeof mainProdRes.json.product.price === 'number', 'Product price is a numeric field');
  assert(typeof mainProdRes.json.product.name === 'string', 'Product name is present');
  assert(mainProdRes.json.product.inStock !== undefined, 'Product inStock flag is present');

  const clothProdRes = await httpFetch(`${EXPRESS_URL}/api/products/cloth-1`);
  assert(clothProdRes.status === 200, 'GET /api/products/cloth-1 returns 200 OK');
  assert(clothProdRes.json && clothProdRes.json.product, 'Clothing product returned successfully');
  assert(clothProdRes.json.product.department !== undefined, 'Clothing product preserves department');
  assert(Array.isArray(clothProdRes.json.product.sizes), 'Clothing product preserves sizes array');

  const notFoundProdRes = await httpFetch(`${EXPRESS_URL}/api/products/non-existent-product-9999`);
  assert(notFoundProdRes.status === 404, 'GET /api/products/:id for invalid ID returns 404');
  assert(notFoundProdRes.json && notFoundProdRes.json.success === false, 'Error response has success: false');

  // 3. Wishlist Backend API & Security Verification
  console.log('\n--- 3. Wishlist Backend API & Security Verification ---');
  const unauthWishlist = await httpFetch(`${EXPRESS_URL}/api/wishlist`);
  assert(unauthWishlist.status === 401, 'Unauthenticated GET /api/wishlist returns 401 Unauthorized');

  const unauthPost = await httpFetch(`${EXPRESS_URL}/api/wishlist`, {
    method: 'POST',
    body: { productId: 'prod-1' }
  });
  assert(unauthPost.status === 401, 'Unauthenticated POST /api/wishlist returns 401 Unauthorized');

  // Authenticate as test user
  const loginRes = await httpFetch(`${EXPRESS_URL}/api/auth/login`, {
    method: 'POST',
    body: {
      email: 'admin@techmart.in',
      password: 'AdminSecurePassword123!'
    }
  });
  assert(loginRes.status === 200, 'Authenticated test user login succeeds');

  const setCookie = loginRes.headers['set-cookie'];
  assert(setCookie && setCookie.length > 0, 'Login response sets HttpOnly session cookie');
  const authCookie = setCookie.map((c) => c.split(';')[0]).join('; ');

  // Fetch initial wishlist
  const getWishlistRes = await httpFetch(`${EXPRESS_URL}/api/wishlist`, {
    headers: { Cookie: authCookie }
  });
  assert(getWishlistRes.status === 200, 'Authenticated GET /api/wishlist returns 200 OK');
  assert(Array.isArray(getWishlistRes.json.wishlist), 'Wishlist is returned as an array');

  // Add prod-1 to wishlist
  const addRes = await httpFetch(`${EXPRESS_URL}/api/wishlist`, {
    method: 'POST',
    headers: { Cookie: authCookie },
    body: { productId: 'prod-1' }
  });
  assert(addRes.status === 200, 'POST /api/wishlist adds product and returns 200 OK');
  assert(addRes.json.wishlist.some((p) => p.id === 'prod-1'), 'Wishlist array contains prod-1');
  assert(addRes.json.product && addRes.json.product.id === 'prod-1', 'Response includes sanitized product object');

  // Duplicate prevention
  const addDupRes = await httpFetch(`${EXPRESS_URL}/api/wishlist`, {
    method: 'POST',
    headers: { Cookie: authCookie },
    body: { productId: 'prod-1' }
  });
  assert(addDupRes.status === 200, 'POST duplicate product returns 200 OK');
  const count = addDupRes.json.wishlist.filter((p) => p.id === 'prod-1').length;
  assert(count === 1, 'Duplicate entry is strictly prevented in wishlist array');

  // Add cloth-1 to wishlist via param route
  const addClothRes = await httpFetch(`${EXPRESS_URL}/api/wishlist/cloth-1`, {
    method: 'POST',
    headers: { Cookie: authCookie }
  });
  assert(addClothRes.status === 200, 'POST /api/wishlist/:productId adds clothing item cloth-1');
  assert(addClothRes.json.wishlist.some((p) => p.id === 'cloth-1'), 'Wishlist includes cloth-1');

  // Nonexistent product rejection
  const notFoundWishlist = await httpFetch(`${EXPRESS_URL}/api/wishlist`, {
    method: 'POST',
    headers: { Cookie: authCookie },
    body: { productId: 'fake-prod-does-not-exist' }
  });
  assert(notFoundWishlist.status === 404, 'POST nonexistent product returns 404 Not Found');

  // Remove prod-1 from wishlist
  const removeRes = await httpFetch(`${EXPRESS_URL}/api/wishlist/prod-1`, {
    method: 'DELETE',
    headers: { Cookie: authCookie }
  });
  assert(removeRes.status === 200, 'DELETE /api/wishlist/:productId returns 200 OK');
  assert(!removeRes.json.wishlist.some((p) => p.id === 'prod-1'), 'prod-1 removed from wishlist');

  // Clean up cloth-1
  await httpFetch(`${EXPRESS_URL}/api/wishlist/cloth-1`, {
    method: 'DELETE',
    headers: { Cookie: authCookie }
  });

  // 4. React SPA Routes Verification
  console.log('\n--- 4. Checking React Vite Development Server & SPA Routes ---');
  let viteProcess = null;
  let viteAlreadyRunning = false;

  try {
    const testVite = await httpFetch(`${VITE_URL}/`);
    if (testVite.status === 200) {
      viteAlreadyRunning = true;
      console.log('  ✓ [INFO] Vite is already running on port 5173');
    }
  } catch {
    console.log('Starting Vite server on port 5173...');
    viteProcess = spawn('npx', ['vite', '--port', '5173'], {
      cwd: 'client',
      shell: true,
      stdio: 'ignore'
    });
    await new Promise((r) => setTimeout(r, 2000));
  }

  const prodDetailsRoute = await httpFetch(`${VITE_URL}/products/prod-1`);
  assert(prodDetailsRoute.status === 200, 'SPA Route /products/:id resolves with HTTP 200');
  assert(prodDetailsRoute.data.includes('<div id="root">'), 'SPA Route /products/:id delivers root mounting div');

  const clothDetailsRoute = await httpFetch(`${VITE_URL}/products/cloth-1`);
  assert(clothDetailsRoute.status === 200, 'SPA Route /products/cloth-1 resolves with HTTP 200');

  const wishlistRoute = await httpFetch(`${VITE_URL}/wishlist`);
  assert(wishlistRoute.status === 200, 'SPA Route /wishlist resolves with HTTP 200');
  assert(wishlistRoute.data.includes('<div id="root">'), 'SPA Route /wishlist delivers root mounting div');

  // 5. Vanilla Storefront Integrity
  console.log('\n--- 5. Checking Vanilla Storefront Integrity (Port 3000) ---');
  const vanillaHome = await httpFetch(`${EXPRESS_URL}/`);
  assert(vanillaHome.status === 200, 'Vanilla homepage active on port 3000');
  assert(vanillaHome.data.includes('TECHMART'), 'Vanilla homepage serves TechMart branding');

  const vanillaClothing = await httpFetch(`${EXPRESS_URL}/clothing`);
  assert(vanillaClothing.status === 200, 'Vanilla clothing page active on port 3000');

  if (viteProcess) {
    viteProcess.kill();
  }

  console.log('\n======================================================');
  console.log(`STAGE 4D.1 VERIFICATION COMPLETE: ${totalPassed}/${totalPassed + totalFailed} assertions passed!`);
  console.log('======================================================\n');

  if (totalFailed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
