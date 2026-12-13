/**
 * TechMart — Stage 4B State Management Verification Suite
 * 
 * Verifies:
 * 1. cartReducer action flow and state transitions:
 *    - ADD_TO_CART (new item, quantity increment)
 *    - Out-of-stock product rejection (business rule)
 *    - Invalid product payload handling
 *    - UPDATE_QUANTITY (valid number, 0/negative triggers removal, NaN rejected)
 *    - REMOVE_FROM_CART (target removal)
 *    - CLEAR_CART (clean reset)
 * 2. Pure derivation of totalItems and totalPrice (no state duplication)
 * 3. Custom hook error boundary assertions (useAuth, useCart)
 * 4. Vite development server (port 5173) and reverse proxy routing
 * 5. React Router route resolution (/state-demo, /, /electronics, etc.)
 * 6. Backend session verification via /api/auth/me proxy
 * 7. Vanilla frontend non-interference verification (port 3000)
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

// Transpile CartContext and hooks using esbuild in client/
const esbuild = (await import('../client/node_modules/esbuild/lib/main.js')).default;

const tempTestDir = path.resolve(clientRoot, '.test_tmp');
if (!fs.existsSync(tempTestDir)) fs.mkdirSync(tempTestDir, { recursive: true });

esbuild.buildSync({
  entryPoints: [
    path.resolve(clientRoot, 'src/context/CartContext.jsx'),
    path.resolve(clientRoot, 'src/context/AuthContext.jsx'),
    path.resolve(clientRoot, 'src/hooks/useAuth.js'),
    path.resolve(clientRoot, 'src/hooks/useCart.js')
  ],
  outdir: tempTestDir,
  bundle: true,
  packages: 'external',
  format: 'esm',
  loader: { '.jsx': 'jsx', '.js': 'jsx' }
});

const { cartReducer, CART_ACTIONS } = await import(`file://${path.resolve(tempTestDir, 'context/CartContext.js').replace(/\\/g, '/')}`);
const { useAuth } = await import(`file://${path.resolve(tempTestDir, 'hooks/useAuth.js').replace(/\\/g, '/')}`);
const { useCart } = await import(`file://${path.resolve(tempTestDir, 'hooks/useCart.js').replace(/\\/g, '/')}`);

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

// -------------------------------------------------------------
// PART 1: Unit Verification of cartReducer & Derived Values
// -------------------------------------------------------------
console.log('\n--- PART 1: Testing cartReducer and State Transitions ---');

// Test 1: Initial state & unknown action
let state = { items: [] };
let nextState = cartReducer(state, { type: 'UNKNOWN_ACTION' });
assert(nextState === state, 'Reducer returns identical state on unknown action');

// Test 2: ADD_TO_CART with valid product
const sampleProduct1 = {
  id: 'prod_elec_001',
  name: 'Ultra-Thin Mechanical Keyboard',
  price: 4999,
  category: 'Electronics',
  inStock: true,
  image: '/uploads/keyboard.jpg'
};

nextState = cartReducer(state, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { product: sampleProduct1, quantity: 1 }
});
assert(nextState.items.length === 1, 'ADD_TO_CART adds 1 item');
assert(nextState.items[0].id === 'prod_elec_001', 'Cart item ID matches product ID');
assert(nextState.items[0].quantity === 1, 'Cart item quantity is 1');
assert(nextState.items[0].price === 4999, 'Cart item price preserved as number');
assert(nextState !== state, 'Reducer maintains immutability (returns new state reference)');

// Test 3: ADD_TO_CART increment existing item
const stateAfterAdd2 = cartReducer(nextState, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { product: sampleProduct1, quantity: 2 }
});
assert(stateAfterAdd2.items.length === 1, 'Adding same item does not duplicate line item');
assert(stateAfterAdd2.items[0].quantity === 3, 'Adding same item increments quantity (1 + 2 = 3)');

// Test 4: Business Rule — Prevent adding out-of-stock product
const outOfStockProduct = {
  id: 'prod_out_of_stock_001',
  name: 'Vintage Turntable',
  price: 24999,
  category: 'Electronics',
  inStock: false,
  image: '/uploads/turntable.jpg'
};

const stateAfterOOS = cartReducer(stateAfterAdd2, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { product: outOfStockProduct, quantity: 1 }
});
assert(stateAfterOOS.items.length === 1, 'Out-of-stock product is rejected (state items unchanged)');
assert(!stateAfterOOS.items.some(i => i.id === 'prod_out_of_stock_001'), 'OOS item not present in cart');

// Test 5: Rejection of invalid payloads (missing product or missing id)
const stateAfterInvalid = cartReducer(stateAfterAdd2, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { name: 'No ID Product', price: 100 }
});
assert(stateAfterInvalid === stateAfterAdd2, 'Payload missing ID is rejected without error');

// Test 6: ADD_TO_CART with apparel size variant
const sampleClothingProduct = {
  id: 'cloth_001',
  name: 'Minimalist Oxford Shirt',
  price: 2499,
  category: 'Clothing',
  inStock: true,
  image: '/uploads/shirt.jpg'
};

const stateWithShirtM = cartReducer(stateAfterAdd2, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { product: sampleClothingProduct, quantity: 1, size: 'M' }
});
const stateWithShirtL = cartReducer(stateWithShirtM, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { product: sampleClothingProduct, quantity: 1, size: 'L' }
});
assert(stateWithShirtL.items.length === 3, 'Size variants (M and L) are stored as distinct line items');
assert(stateWithShirtL.items.find(i => i.id === 'cloth_001' && i.size === 'M').quantity === 1, 'Shirt M quantity is 1');
assert(stateWithShirtL.items.find(i => i.id === 'cloth_001' && i.size === 'L').quantity === 1, 'Shirt L quantity is 1');

// Test 7: Derived Values Calculation (Verify derived state logic)
const derivedTotalItems = stateWithShirtL.items.reduce((acc, i) => acc + i.quantity, 0);
const derivedTotalPrice = stateWithShirtL.items.reduce((acc, i) => acc + (i.price * i.quantity), 0);
assert(derivedTotalItems === 5, `Derived totalItems correctly equals 5 (got ${derivedTotalItems})`);
assert(derivedTotalPrice === 19995, `Derived totalPrice correctly equals ₹19,995 (got ${derivedTotalPrice})`);

// Test 8: UPDATE_QUANTITY valid update
const stateUpdatedQty = cartReducer(stateWithShirtL, {
  type: CART_ACTIONS.UPDATE_QUANTITY,
  payload: { id: 'prod_elec_001', quantity: 5 }
});
assert(stateUpdatedQty.items.find(i => i.id === 'prod_elec_001').quantity === 5, 'UPDATE_QUANTITY updates quantity to 5');

// Test 9: UPDATE_QUANTITY with 0 triggers removal
const stateZeroQty = cartReducer(stateUpdatedQty, {
  type: CART_ACTIONS.UPDATE_QUANTITY,
  payload: { id: 'cloth_001', size: 'M', quantity: 0 }
});
assert(stateZeroQty.items.length === 2, 'Quantity 0 triggers item removal');
assert(!stateZeroQty.items.some(i => i.id === 'cloth_001' && i.size === 'M'), 'Shirt M removed');

// Test 10: UPDATE_QUANTITY with negative number triggers removal
const stateNegQty = cartReducer(stateZeroQty, {
  type: CART_ACTIONS.UPDATE_QUANTITY,
  payload: { id: 'cloth_001', size: 'L', quantity: -2 }
});
assert(stateNegQty.items.length === 1, 'Negative quantity triggers item removal');
assert(!stateNegQty.items.some(i => i.id === 'cloth_001'), 'All shirt variants removed');

// Test 11: UPDATE_QUANTITY with non-numeric value is rejected safely
const stateNanQty = cartReducer(stateNegQty, {
  type: CART_ACTIONS.UPDATE_QUANTITY,
  payload: { id: 'prod_elec_001', quantity: 'invalid-string' }
});
assert(stateNanQty === stateNegQty, 'Non-numeric quantity update is safely rejected without crash');

// Test 12: REMOVE_FROM_CART
const stateRemoved = cartReducer(stateNegQty, {
  type: CART_ACTIONS.REMOVE_FROM_CART,
  payload: { id: 'prod_elec_001' }
});
assert(stateRemoved.items.length === 0, 'REMOVE_FROM_CART removes target product');

// Test 13: CLEAR_CART
const stateWithItems = cartReducer({ items: [] }, {
  type: CART_ACTIONS.ADD_TO_CART,
  payload: { product: sampleProduct1, quantity: 4 }
});
assert(stateWithItems.items.length === 1, 'Cart has 1 item before clear');
const stateCleared = cartReducer(stateWithItems, { type: CART_ACTIONS.CLEAR_CART });
assert(stateCleared.items.length === 0, 'CLEAR_CART resets cart items to empty array');

console.log('\n--- PART 2: Verifying Hook Boundary Assertions ---');

// Test 14: useAuth outside provider throws descriptive error
import React from '../client/node_modules/react/index.js';
import ReactDOMServer from '../client/node_modules/react-dom/server.node.js';

let authHookThrew = false;
try {
  function TestAuthConsumer() {
    useAuth();
    return null;
  }
  ReactDOMServer.renderToString(React.createElement(TestAuthConsumer));
} catch (e) {
  authHookThrew = true;
  assert(e.message.includes('useAuth must be used within an <AuthProvider>'), 'useAuth throws clear error outside provider');
}
assert(authHookThrew, 'useAuth fail-fast boundary asserted');

// Test 15: useCart outside provider throws descriptive error
let cartHookThrew = false;
try {
  function TestCartConsumer() {
    useCart();
    return null;
  }
  ReactDOMServer.renderToString(React.createElement(TestCartConsumer));
} catch (e) {
  cartHookThrew = true;
  assert(e.message.includes('useCart must be used within a <CartProvider>'), 'useCart throws clear error outside provider');
}
assert(cartHookThrew, 'useCart fail-fast boundary asserted');

// -------------------------------------------------------------
// PART 3: Server Integration & Proxy Verification
// -------------------------------------------------------------
console.log('\n--- PART 3: Starting Servers & Verifying Full Stack Integration ---');

function makeRequest(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    }).on('error', reject);
  });
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

let backendProcess = null;
let viteProcess = null;

async function runFullStackVerification() {
  try {
    // 1. Check if backend is running on 3000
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
      // Wait for backend to be ready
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
    console.log('Starting Vite development server on port 5173...');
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

    // 3. Test Vite Proxy to /api/auth/me (Expect 401 unauthenticated for anonymous request)
    const authMeRes = await makeRequest('http://localhost:5173/api/auth/me');
    assert(authMeRes.status === 401, 'Vite proxies /api/auth/me to Express (returns HTTP 401 for anonymous visitor)');
    const authMeJson = JSON.parse(authMeRes.body);
    assert(authMeJson.authenticated === false, 'Auth endpoint responds with authenticated: false');

    // 4. Test StateDemo route resolution on Vite
    const stateDemoRes = await makeRequest('http://localhost:5173/state-demo');
    assert(stateDemoRes.status === 200, 'Vite serves /state-demo route with HTTP 200');
    assert(stateDemoRes.body.includes('<div id="root"></div>'), 'Served HTML contains root element');

    // 5. Test existing vanilla frontend still works on port 3000
    const vanillaHome = await makeRequest('http://localhost:3000/');
    assert(vanillaHome.status === 200, 'Vanilla homepage active on port 3000');
    assert(vanillaHome.body.includes('TechMart'), 'Vanilla homepage serves TechMart branding');

    const vanillaClothing = await makeRequest('http://localhost:3000/clothing.html');
    assert(vanillaClothing.status === 200, 'Vanilla clothing page active on port 3000');

    console.log(`\n=================================================`);
    console.log(`ALL TESTS PASSED: ${passedTests}/${totalTests} assertions verified!`);
    console.log(`=================================================\n`);
  } finally {
    // Cleanup temporary test directory
    try {
      fs.rmSync(tempTestDir, { recursive: true, force: true });
    } catch {}

    if (viteProcess) {
      viteProcess.kill('SIGTERM');
      try {
        process.kill(viteProcess.pid);
      } catch {}
    }
    if (backendProcess) {
      backendProcess.kill('SIGTERM');
      try {
        process.kill(backendProcess.pid);
      } catch {}
    }
  }
}

runFullStackVerification().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('\nVerification failed with exception:', err);
  process.exit(1);
});
