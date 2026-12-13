const http = require('http');
const assert = require('assert');
const { spawn } = require('child_process');
const path = require('path');

// Helper to wait for a port to respond
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: json || text
        });
      });
    }).on('error', reject);
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetchUrl(url);
      if (res.statusCode >= 200 && res.statusCode < 500) {
        return res;
      }
    } catch {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  throw new Error(`Server at ${url} failed to respond within ${timeoutMs}ms`);
}

async function verify() {
  console.log('=== STAGE 4A: VERIFYING BACKEND, VITE PROXY & INDEPENDENT FRONTEND ===\n');

  // 1. Start Express Backend on Port 3000 in background
  console.log('1. Starting Express backend on port 3000...');
  const backendProc = spawn('node', ['backend/server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, PORT: '3000' },
    stdio: 'pipe'
  });

  backendProc.stdout.on('data', d => {
    const s = d.toString();
    if (s.includes('Local:') || s.includes('error')) console.log('[Backend]', s.trim());
  });

  await waitForServer('http://localhost:3000/api/health');
  console.log('PASS: Express backend started independently on port 3000\n');

  // 2. Start Vite Dev Server on Port 5173
  console.log('2. Starting Vite dev server on port 5173 in client/...');
  const viteProc = spawn('npx', ['vite', '--port', '5173'], {
    cwd: path.resolve(__dirname, '../client'),
    env: { ...process.env, BACKEND_PORT: '3000' },
    shell: true,
    stdio: 'pipe'
  });

  viteProc.stdout.on('data', d => {
    const s = d.toString();
    if (s.includes('Local:') || s.includes('error')) console.log('[Vite]', s.trim());
  });

  await waitForServer('http://localhost:5173/');
  console.log('PASS: Vite dev server started successfully on port 5173\n');

  try {
    // 3. Test React Dev Server root HTML
    console.log('3. Testing React app entry HTML on port 5173...');
    const reactRoot = await fetchUrl('http://localhost:5173/');
    assert.strictEqual(reactRoot.statusCode, 200);
    assert(reactRoot.body.includes('<div id="root"></div>'), 'Contains root mount point');
    assert(reactRoot.body.includes('/src/main.jsx'), 'Contains Vite main.jsx entry');
    console.log('PASS: React app entry HTML served correctly with #root mount\n');

    // 4. Test Vite Proxy to Backend: /api/products
    console.log('4. Testing Vite reverse proxy for /api/products...');
    const proxyProducts = await fetchUrl('http://localhost:5173/api/products');
    assert.strictEqual(proxyProducts.statusCode, 200, 'Proxy status code must be 200');
    assert(Array.isArray(proxyProducts.body), 'Must return JSON array');
    assert.strictEqual(proxyProducts.body.length, 33, 'Must return 33 main products from Express backend');
    console.log(`PASS: Vite proxy routed /api/products -> Express backend (${proxyProducts.body.length} products returned)\n`);

    // 5. Test Vite Proxy to Backend: /api/categories
    console.log('5. Testing Vite reverse proxy for /api/categories...');
    const proxyCategories = await fetchUrl('http://localhost:5173/api/categories');
    assert.strictEqual(proxyCategories.statusCode, 200);
    assert(Array.isArray(proxyCategories.body), 'Must return categories array');
    assert.strictEqual(proxyCategories.body.length, 6, 'Must return 6 categories');
    console.log(`PASS: Vite proxy routed /api/categories -> Express backend (${proxyCategories.body.length} categories returned)\n`);

    // 6. Test Vite Proxy to Backend: /uploads
    console.log('6. Testing Vite reverse proxy for /uploads...');
    const proxyUploads = await fetchUrl('http://localhost:5173/uploads/non-existent.png');
    // Express static returns 404 for missing file in /uploads
    assert.strictEqual(proxyUploads.statusCode, 404, 'Proxy successfully reached Express uploads middleware');
    console.log('PASS: Vite proxy routed /uploads -> Express uploads middleware\n');

    // 7. Test Client-Side Route Fallback on Port 5173
    console.log('7. Testing client-side SPA route fallbacks on port 5173...');
    const routesToTest = ['/electronics', '/clothing', '/home-kitchen', '/personal-beauty', '/login', '/register'];
    for (const route of routesToTest) {
      const res = await fetchUrl(`http://localhost:5173${route}`);
      assert.strictEqual(res.statusCode, 200, `Route ${route} must serve SPA index.html`);
      assert(res.body.includes('<div id="root"></div>'), `Route ${route} serves HTML with #root`);
    }
    console.log('PASS: All React routes fall back to SPA index.html for client-side routing\n');

    // 8. Test that legacy Vanilla frontend still works on port 3000 independently
    console.log('8. Testing that existing vanilla frontend on port 3000 remains 100% operational...');
    const legacyHome = await fetchUrl('http://localhost:3000/');
    assert.strictEqual(legacyHome.statusCode, 200);
    assert(legacyHome.body.includes('TechMart'), 'Legacy homepage serves HTML');

    const legacyClothing = await fetchUrl('http://localhost:3000/clothing');
    assert.strictEqual(legacyClothing.statusCode, 200);
    assert(legacyClothing.body.includes('clothing.js'), 'Legacy clothing page serves clothing.html');
    console.log('PASS: Existing vanilla HTML/JS storefront continues running independently on Express backend\n');

    console.log('======================================================');
    console.log('  ALL STAGE 4A VERIFICATIONS PASSED (100%)');
    console.log('======================================================\n');
  } finally {
    // Teardown processes
    backendProc.kill('SIGINT');
    viteProc.kill('SIGINT');
  }
}

verify().catch(err => {
  console.error('[Verification Failed]', err);
  process.exit(1);
});
