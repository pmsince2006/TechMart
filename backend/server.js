/**
 * TechMart — Backend Server
 * Node.js Server using core built-in modules (http, fs, path, url)
 * 
 * Demonstrates Web Development Syllabus Core Modules:
 * - http: HTTP server, request/response cycle, routing, status codes, headers
 * - fs & path: Static file streaming, async directory/file reading, atomic writes
 * - Streams & Buffers: Buffer.concat request body collection, fs.createReadStream file streaming
 * - Events: EventEmitter integration via authEvents
 * - REST API: Authentication (register, login, me, logout), Clothing catalog, Products catalog
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const {
  handleRegister,
  handleLogin,
  handleMe,
  handleLogout
} = require('./routes/authRoutes');

const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
const PRODUCTS_JSON_PATH = path.join(FRONTEND_DIR, 'data', 'products.json');

// MIME Type Mapping
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

// Cached sample categories for the API
const SAMPLE_CATEGORIES = [
  {
    id: "cat-electronics",
    name: "Electronics",
    subtitle: "Hi-Fi Audio, Displays & Gear",
    count: 42,
    image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80",
    filterKey: "Electronics"
  },
  {
    id: "cat-fashion",
    name: "Fashion",
    subtitle: "Minimalist Apparel & Tailoring",
    count: 36,
    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80",
    filterKey: "Fashion"
  },
  {
    id: "cat-home-kitchen",
    name: "Home & Kitchen",
    subtitle: "Architectural Lighting & Coffee",
    count: 28,
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
    filterKey: "Home & Kitchen"
  },
  {
    id: "cat-beauty",
    name: "Beauty & Personal Care",
    subtitle: "Precision Grooming & Wellness",
    count: 19,
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80",
    filterKey: "Beauty & Personal Care"
  },
  {
    id: "cat-books",
    name: "Books",
    subtitle: "Monographs & Tech Essays",
    count: 15,
    image: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80",
    filterKey: "Books"
  },
  {
    id: "cat-sports",
    name: "Sports & Outdoors",
    subtitle: "Fitness Trackers & Gear",
    count: 22,
    image: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80",
    filterKey: "Sports & Outdoors"
  }
];

/**
 * Syllabus demonstration: Streams and Buffers
 * Reads incoming request stream chunks, measures byte length,
 * and concatenates into a Buffer before decoding as UTF-8 JSON.
 * @param {http.IncomingMessage} req 
 * @returns {Promise<object>}
 */
function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalSize = 0;
    const MAX_SIZE = 1e6; // 1MB payload limit

    req.on('data', chunk => {
      chunks.push(chunk);
      totalSize += chunk.length;
      if (totalSize > MAX_SIZE) {
        req.destroy();
        const err = new Error('Payload Too Large');
        err.statusCode = 413;
        reject(err);
      }
    });

    req.on('end', () => {
      try {
        if (chunks.length === 0) {
          return resolve({});
        }
        const rawBuffer = Buffer.concat(chunks);
        const text = rawBuffer.toString('utf8').trim();
        if (!text) {
          return resolve({});
        }
        const parsed = JSON.parse(text);
        resolve(parsed);
      } catch (err) {
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', err => {
      reject(err);
    });
  });
}

/**
 * Helper: send JSON response with safe header management
 * @param {http.ServerResponse} res 
 * @param {number} statusCode 
 * @param {object} data 
 * @param {object} [additionalHeaders]
 */
function sendJSON(res, statusCode, data, additionalHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Cookie',
    ...additionalHeaders
  };

  // Preserve any cookies previously staged via res.setHeader('Set-Cookie', ...)
  const stagedCookie = res.getHeader('Set-Cookie');
  if (stagedCookie && !headers['Set-Cookie']) {
    headers['Set-Cookie'] = stagedCookie;
  }

  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(data, null, 2));
}

