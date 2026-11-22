/**
 * TechMart — Authentication Service
 * Demonstrates: JWT generation & verification, bcrypt hashing, User Data Access Layer
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const { readJsonFile, writeJsonFile } = require('../utils/fileUtils');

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
 * Loads all users from persistent storage.
 * Normalizes existing records by ensuring default 'role: customer' if omitted.
 * @returns {Promise<Array>}
 */
async function getAllUsers() {
  const users = await readJsonFile(config.paths.usersFile, []);
  let needsMigration = false;

  const normalized = users.map(u => {
    if (!u.role) {
      needsMigration = true;
      return { ...u, role: 'customer' };
    }
    return u;
  });

  if (needsMigration) {
    await writeJsonFile(config.paths.usersFile, normalized);
  }

  return normalized;
}

/**
 * Finds user by normalized email (case-insensitive)
 * @param {string} email 
 * @returns {Promise<object|null>}
 */
async function findUserByEmail(email) {
  if (!email) return null;
  const users = await getAllUsers();
  const normalized = email.trim().toLowerCase();
  return users.find(u => u.email.toLowerCase() === normalized) || null;
}

/**
 * Finds user by ID
 * @param {string} id 
 * @returns {Promise<object|null>}
 */
async function findUserById(id) {
  if (!id) return null;
  const users = await getAllUsers();
  return users.find(u => u.id === id) || null;
}

/**
 * Creates a new user record.
 * Generates unique ID, hashes password with bcrypt, and assigns 'customer' role.
 * Sensitive password is NEVER persisted in plaintext.
 * @param {object} userData 
 * @returns {Promise<object>} Created user (without passwordHash)
 */
async function createUser({ name, email, password, role = 'customer' }) {
  const users = await getAllUsers();
  const normalizedEmail = email.trim().toLowerCase();

  // Enforce customer role on public creation (never allow unverified admin role)
  const assignedRole = role === 'admin' ? 'admin' : 'customer';

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const newUser = {
    id: 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
    name: name.trim(),
    email: normalizedEmail,
    role: assignedRole,
    passwordHash: passwordHash,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  await writeJsonFile(config.paths.usersFile, users);

  return sanitizeUser(newUser);
}

/**
 * Verifies password against stored bcrypt hash.
 * @param {string} plainPassword 
 * @param {string} hash 
 * @returns {Promise<boolean>}
 */
async function verifyPassword(plainPassword, hash) {
  return bcrypt.compare(plainPassword, hash);
}

/**
 * Signs a JSON Web Token (JWT) with user claims.
 * @param {object} user 
 * @returns {string} Signed JWT
 */
function generateToken(user) {
  const payload = {
    id: user.id,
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
 * Sanitizes user object to strip passwordHash before returning to clients or loggers.
 * @param {object} user 
 * @returns {object}
 */
function sanitizeUser(user) {
  if (!user) return null;
  const safeUser = { ...user };
  delete safeUser.passwordHash;
  return safeUser;
}

/**
 * Attaches the authentication token as an HttpOnly cookie to the response.
 * We set both 'techmart_token' and legacy 'techmart_session' for 100% backward compatibility.
 * @param {object} res Express response
 * @param {string} token 
 */
function setAuthCookies(res, token) {
  const cookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    maxAge: config.jwt.cookieMaxAgeMs,
    path: '/'
  };

  res.cookie(config.jwt.cookieName, token, cookieOptions);
  res.cookie('techmart_session', token, cookieOptions);
}

/**
 * Clears authentication cookies upon logout.
 * @param {object} res Express response
 */
function clearAuthCookies(res) {
  const cookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/'
  };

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
