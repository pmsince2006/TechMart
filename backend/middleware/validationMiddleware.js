/**
 * TechMart — Request Validation & Sanitization Middleware
 * Demonstrates: Server-side data integrity, input sanitization, error reporting
 */

const { validateRegistration, validateLogin } = require('../utils/validation');

/**
 * Strips HTML tags and controls characters to prevent Stored & Reflected XSS.
 * @param {string} str 
 * @returns {string}
 */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<[^>]*>/g, '') // remove HTML tags
    .replace(/[<>'"&]/g, (char) => ({
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
      '&': '&amp;'
    }[char] || char))
    .trim();
}

/**
 * Middleware: validates and sanitizes registration payloads
 */
function validateRegistrationMiddleware(req, res, next) {
  const validation = validateRegistration(req.body);
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: validation.errors[0] || 'Registration validation failed.',
      errors: validation.errors
    });
  }

  // Sanitize name and email
  req.body.name = req.body.name.trim();
  req.body.email = req.body.email.trim().toLowerCase();
  next();
}

/**
 * Middleware: validates login payloads
 */
function validateLoginMiddleware(req, res, next) {
  const validation = validateLogin(req.body);
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: validation.errors[0] || 'Login validation failed.',
      errors: validation.errors
    });
  }

  req.body.email = req.body.email.trim().toLowerCase();
  next();
}

/**
 * Middleware: validates product creation payloads
 */
function validateProductCreateMiddleware(req, res, next) {
  const { name, price, category } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Product name is required and must be at least 2 characters.');
  }

  const numericPrice = Number(price);
  if (price === undefined || price === null || isNaN(numericPrice) || numericPrice < 0) {
    errors.push('Price must be a valid non-negative number.');
  }

  if (!category || typeof category !== 'string' || category.trim().length < 2) {
    errors.push('Category is required and must be at least 2 characters.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }

  // Normalize fields
  req.body.name = sanitizeString(name);
  req.body.category = sanitizeString(category);
  req.body.price = numericPrice;
  if (req.body.subcategory) req.body.subcategory = sanitizeString(req.body.subcategory);
  if (req.body.description) req.body.description = sanitizeString(req.body.description);

  next();
}

/**
 * Middleware: validates product partial or full update payloads
 */
function validateProductUpdateMiddleware(req, res, next) {
  const errors = [];
  const { name, price, category } = req.body;

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2) {
      errors.push('Product name must be at least 2 characters.');
    } else {
      req.body.name = sanitizeString(name);
    }
  }

  if (price !== undefined) {
    const numericPrice = Number(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      errors.push('Price must be a non-negative number.');
    } else {
      req.body.price = numericPrice;
    }
  }

  if (category !== undefined) {
    if (typeof category !== 'string' || category.trim().length < 2) {
      errors.push('Category must be at least 2 characters.');
    } else {
      req.body.category = sanitizeString(category);
    }
  }

  if (req.body.description !== undefined && typeof req.body.description === 'string') {
    req.body.description = sanitizeString(req.body.description);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }

  next();
}

/**
 * Middleware: validates query parameters for product searching, sorting, and pagination
 */
function validateProductQueryMiddleware(req, res, next) {
  const { page, limit, minPrice, maxPrice, sortBy } = req.query;
  const errors = [];

  if (page !== undefined) {
    const p = parseInt(page, 10);
    if (isNaN(p) || p < 1) {
      errors.push('Query parameter "page" must be a positive integer (>= 1).');
    }
  }

  if (limit !== undefined) {
    const l = parseInt(limit, 10);
    if (isNaN(l) || l < 1 || l > 100) {
      errors.push('Query parameter "limit" must be an integer between 1 and 100.');
    }
  }

  if (minPrice !== undefined) {
    const min = Number(minPrice);
    if (isNaN(min) || min < 0) {
      errors.push('Query parameter "minPrice" must be a non-negative number.');
    }
  }

  if (maxPrice !== undefined) {
    const max = Number(maxPrice);
    if (isNaN(max) || max < 0) {
      errors.push('Query parameter "maxPrice" must be a non-negative number.');
    }
  }

  const ALLOWED_SORTS = ['price-asc', 'price-desc', 'name-asc', 'name-desc', 'rating-desc', 'featured', 'newest'];
  if (sortBy && !ALLOWED_SORTS.includes(sortBy)) {
    errors.push(`Query parameter "sortBy" must be one of: ${ALLOWED_SORTS.join(', ')}.`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors
    });
  }

  next();
}

module.exports = {
  sanitizeString,
  validateRegistrationMiddleware,
  validateLoginMiddleware,
  validateProductCreateMiddleware,
  validateProductUpdateMiddleware,
  validateProductQueryMiddleware
};
