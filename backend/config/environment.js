/**
 * TechMart — Centralized Environment Configuration
 * Demonstrates: Configuration Management, Path resolution, Process environment handling
 */

const path = require('path');
const dotenv = require('dotenv');

// Load .env if present
dotenv.config();

function parseBooleanEnv(value, defaultValue) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return defaultValue;
  }
  return String(value).trim().toLowerCase() === 'true';
}

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const BACKEND_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.resolve(ROOT_DIR, 'frontend');

const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT, 10) || 3000,
  host: process.env.HOST || '0.0.0.0',

  // JWT & Auth Cookie Configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'techmart_default_development_secret_change_in_production_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    cookieName: process.env.COOKIE_NAME || 'techmart_token',
    get cookieSecure() {
      return parseBooleanEnv(process.env.COOKIE_SECURE, process.env.NODE_ENV === 'production');
    },
    get cookieSameSite() {
      const raw = (process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase();
      return ['lax', 'strict', 'none'].includes(raw) ? raw : 'lax';
    },
    cookieMaxAgeMs: 24 * 60 * 60 * 1000 // 24 hours
  },

  // Trusted CORS Origins (no wildcard '*' with credentials)
  cors: {
    get allowedOrigins() {
      const defaults = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'https://tech-mart-indol.vercel.app',
        'https://techmart-store.vercel.app',
        'https://techmart-shop.vercel.app',
        'https://my-techmart.vercel.app',
        'https://techmart-backend-wt56.onrender.com'
      ];
      const extra = [
        process.env.CLIENT_URL,
        ...(process.env.CORS_ORIGINS || '').split(',')
      ]
        .map((o) => (o || '').trim().replace(/\/+$/, ''))
        .filter(Boolean);
      return Array.from(new Set([...defaults, ...extra]));
    }
  },

  // Database Configuration (MongoDB Atlas)
  mongodb: {
    uri: process.env.MONGODB_URI,
    get dbName() {
      return process.env.MONGODB_DB_NAME || 'techmart';
    },
    serverSelectionTimeoutMS: 5000
  },

  // Directory paths
  paths: {
    root: ROOT_DIR,
    backend: BACKEND_DIR,
    frontend: FRONTEND_DIR,
    get data() {
      return process.env.DATA_DIR || path.join(BACKEND_DIR, 'data');
    },
    get usersFile() {
      return process.env.USERS_FILE || path.join(BACKEND_DIR, 'data', 'users.json');
    },
    get productsFile() {
      return process.env.PRODUCTS_FILE || path.join(FRONTEND_DIR, 'data', 'products.json');
    },
    get clothingFile() {
      return process.env.CLOTHING_FILE || path.join(FRONTEND_DIR, 'data', 'clothing.json');
    },
    get uploads() {
      return path.join(BACKEND_DIR, 'uploads');
    }
  },

  // Seed Admin Credentials (for non-interactive creation / test promotion)
  adminSeed: {
    name: process.env.ADMIN_NAME || 'TechMart Administrator',
    email: (process.env.ADMIN_EMAIL || 'admin@techmart.in').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'AdminSecurePassword123!'
  },

  // Razorpay Payment Gateway (Test Mode) — dynamically evaluated so tests can inject overrides
  razorpay: {
    get keyId() {
      return (process.env.RAZORPAY_KEY_ID || '').trim();
    },
    get keySecret() {
      return (process.env.RAZORPAY_KEY_SECRET || '').trim();
    },
    get webhookSecret() {
      return (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    },
    get isConfigured() {
      return Boolean(this.keyId && this.keySecret);
    },
    get isTestMode() {
      return !this.keyId || this.keyId.startsWith('rzp_test_');
    }
  }
};

module.exports = config;
