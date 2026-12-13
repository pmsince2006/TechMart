/**
 * TechMart — Authentication Controller
 * Demonstrates: Controller pattern, Async/Await, EventEmitter integration, HTTP Status Codes
 */

const authService = require('../services/authService');
const authEvents = require('../events/authEvents');
const { extractToken } = require('../middleware/authMiddleware');

/**
 * Handle POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    // Check if account already exists
    const existing = await authService.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in instead.'
      });
    }

    // Create user with default role 'customer'
    const newUser = await authService.createUser({
      name,
      email,
      password,
      role: 'customer' // Public registration is strictly role: customer
    });

    // Emit event for audit log
    authEvents.emit('userRegistered', {
      userId: newUser.id,
      timestamp: newUser.createdAt
    });

    // Issue signed JWT token
    const token = authService.generateToken(newUser);

    // Set secure HttpOnly cookies
    authService.setAuthCookies(res, token);

    // Emit login event
    authEvents.emit('userLoggedIn', {
      userId: newUser.id,
      timestamp: new Date().toISOString()
    });

    return res.status(201).json({
      success: true,
      authenticated: true,
      message: `Account created successfully! Welcome to TechMart, ${newUser.name}.`,
      token, // Also provided in JSON for programmatic API/Postman clients
      user: newUser
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handle POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await authService.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.'
      });
    }

    const isMatch = await authService.verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email address or password.'
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact TechMart support.'
      });
    }

    const safeUser = authService.sanitizeUser(user);
    const token = authService.generateToken(safeUser);

    authService.setAuthCookies(res, token);

    authEvents.emit('userLoggedIn', {
      userId: user.id,
      timestamp: new Date().toISOString()
    });

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${safeUser.name}!`,
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Handle GET /api/auth/me
 * Protected by authenticateJWT middleware
 */
async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    authenticated: true,
    user: req.user
  });
}

/**
 * Handle POST /api/auth/logout
 */
async function logout(req, res) {
  const token = extractToken(req);
  if (token) {
    authService.revokeToken(token);
  }
  authService.clearAuthCookies(res);
  return res.status(200).json({
    success: true,
    message: 'Signed out successfully.'
  });
}

module.exports = {
  register,
  login,
  getMe,
  logout
};
