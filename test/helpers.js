/**
 * TechMart Test Suite — Shared Test Helpers & Fixture Manager
 * Ensures zero data mutation against production JSON stores.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const TEST_PORT = 4001;
const FIXTURES_DIR = path.join(__dirname, 'fixtures');
const TEST_USERS_FILE = path.join(FIXTURES_DIR, 'users.test.json');
const TEST_PRODUCTS_FILE = path.join(FIXTURES_DIR, 'products.test.json');

// Ensure fixtures directory exists
if (!fs.existsSync(FIXTURES_DIR)) {
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
}

/**
 * Initializes clean isolated test database fixtures
 */
function setupTestFixtures() {
  process.env.PORT = String(TEST_PORT);
  process.env.TEST_MODE = 'true';
  process.env.USERS_FILE = TEST_USERS_FILE;
  process.env.PRODUCTS_FILE = TEST_PRODUCTS_FILE;

  // 1. Initial users fixture
  fs.writeFileSync(TEST_USERS_FILE, '[]\n', 'utf8');

  // 2. Clone master products for test mutations
  const originalProductsFile = path.join(__dirname, '..', 'frontend', 'data', 'products.json');
  const originalProducts = fs.readFileSync(originalProductsFile, 'utf8');
  fs.writeFileSync(TEST_PRODUCTS_FILE, originalProducts, 'utf8');
}

/**
 * Removes temporary test files
 */
function teardownTestFixtures() {
  try {
    if (fs.existsSync(TEST_USERS_FILE)) fs.unlinkSync(TEST_USERS_FILE);
    if (fs.existsSync(TEST_PRODUCTS_FILE)) fs.unlinkSync(TEST_PRODUCTS_FILE);
  } catch {}
}

/**
 * Standard HTTP request helper
 */
function request(options, bodyData = null) {
  return new Promise((resolve, reject) => {
    const defaultHeaders = {};
    if (options.headers) {
      Object.assign(defaultHeaders, options.headers);
    }

    const reqOpts = {
      host: 'localhost',
      port: TEST_PORT,
      path: options.path,
      method: options.method || 'GET',
      headers: defaultHeaders
    };

    let payload = null;
    if (bodyData && !reqOpts.headers['Content-Type']) {
      payload = typeof bodyData === 'string' ? bodyData : JSON.stringify(bodyData);
      reqOpts.headers['Content-Type'] = 'application/json';
      reqOpts.headers['Content-Length'] = Buffer.byteLength(payload);
    } else if (bodyData) {
      payload = bodyData;
    }

    const req = http.request(reqOpts, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        const rawBody = Buffer.concat(chunks).toString('utf8');
        let parsedJson = null;
        try {
          parsedJson = JSON.parse(rawBody);
        } catch {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsedJson !== null ? parsedJson : rawBody
        });
      });
    });

    req.on('error', reject);

    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

/**
 * Multipart/form-data upload request helper
 */
function uploadRequest(apiPath, filename, fileBuffer, mimeType, cookie = null) {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    
    let postDataHeader = `--${boundary}\r\n`;
    postDataHeader += `Content-Disposition: form-data; name="image"; filename="${filename}"\r\n`;
    postDataHeader += `Content-Type: ${mimeType}\r\n\r\n`;

    const postDataFooter = `\r\n--${boundary}--\r\n`;

    const headerBuf = Buffer.from(postDataHeader, 'utf8');
    const footerBuf = Buffer.from(postDataFooter, 'utf8');
    const fullBody = Buffer.concat([headerBuf, fileBuffer, footerBuf]);

    const headers = {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': fullBody.length
    };
    if (cookie) {
      headers['Cookie'] = cookie;
    }

    const reqOpts = {
      host: 'localhost',
      port: TEST_PORT,
      path: apiPath,
      method: 'POST',
      headers
    };

    const req = http.request(reqOpts, (res) => {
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

module.exports = {
  TEST_PORT,
  setupTestFixtures,
  teardownTestFixtures,
  request,
  uploadRequest
};
