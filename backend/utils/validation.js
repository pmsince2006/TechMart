/**
 * TechMart — Server-Side Validation Utilities
 * Syllabus demonstration: JavaScript ES6, Regular Expressions, Data Integrity
 */

// Email regex according to HTML5 and RFC 5322 pragmatic specification
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/**
 * Validates a person's full name.
 * @param {string} name 
 * @returns {{ isValid: boolean, message?: string }}
 */
function validateName(name) {
  if (typeof name !== 'string') {
    return { isValid: false, message: 'Name must be a valid text string.' };
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { isValid: false, message: 'Full name must be at least 2 characters long.' };
  }
  if (trimmed.length > 80) {
    return { isValid: false, message: 'Full name must not exceed 80 characters.' };
  }
  return { isValid: true };
}

/**
 * Validates an email address format and length.
 * @param {string} email 
 * @returns {{ isValid: boolean, message?: string }}
 */
function validateEmail(email) {
  if (typeof email !== 'string') {
    return { isValid: false, message: 'Email address must be a valid string.' };
  }
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return { isValid: false, message: 'Email address is required.' };
  }
  if (trimmed.length > 254) {
    return { isValid: false, message: 'Email address exceeds maximum allowable length (254 characters).' };
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return { isValid: false, message: 'Please provide a valid email format (e.g., user@example.com).' };
  }
  return { isValid: true };
}

/**
 * Validates password criteria.
 * @param {string} password 
 * @returns {{ isValid: boolean, message?: string }}
 */
function validatePassword(password) {
  if (typeof password !== 'string') {
    return { isValid: false, message: 'Password must be a text string.' };
  }
  if (password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { isValid: false, message: 'Password must not exceed 128 characters.' };
  }
  return { isValid: true };
}

/**
 * Comprehensive registration validator.
 * @param {object} body 
 * @returns {{ isValid: boolean, errors: string[] }}
 */
function validateRegistration(body) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    return { isValid: false, errors: ['Request payload must be a JSON object.'] };
  }

  const nameCheck = validateName(body.name);
  if (!nameCheck.isValid) errors.push(nameCheck.message);

  const emailCheck = validateEmail(body.email);
  if (!emailCheck.isValid) errors.push(emailCheck.message);

  const passCheck = validatePassword(body.password);
  if (!passCheck.isValid) errors.push(passCheck.message);

  if (body.confirmPassword !== undefined && body.password !== body.confirmPassword) {
    errors.push('Passwords do not match.');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Comprehensive login credentials validator.
 * @param {object} body 
 * @returns {{ isValid: boolean, errors: string[] }}
 */
function validateLogin(body) {
  const errors = [];
  if (!body || typeof body !== 'object') {
    return { isValid: false, errors: ['Request payload must be a JSON object.'] };
  }

  if (typeof body.email !== 'string' || body.email.trim().length === 0) {
    errors.push('Email address is required.');
  }

  if (typeof body.password !== 'string' || body.password.length === 0) {
    errors.push('Password is required.');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  validateName,
  validateEmail,
  validatePassword,
  validateRegistration,
  validateLogin
};
