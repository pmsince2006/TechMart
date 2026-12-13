/**
 * TechMart — Centralized Environment Configuration
 * Demonstrates: Configuration Management, Path resolution, Process environment handling
 */

const path = require('path');
const dotenv = require('dotenv');

// Load .env if present
dotenv.config();

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const BACKEND_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.resolve(ROOT_DIR, 'frontend');

const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parseInt(process.env.PORT, 10) || 3000,
  host: process.env.HOST || '0.0.0.0',

  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'techmart_default_development_secret_change_in_production_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    cookieName: process.env.COOKIE_NAME || 'techmart_token',
    cookieMaxAgeMs: 24 * 60 * 60 * 1000 // 24 hours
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
  },

  // Google Maps Platform (Backend-only API Key)
  googleMaps: {
    get apiKey() {
      return (process.env.GOOGLE_MAPS_API_KEY || '').trim();
    },
    get isConfigured() {
      return Boolean(this.apiKey);
    },
    timeoutMs: parseInt(process.env.GOOGLE_MAPS_TIMEOUT_MS, 10) || 6000
  },

  // Configurable Delivery Estimation Model
  delivery: {
    get courierTransitModelConfigured() {
      return process.env.COURIER_TRANSIT_MODEL_CONFIGURED === 'true';
    },
    sortingBufferHours: parseFloat(process.env.COURIER_SORTING_BUFFER_HOURS) || 12,
    lastMileBufferHours: parseFloat(process.env.COURIER_LAST_MILE_BUFFER_HOURS) || 12,
    maxDrivingHoursPerDay: parseFloat(process.env.COURIER_MAX_DRIVING_HOURS_PER_DAY) || 8,
    workingDays: [1, 2, 3, 4, 5, 6], // Mon-Sat (0 = Sunday non-working)
    get holidays() {
      const raw = process.env.DELIVERY_HOLIDAYS || '';
      return raw.split(',').map(s => s.trim()).filter(Boolean);
    }
  }
};

module.exports = config;
