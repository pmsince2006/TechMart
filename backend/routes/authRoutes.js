/**
 * TechMart — Authentication Routes Controller
 * Syllabus demonstration: Asynchronous File Operations, bcrypt hashing, EventEmitter, HTTP statuses
 */

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { validateRegistration, validateLogin } = require('../utils/validation');
const authEvents = require('../events/authEvents');

const USERS_FILE_PATH = path.join(__dirname, '..', 'data', 'users.json');

// In-memory active session store: token -> { userId, email, name, createdAt, expiresAt }
const activeSessions = new Map();

// Concurrency mutex lock to prevent simultaneous writes corrupting users.json
let writeQueue = Promise.resolve();
function synchronizedWrite(writeOperation) {
  writeQueue = writeQueue.then(writeOperation).catch(err => {
    console.error('[Storage Error] Synchronized write failed:', err);
    throw err;
  });
  return writeQueue;
}

/**
 * Safely loads user records from JSON file.
 * Handles missing file by initializing it, and guards against malformed JSON without data loss.
 * @returns {Promise<Array>}
 */
async function loadUsers() {
  try {
    const raw = await fs.readFile(USERS_FILE_PATH, 'utf8');
    const trimmed = raw.trim();
    if (!trimmed) return [];
    return JSON.parse(trimmed);
  } catch (err) {
    if (err.code === 'ENOENT') {
      // File does not exist yet; initialize empty array
      await fs.writeFile(USERS_FILE_PATH, '[]\n', 'utf8');
      return [];
    }
    console.error('[Storage Error] Failed to read or parse users.json:', err.message);
    throw new Error('Database read failure');
  }
}

/**
 * Safely saves user records into JSON file using synchronized file writing.
 * @param {Array} users 
 */
async function saveUsers(users) {
  return synchronizedWrite(async () => {
    const tempFile = USERS_FILE_PATH + '.tmp';
    const jsonString = JSON.stringify(users, null, 2) + '\n';
    // Write to temporary file first, then atomically rename to prevent corruption
    await fs.writeFile(tempFile, jsonString, 'utf8');
    await fs.rename(tempFile, USERS_FILE_PATH);
  });
}

/**
 * Helper to parse cookies from request header.
 * @param {object} req 
 * @returns {object}
 */
function parseCookies(req) {
  const list = {};
  const rc = req.headers.cookie;
  if (rc) {
    rc.split(';').forEach(cookie => {
      const parts = cookie.split('=');
      const key = parts.shift().trim();
      const val = decodeURIComponent(parts.join('='));
      list[key] = val;
    });
  }
  return list;
}

/**
 * Handle POST /api/auth/register
 */
async function handleRegister(req, res, body, sendJSON) {
  // 1. Server-side validation
  const validation = validateRegistration(body);
  if (!validation.isValid) {
    return sendJSON(res, 400, {
      success: false,
      message: validation.errors[0] || 'Invalid registration input.',
      errors: validation.errors
    });
  }

  const normalizedEmail = body.email.trim().toLowerCase();
  const trimmedName = body.name.trim();

  try {
    // 2. Read users and check for duplicate email (case-insensitive)
    const users = await loadUsers();
    const existing = users.find(u => u.email.toLowerCase() === normalizedEmail);

    if (existing) {
      return sendJSON(res, 409, {
        success: false,
        message: 'An account with this email address already exists. Please sign in instead.'
      });
    }

    // 3. Hash password using bcryptjs with 10 salt rounds
    const passwordHash = await bcrypt.hash(body.password, 10);

    // 4. Construct user record (Never include plain password!)
    const newUser = {
      id: 'usr_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7),
      name: trimmedName,
      email: normalizedEmail,
      passwordHash: passwordHash,
      createdAt: new Date().toISOString()
    };

    // 5. Save atomically
    users.push(newUser);
    await saveUsers(users);

    // 6. Emit EventEmitter event after successful persistence
    authEvents.emit('userRegistered', {
      userId: newUser.id,
      timestamp: newUser.createdAt
    });

    // 7. Establish genuine authenticated session on registration
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24-hour expiration

    activeSessions.set(sessionToken, {
      userId: newUser.id,
      name: newUser.name,
      email: newUser.email,
      createdAt: newUser.createdAt,
      expiresAt: expiresAt
    });

    // Set secure HttpOnly cookie
    const cookieHeader = `techmart_session=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`;
    res.setHeader('Set-Cookie', cookieHeader);

    // Emit userLoggedIn event
    authEvents.emit('userLoggedIn', {
      userId: newUser.id,
      timestamp: new Date().toISOString()
    });

    // 8. Return 201 Created with authenticated session & user object
    return sendJSON(res, 201, {
      success: true,
      authenticated: true,
      message: `Account created successfully! Welcome to TechMart, ${newUser.name}.`,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        createdAt: newUser.createdAt
      }
    });

  } catch (err) {
    console.error('[Auth Error] Registration error:', err);
    return sendJSON(res, 500, {
      success: false,
      message: 'An unexpected server error occurred. Please try again later.'
    });
  }
}