// Main Request Handler
const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method ? req.method.toUpperCase() : 'GET';

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Cookie'
    });
    res.end();
    return;
  }

  // --- API Routes: Health, Catalog ---
  if (pathname === '/api/health') {
    if (method !== 'GET') {
      return sendJSON(res, 405, { error: 'Method Not Allowed' }, { 'Allow': 'GET' });
    }
    return sendJSON(res, 200, {
      status: 'ok',
      service: 'TechMart Backend API',
      timestamp: new Date().toISOString()
    });
  }

  if (pathname === '/api/categories') {
    if (method !== 'GET') {
      return sendJSON(res, 405, { error: 'Method Not Allowed' }, { 'Allow': 'GET' });
    }
    return sendJSON(res, 200, SAMPLE_CATEGORIES);
  }

  if (pathname === '/api/clothing') {
    if (method !== 'GET') {
      return sendJSON(res, 405, { error: 'Method Not Allowed' }, { 'Allow': 'GET' });
    }
    const clothingPath = path.join(FRONTEND_DIR, 'data', 'clothing.json');
    fs.readFile(clothingPath, 'utf8', (err, data) => {
      if (err) {
        return sendJSON(res, 500, { error: 'Failed to read clothing catalog data' });
      }
      try {
        const clothing = JSON.parse(data);
        sendJSON(res, 200, clothing);
      } catch (parseErr) {
        sendJSON(res, 500, { error: 'Failed to parse clothing catalog data' });
      }
    });
    return;
  }

  if (pathname === '/api/products') {
    if (method !== 'GET') {
      return sendJSON(res, 405, { error: 'Method Not Allowed' }, { 'Allow': 'GET' });
    }
    fs.readFile(PRODUCTS_JSON_PATH, 'utf8', (err, data) => {
      if (err) {
        return sendJSON(res, 500, { error: 'Failed to read products catalog data' });
      }
      try {
        let products = JSON.parse(data);
        // Optional query filter: ?category=Electronics
        const categoryFilter = parsedUrl.searchParams.get('category');
        if (categoryFilter) {
          const cat = categoryFilter.toLowerCase();
          products = products.filter(p => p.category.toLowerCase() === cat);
        }
        sendJSON(res, 200, products);
      } catch (parseErr) {
        sendJSON(res, 500, { error: 'Failed to parse products catalog data' });
      }
    });
    return;
  }

  // --- API Routes: Authentication ---
  if (pathname === '/api/auth/register') {
    if (method !== 'POST') {
      return sendJSON(res, 405, { success: false, message: 'Method Not Allowed' }, { 'Allow': 'POST' });
    }
    try {
      const body = await parseRequestBody(req);
      return await handleRegister(req, res, body, sendJSON);
    } catch (err) {
      const status = err.statusCode || 400;
      return sendJSON(res, status, { success: false, message: 'Invalid JSON request payload.' });
    }
  }

  if (pathname === '/api/auth/login') {
    if (method !== 'POST') {
      return sendJSON(res, 405, { success: false, message: 'Method Not Allowed' }, { 'Allow': 'POST' });
    }
    try {
      const body = await parseRequestBody(req);
      return await handleLogin(req, res, body, sendJSON);
    } catch (err) {
      const status = err.statusCode || 400;
      return sendJSON(res, status, { success: false, message: 'Invalid JSON request payload.' });
    }
  }

  if (pathname === '/api/auth/me') {
    if (method !== 'GET') {
      return sendJSON(res, 405, { success: false, message: 'Method Not Allowed' }, { 'Allow': 'GET' });
    }
    return handleMe(req, res, sendJSON);
  }

  if (pathname === '/api/auth/logout') {
    if (method !== 'POST') {
      return sendJSON(res, 405, { success: false, message: 'Method Not Allowed' }, { 'Allow': 'POST' });
    }
    return handleLogout(req, res, sendJSON);
  }

  // Reject invalid /api/auth routes
  if (pathname.startsWith('/api/auth/')) {
    return sendJSON(res, 404, { success: false, message: 'Auth endpoint not found.' });
  }

  // --- Static File Serving ---
  let safePath = path.normalize(pathname).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  } else if (safePath === '/clothing' || safePath === '\\clothing' || safePath === '/clothing/' || safePath === '\\clothing\\') {
    safePath = '/clothing.html';
  } else if (safePath === '/login' || safePath === '\\login' || safePath === '/login/' || safePath === '\\login\\') {
    safePath = '/login.html';
  } else if (safePath === '/register' || safePath === '\\register' || safePath === '/register/' || safePath === '\\register\\') {
    safePath = '/register.html';
  }

  const filePath = path.join(FRONTEND_DIR, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // 404 Fallback
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <title>404 Not Found — TechMart</title>
          <link rel="stylesheet" href="/css/style.css" />
        </head>
        <body style="font-family: sans-serif; text-align: center; padding: 60px; background-color: #faf9f6;">
          <h1 style="font-size: 2rem; margin-bottom: 12px; font-weight: 700;">404 — Page Not Found</h1>
          <p style="color: #666; margin-bottom: 24px;">The requested resource <code>${pathname}</code> was not found on TechMart.</p>
          <a href="/" style="display: inline-block; padding: 10px 20px; background: #000; color: #fff; text-decoration: none; border-radius: 4px;">Return to Home</a>
        </body>
        </html>
      `);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });

    // Syllabus demonstration: Streams (fs.createReadStream piped to response)
    const readStream = fs.createReadStream(filePath);
    readStream.pipe(res);
  });
});

const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`\n======================================================`);
  console.log(`  TechMart E-Commerce Server Running`);
  console.log(`  Local: http://localhost:${PORT}`);
  console.log(`  Network: http://127.0.0.1:${PORT}`);
  console.log(`  Health API: http://localhost:${PORT}/api/health`);
  console.log(`  Auth API: http://localhost:${PORT}/api/auth/register`);
  console.log(`  Products API: http://localhost:${PORT}/api/products`);
  console.log(`======================================================\n`);
});
