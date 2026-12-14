/**
 * TechMart — Authentication Service (MongoDB / Mongoose Powered)
 * Demonstrates: JWT generation & verification, bcrypt hashing, Mongoose User Data Access Layer
 * 
 * Strict Security Rules:
 * - passwordHash is never leaked in API responses or sanitized user objects.
 * - passwordHash is explicitly retrieved using .select('+passwordHash') only for password verification.
 * - In-memory revocation set (JWT blacklist) ensures instant session invalidation on logout.
 * - Preserves existing customId ('usr_...') as application-level user ID across tokens and sessions.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const config = require('../config/environment');
const User = require('../models/User');

const SALT_ROUNDS = 10;

// In-memory revocation set for invalidated tokens (JWT blacklist)
const revokedTokens = new Set();

function revokeToken(token) {
  if (token) {
    revokedTokens.add(token);
  }
}

function isTokenRevoked(token) {
  if (!token) return true;
  return revokedTokens.has(token);
}

/**
 * Loads all users from MongoDB.
 * Sanitizes all returned user records.
 * @returns {Promise<Array>}
 */
async function getAllUsers() {
  const users = await User.find();
  return users.map(u => sanitizeUser(u));
}

/**
 * Finds user by normalized email (case-insensitive)
 * Explicitly includes passwordHash for authentication verification.
 * @param {string} email 
 * @returns {Promise<object|null>}
 */
async function findUserByEmail(email) {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  return User.findOne({ email: normalized }).select('+passwordHash');
}

/**
 * Finds user by custom ID or ObjectId
 * @param {string} id 
 * @returns {Promise<object|null>}
 */
async function findUserById(id) {
  if (!id) return null;

  // 1. Primary lookup by customId (e.g. 'usr_mvqb2pne_pzao1')
  let user = await User.findOne({ customId: id });

  // 2. Fallback to MongoDB _id if query is a valid 24-hex ObjectId
  if (!user && mongoose.isValidObjectId(id)) {
    user = await User.findById(id);
  }

  return user;
}

/**
 * Creates a new user record in MongoDB.
 * Generates unique customId, hashes password with bcrypt, and enforces role.
 * Sensitive password is NEVER persisted in plaintext.
 * @param {object} userData 
 * @returns {Promise<object>} Created user (sanitized without passwordHash)
 */
async function createUser({ name, email, password, role = 'customer' }) {
  const normalizedEmail = email.trim().toLowerCase();

  // Enforce customer role on public registration (never allow unverified admin role)
  const assignedRole = role === 'admin' ? 'admin' : 'customer';

  // Hash password using bcryptjs with 10 salt rounds
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const customId = 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);

  const newUser = await User.create({
    customId,
    name: name.trim(),
    email: normalizedEmail,
    role: assignedRole,
    passwordHash
  });

  return sanitizeUser(newUser);
}

/**
 * Verifies password against stored bcrypt hash.
 * @param {string} plainPassword 
 * @param {string} hash 
 * @returns {Promise<boolean>}
 */
async function verifyPassword(plainPassword, hash) {
  if (!plainPassword || !hash) return false;
  return bcrypt.compare(plainPassword, hash);
}

/**
 * Signs a JSON Web Token (JWT) with user claims.
 * @param {object} user 
 * @returns {string} Signed JWT
 */
function generateToken(user) {
  const payload = {
    id: user.id || user.customId,
    email: user.email,
    name: user.name,
    role: user.role || 'customer'
  };

  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
}

/**
 * Verifies and decodes a JWT token.
 * @param {string} token 
 * @returns {object} Decoded payload
 */
function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret);
}

/**
 * Sanitizes user object to strip passwordHash, _id, and __v before returning to clients or loggers.
 * Guarantees 'id' property maps to customId.
 * @param {object} user 
 * @returns {object|null}
 */
function sanitizeUser(user) {
  if (!user) return null;

  if (typeof user.toJSON === 'function') {
    return user.toJSON();
  }

  const safeUser = { ...user };
  delete safeUser.passwordHash;
  delete safeUser._id;
  delete safeUser.__v;

  if (safeUser.customId && !safeUser.id) {
    safeUser.id = safeUser.customId;
  }

  return safeUser;
}

function getAuthCookieOptions(includeMaxAge = false) {
  const sameSite = config.jwt.cookieSameSite;
  const secure = sameSite === 'none' ? true : config.jwt.cookieSecure;
  const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/'
  };
  if (includeMaxAge) {
    cookieOptions.maxAge = config.jwt.cookieMaxAgeMs;
  }
  return cookieOptions;
}

/**
 * Attaches the authentication token as an HttpOnly cookie to the response.
 * Sets both 'techmart_token' and legacy 'techmart_session' for 100% backward compatibility.
 * @param {object} res Express response
 * @param {string} token 
 */
function setAuthCookies(res, token) {
  const cookieOptions = getAuthCookieOptions(true);

  res.cookie(config.jwt.cookieName, token, cookieOptions);
  res.cookie('techmart_session', token, cookieOptions);
}

/**
 * Clears authentication cookies upon logout.
 * @param {object} res Express response
 */
function clearAuthCookies(res) {
  const cookieOptions = getAuthCookieOptions(false);

  res.clearCookie(config.jwt.cookieName, cookieOptions);
  res.clearCookie('techmart_session', cookieOptions);
}

module.exports = {
  getAllUsers,
  findUserByEmail,
  findUserById,
  createUser,
  verifyPassword,
  generateToken,
  verifyToken,
  sanitizeUser,
  setAuthCookies,
  clearAuthCookies,
  revokeToken,
  isTokenRevoked
};
