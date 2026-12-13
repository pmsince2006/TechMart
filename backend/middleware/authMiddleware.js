/**
 * TechMart — JWT Authentication Middleware
 * Demonstrates: JWT verification, HttpOnly cookie extraction, Authorization header handling
 */

const { verifyToken, findUserById, sanitizeUser, isTokenRevoked } = require('../services/authService');
const config = require('../config/environment');

/**
 * Extracts JWT token from cookies or Authorization header.
 * @param {object} req Express request
 * @returns {string|null}
 */
function extractToken(req) {
  // 1. Check HttpOnly cookies first
  if (req.cookies) {
    if (req.cookies[config.jwt.cookieName]) {
      return req.cookies[config.jwt.cookieName];
    }
    if (req.cookies.techmart_session) {
      return req.cookies.techmart_session;
    }
  }

  // 2. Check Authorization Bearer header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  return null;
}

/**
 * Mandatory JWT Authentication Middleware.
 * Rejects unauthenticated requests with 401 Unauthorized.
 */
async function authenticateJWT(req, res, next) {
  const token = extractToken(req);

  if (!token || isTokenRevoked(token)) {
    return res.status(401).json({
      success: false,
      authenticated: false,
      message: 'Authentication required. No active session token found.'
    });
  }

  try {
    const decoded = verifyToken(token);
    // Optionally fetch fresh user record to ensure account has not been deleted
    const user = await findUserById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        authenticated: false,
        message: 'The account associated with this session no longer exists.'
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        authenticated: false,
        message: 'This account has been deactivated. Please contact support.'
      });
    }

    // Attach sanitized user to request object
    req.user = sanitizeUser(user);
    next();
  } catch (err) {
    let message = 'Invalid authentication token.';
    if (err.name === 'TokenExpiredError') {
      message = 'Session expired. Please sign in again.';
    }
    return res.status(401).json({
      success: false,
      authenticated: false,
      message
    });
  }
}

/**
 * Optional Authentication Middleware.
 * Attaches user to req.user if a valid token exists, but does not block visitors.
 */
async function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token || isTokenRevoked(token)) {
    req.user = null;
    return next();
  }

  try {
    const decoded = verifyToken(token);
    const user = await findUserById(decoded.id);
    req.user = (user && user.isActive !== false) ? sanitizeUser(user) : null;
  } catch {
    req.user = null;
  }
  next();
}

module.exports = {
  extractToken,
  authenticateJWT,
  optionalAuth
};
