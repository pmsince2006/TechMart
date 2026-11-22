/**
 * TechMart Test Suite — Static Routing, Error Handling & Core Node.js Modules
 * Demonstrates: Streams, Buffers, Crypto, 404 Fallback, Error Middleware, Express Static
 */

const { request } = require('./helpers');

async function runStaticAndCoreTests(assert) {
  console.log('\n--- 5. Testing Static Serving, 404s & Core Node.js Modules ---');

  // 5.1 Clean Page Aliases
  const homeRes = await request({ path: '/', method: 'GET' });
  assert(homeRes.statusCode === 200 && homeRes.headers['content-type'].includes('text/html'), 'GET / serves index.html');

  const clothingRes = await request({ path: '/clothing', method: 'GET' });
  assert(clothingRes.statusCode === 200 && clothingRes.headers['content-type'].includes('text/html'), 'GET /clothing serves clothing.html');

  const loginRes = await request({ path: '/login', method: 'GET' });
  assert(loginRes.statusCode === 200 && loginRes.headers['content-type'].includes('text/html'), 'GET /login serves login.html');

  const regRes = await request({ path: '/register', method: 'GET' });
  assert(regRes.statusCode === 200 && regRes.headers['content-type'].includes('text/html'), 'GET /register serves register.html');

  // 5.2 Static Assets
  const cssRes = await request({ path: '/css/style.css', method: 'GET' });
  assert(cssRes.statusCode === 200 && cssRes.headers['content-type'].includes('text/css'), 'GET /css/style.css serves stylesheet');

  const appJsRes = await request({ path: '/js/app.js', method: 'GET' });
  assert(appJsRes.statusCode === 200 && appJsRes.headers['content-type'].includes('javascript'), 'GET /js/app.js serves JavaScript');

  // 5.3 Core Module: Streams
  const streamRes = await request({ path: '/api/demo/stream-products', method: 'GET' });
  assert(streamRes.statusCode === 200 && Array.isArray(streamRes.body), 'GET /api/demo/stream-products streams catalog via fs.createReadStream()');
  assert(Boolean(streamRes.headers['x-demonstration']), 'Stream endpoint returns academic demonstration header');

  // 5.4 Core Module: Buffers
  const bufferRes = await request({ path: '/api/demo/buffer-demo', method: 'GET' });
  assert(bufferRes.statusCode === 200 && bufferRes.body.concept.includes('Buffer'), 'GET /api/demo/buffer-demo demonstrates Buffer encoding conversions');
  assert(bufferRes.body.byteLength > 0 && bufferRes.body.hexRepresentation, 'Buffer demo demonstrates byte length and hex conversions');

  // 5.5 Core Module: Crypto
  const cryptoRes = await request({ path: '/api/demo/crypto-demo', method: 'GET' });
  assert(cryptoRes.statusCode === 200 && cryptoRes.body.concept.includes('Crypto'), 'GET /api/demo/crypto-demo demonstrates crypto module');
  assert(cryptoRes.body.secureRandomBytes.length === 32, 'Crypto randomBytes generates 16 bytes (32 hex characters)');

  // 5.6 404 on API Endpoint
  const api404Res = await request({ path: '/api/non-existent-endpoint', method: 'GET' });
  assert(api404Res.statusCode === 404 && api404Res.body.success === false, 'Unknown API path returns JSON 404');

  // 5.7 404 on Web Page Route
  const web404Res = await request({ path: '/mystery-page', method: 'GET' });
  assert(web404Res.statusCode === 404 && typeof web404Res.body === 'string' && web404Res.body.includes('404 — Page Not Found'), 'Unknown web page returns branded 404 HTML document');

  // 5.8 Centralized Error Handler (Malformed JSON)
  const malformedJsonRes = await request({
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, '{ "email": "bad json without close quote }');
  assert(malformedJsonRes.statusCode === 400 && malformedJsonRes.body.message.includes('Malformed JSON'), 'Centralized error handler catches syntax error and returns 400 JSON');
}

module.exports = runStaticAndCoreTests;
