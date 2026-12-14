/**
 * TechMart — Main Backend Application Server
 * Node.js & Express.js Hybrid Server
 * 
 * Demonstrates Web Development Syllabus Objectives:
 * - Node.js Core 'http': HTTP server encapsulation via http.createServer(app)
 * - Express.js Framework: Application setup, routing, middleware pipeline, static serving
 * - Express Middleware Lifecycle: Request logging, body parsing, cookies, auth, RBAC, error handling, next()
 * - Node.js Core 'fs' & 'path': Safe path normalization, static assets, atomic mutations
 * - Node.js Core 'events': Custom EventEmitter instances (authEvents, productEvents)
 * - Node.js Core 'stream' & 'buffer': Request streaming, static pipelining, binary buffer handling
 * - Clean RESTful Routing: Modular routers, HTTP verbs (GET, POST, PUT, PATCH, DELETE), status codes
 * - Reliable Server Lifecycle: Port binding, unhandled rejection capture, graceful shutdown (SIGTERM/SIGINT)
 */

const http = require('http');
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');

const config = require('./config/environment');
const { connectDB, disconnectDB } = require('./config/database');
const requestLogger = require('./middleware/loggingMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const coreDemoRoutes = require('./routes/coreDemoRoutes');

// Initialize Express Application
const app = express();
app.set('trust proxy', 1);

// =============================================================
// 1. Application-Level Middleware Pipeline
// =============================================================

// Request logging middleware (measures response time and explains next())
app.use(requestLogger);

// Trusted Origin & CORS Configuration (strict allowlist; never wildcard '*' with credentials)
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
  const isAllowedOrigin = Boolean(normalizedOrigin && config.cors.allowedOrigins.includes(normalizedOrigin));

  if (isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cookie');
  }

  // Handle CORS preflight options
  if (req.method === 'OPTIONS') {
    return res.status(!origin || isAllowedOrigin ? 204 : 403).end();
  }

  next();
});

// JSON Body Parser with safe 1MB payload limit (captures rawBody for webhook HMAC verification)
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buf) => {
    if (buf && buf.length) {
      req.rawBody = buf;
    }
  }
}));

// URL-encoded body parser
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Cookie Parser for HttpOnly authentication tokens
app.use(cookieParser());


// Serve uploaded product images securely
app.use('/uploads', express.static(config.paths.uploads));

// Serve frontend static assets (CSS, JS, images, data)
app.use(express.static(config.paths.frontend, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    }
  }
}));

// Explicit clean page aliases to match existing frontend URLs
app.get('/', (req, res) => {
  res.sendFile(path.join(config.paths.frontend, 'index.html'));
});

app.get('/clothing', (req, res) => {
  res.sendFile(path.join(config.paths.frontend, 'clothing.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(config.paths.frontend, 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(config.paths.frontend, 'register.html'));
});

// =============================================================
// 3. API Routes
// =============================================================

// Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'TechMart Backend API',
    framework: 'Express.js on Node.js HTTP Server',
    environment: config.env,
    timestamp: new Date().toISOString()
  });
});

// Authentication Router (/api/auth/register, /login, /me, /logout)
app.use('/api/auth', authRoutes);

// Product & Catalogue Router (/api/products, /api/categories, /api/clothing)
app.use('/api', productRoutes);

// Wishlist Router (/api/wishlist)
app.use('/api/wishlist', wishlistRoutes);

// Order Router (/api/orders)
app.use('/api/orders', orderRoutes);

// Payment Gateway Router (/api/payments)
app.use('/api/payments', paymentRoutes);

// Admin Overview, Global Inventory & Customer Management Router (/api/admin)
app.use('/api/admin', adminRoutes);

// Core Node.js Modules Demonstration Router (/api/demo/stream-products, /buffer-demo, /crypto-demo)
app.use('/api/demo', coreDemoRoutes);

// =============================================================
// 4. Centralized 404 and Error-Handling Middleware
// =============================================================

// Catch-all 404 handler for unknown routes
app.use(notFoundHandler);

// Centralized error handler (must have 4 arguments: err, req, res, next)
app.use(errorHandler);

// =============================================================
// 5. Node.js HTTP Server Creation & Lifecycle Management
// =============================================================

// Syllabus Demonstration: Encapsulate Express app within Node.js core http.createServer
const server = http.createServer(app);

const PORT = config.port;
const HOST = config.host;

async function startServer() {
  try {
    // Connect to database before accepting incoming traffic
    await connectDB();

    server.listen(PORT, HOST, () => {
      console.log('\n======================================================');
      console.log('  TechMart E-Commerce Server (Express + Node.js HTTP)');
      console.log(`  Local: http://localhost:${PORT}`);
      console.log(`  Network: http://127.0.0.1:${PORT}`);
      console.log(`  Health API: http://localhost:${PORT}/api/health`);
      console.log(`  Auth API: http://localhost:${PORT}/api/auth/register`);
      console.log(`  Products API: http://localhost:${PORT}/api/products`);
      console.log(`  Uploaded Assets: http://localhost:${PORT}/uploads/`);
      console.log('======================================================\n');
    });
  } catch (err) {
    console.error('[Server Lifecycle Fatal Error] Failed to connect to database. Server aborting:', err.message);
    process.exit(1);
  }
}

if (require.main === module || !process.env.TEST_MODE) {
  startServer();
}

// Graceful Shutdown
function gracefulShutdown(signal) {
  console.log(`\n[Server Lifecycle] Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    console.log('[Server Lifecycle] Closed out remaining active connections.');
    try {
      await disconnectDB();
    } catch {}
    process.exit(0);
  });

  // Force close after 5 seconds if lingering connections exist
  setTimeout(() => {
    console.error('[Server Lifecycle] Could not close connections in time, forcefully shutting down.');
    process.exit(1);
  }, 5000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

module.exports = { app, server };