/**
 * Handle POST /api/auth/login
 */
async function handleLogin(req, res, body, sendJSON) {
  // 1. Server-side validation
  const validation = validateLogin(body);
  if (!validation.isValid) {
    return sendJSON(res, 400, {
      success: false,
      message: validation.errors[0] || 'Email and password are required.',
      errors: validation.errors
    });
  }

  const normalizedEmail = body.email.trim().toLowerCase();

  try {
    // 2. Locate account by normalized email
    const users = await loadUsers();
    const user = users.find(u => u.email.toLowerCase() === normalizedEmail);

    // 3. Generic error for non-existent user (security best-practice: avoid user enumeration)
    if (!user) {
      return sendJSON(res, 401, {
        success: false,
        message: 'Invalid email address or password.'
      });
    }

    // 4. Verify password hash using bcrypt
    const isMatch = await bcrypt.compare(body.password, user.passwordHash);
    if (!isMatch) {
      return sendJSON(res, 401, {
        success: false,
        message: 'Invalid email address or password.'
      });
    }

    // 5. Issue secure cryptographically random session token
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24-hour expiration

    activeSessions.set(sessionToken, {
      userId: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      expiresAt: expiresAt
    });

    // Set secure HttpOnly cookie
    const cookieHeader = `techmart_session=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`;
    res.setHeader('Set-Cookie', cookieHeader);

    // 6. Emit EventEmitter event
    authEvents.emit('userLoggedIn', {
      userId: user.id,
      timestamp: new Date().toISOString()
    });

    // 7. Return 200 OK without sensitive fields
    return sendJSON(res, 200, {
      success: true,
      message: `Welcome back, ${user.name}!`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt
      }
    });

  } catch (err) {
    console.error('[Auth Error] Login error:', err);
    return sendJSON(res, 500, {
      success: false,
      message: 'An unexpected server error occurred during authentication.'
    });
  }
}

/**
 * Handle GET /api/auth/me
 */
function handleMe(req, res, sendJSON) {
  const cookies = parseCookies(req);
  const token = cookies.techmart_session;

  if (!token || !activeSessions.has(token)) {
    return sendJSON(res, 401, {
      success: false,
      authenticated: false,
      message: 'No active authenticated session.'
    });
  }

  const session = activeSessions.get(token);
  if (session.expiresAt && session.expiresAt < new Date()) {
    activeSessions.delete(token);
    return sendJSON(res, 401, {
      success: false,
      authenticated: false,
      message: 'Session expired. Please sign in again.'
    });
  }

  return sendJSON(res, 200, {
    success: true,
    authenticated: true,
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      createdAt: session.createdAt
    }
  });
}

/**
 * Handle POST /api/auth/logout
 */
function handleLogout(req, res, sendJSON) {
  const cookies = parseCookies(req);
  const token = cookies.techmart_session;

  if (token) {
    activeSessions.delete(token);
  }

  // Clear cookie
  res.setHeader('Set-Cookie', 'techmart_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');

  return sendJSON(res, 200, {
    success: true,
    message: 'Signed out successfully.'
  });
}

module.exports = {
  handleRegister,
  handleLogin,
  handleMe,
  handleLogout
};
