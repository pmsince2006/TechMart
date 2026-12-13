/**
 * TechMart — MongoDB Atlas Database Connection Module
 * Demonstrates: Mongoose ODM Connection Lifecycle, Safe Logging, Connection Pooling
 * 
 * Security Guard: Never prints or exposes MONGODB_URI or credentials.
 */

const mongoose = require('mongoose');
const dns = require('dns');
const config = require('./environment');

// Dynamic connection options generator evaluated at connection time
function getConnectionOptions(customOptions = {}) {
  return {
    dbName: config.mongodb.dbName || 'techmart',
    serverSelectionTimeoutMS: config.mongodb.serverSelectionTimeoutMS || 5000,
    autoIndex: !config.isProduction,
    ...customOptions
  };
}

// Event listeners to monitor connection lifecycle
let listenersAttached = false;

function setupEventListeners() {
  if (listenersAttached) return;

  mongoose.connection.on('connected', () => {
    const host = mongoose.connection.host || 'remote-cluster';
    const dbName = mongoose.connection.name || 'techmart';
    console.log(`[MongoDB] Successfully connected to host: ${host}, database: ${dbName}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB Error] Database connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.log('[MongoDB] Connection disconnected.');
  });

  listenersAttached = true;
}

/**
 * Connects to MongoDB Atlas using the configured MONGODB_URI.
 * Connection options (database name, timeouts, autoIndex) are evaluated dynamically at call time.
 * Avoids opening duplicate connections if already connected or connecting.
 * Gracefully handles Windows local DNS SRV resolution issues.
 * @param {object} [customOptions={}] Optional connection overrides
 * @returns {Promise<mongoose.Connection>}
 */
async function connectDB(customOptions = {}) {
  const uri = config.mongodb.uri || process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('[MongoDB Error] MONGODB_URI is not defined in environment configuration.');
  }

  // Check current connection state
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 2) {
    return new Promise((resolve, reject) => {
      mongoose.connection.once('connected', () => resolve(mongoose.connection));
      mongoose.connection.once('error', (err) => reject(err));
    });
  }

  setupEventListeners();

  const options = getConnectionOptions(customOptions);

  try {
    await mongoose.connect(uri, options);
    return mongoose.connection;
  } catch (err) {
    // Windows DNS fix for mongodb+srv SRV lookup failure
    if (err.message && err.message.includes('querySrv ECONNREFUSED')) {
      console.warn('[MongoDB Notice] Local DNS server refused SRV record. Retrying with public DNS resolvers (8.8.8.8, 1.1.1.1)...');
      try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(uri, options);
        return mongoose.connection;
      } catch (retryErr) {
        console.error('[MongoDB Error] Failed to establish connection after DNS retry:', retryErr.message);
        throw retryErr;
      }
    }

    console.error('[MongoDB Error] Failed to establish initial connection:', err.message);
    throw err;
  }
}

/**
 * Gracefully closes the MongoDB connection.
 * Useful for test teardowns, CLI migration scripts, and graceful shutdowns.
 * @returns {Promise<void>}
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Returns human-readable connection status.
 * @returns {string} 'disconnected' | 'connected' | 'connecting' | 'disconnecting'
 */
function getConnectionState() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] || 'unknown';
}

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionState,
  getConnectionOptions
};
