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
 * Validates optional warehouseInventory array payload on product create/update
 */
function validateWarehouseInventoryArray(warehouseInventory, errors) {
  if (warehouseInventory === undefined) return;
  if (!Array.isArray(warehouseInventory)) {
    errors.push('warehouseInventory must be an array of { warehouseId, available } objects.');
    return;
  }
  const seen = new Set();
  for (const entry of warehouseInventory) {
    if (!entry || typeof entry.warehouseId !== 'string' || !entry.warehouseId.trim()) {
      errors.push('Each warehouseInventory entry must specify a valid warehouseId.');
      break;
    }
    const whId = entry.warehouseId.trim();
    if (seen.has(whId)) {
      errors.push(`Duplicate warehouseId '${whId}' in warehouseInventory.`);
      break;
    }
    seen.add(whId);
    const avail = Number(entry.available);
    if (isNaN(avail) || avail < 0 || !Number.isInteger(avail)) {
      errors.push(`Inventory available quantity for '${whId}' must be a non-negative integer.`);
      break;
    }
  }
}

/**
 * Validates optional catalogType, apparel fields, numeric prices, ratings and warehouse inventory
 */
function validateOptionalProductFields(body, errors, isCreate = false) {
  if (body.originalPrice !== undefined && body.originalPrice !== null && body.originalPrice !== '') {
    const orig = Number(body.originalPrice);
    if (isNaN(orig) || orig < 0) {
      errors.push('Original price must be a non-negative number.');
    } else {
      body.originalPrice = orig;
    }
  }

  if (body.rating !== undefined && body.rating !== null && body.rating !== '') {
    const r = Number(body.rating);
    if (isNaN(r) || r < 0 || r > 5) {
      errors.push('Rating must be a number between 0 and 5.');
    } else {
      body.rating = r;
    }
  }

  if (body.reviewsCount !== undefined && body.reviewsCount !== null && body.reviewsCount !== '') {
    const rc = Number(body.reviewsCount);
    if (isNaN(rc) || rc < 0 || !Number.isInteger(rc)) {
      errors.push('Reviews count must be a non-negative integer.');
    } else {
      body.reviewsCount = rc;
    }
  }

  if (body.catalogType !== undefined) {
    if (!['main', 'clothing'].includes(body.catalogType)) {
      errors.push('catalogType must be either "main" or "clothing".');
    }
  }

  const effectiveCatalogType = body.catalogType || (isCreate ? 'main' : undefined);
  if (effectiveCatalogType === 'clothing') {
    if (body.department !== undefined && body.department !== null && body.department !== '') {
      if (!['Men', 'Women', 'Unisex'].includes(body.department)) {
        errors.push('Department must be Men, Women, or Unisex.');
      }
    }
    if (body.sizes !== undefined) {
      if (!Array.isArray(body.sizes)) {
        errors.push('Clothing sizes must be an array of size strings.');
      } else {
        body.sizes = body.sizes.map((s) => sanitizeString(String(s))).filter(Boolean);
      }
    }
  }

  if (body.discount !== undefined && body.discount !== null) {
    body.discount = typeof body.discount === 'string' ? sanitizeString(body.discount) : String(body.discount);
    if (body.discount === '') body.discount = null;
  }

  if (body.badge !== undefined && body.badge !== null) {
    body.badge = typeof body.badge === 'string' ? sanitizeString(body.badge) : String(body.badge);
    if (body.badge === '') body.badge = null;
  }

  if (body.image !== undefined && typeof body.image === 'string') {
    body.image = body.image.trim();
  }
}

/**
 * Middleware: validates product creation payloads
 */
function validateProductCreateMiddleware(req, res, next) {
  const { name, price, category, warehouseInventory } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Product name is required and must be at least 2 characters.');
  }

  const numericPrice = Number(price);
  if (price === undefined || price === null || price === '' || isNaN(numericPrice) || numericPrice < 0) {
    errors.push('Price must be a valid non-negative number.');
  }

  if (!category || typeof category !== 'string' || category.trim().length < 2) {
    errors.push('Category is required and must be at least 2 characters.');
  }

  validateWarehouseInventoryArray(warehouseInventory, errors);
  validateOptionalProductFields(req.body, errors, true);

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
  if (req.body.subcategory !== undefined && typeof req.body.subcategory === 'string') {
    req.body.subcategory = sanitizeString(req.body.subcategory);
  }

  validateWarehouseInventoryArray(req.body.warehouseInventory, errors);
  validateOptionalProductFields(req.body, errors, false);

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
  const { page, limit, minPrice, maxPrice, sortBy, catalogType } = req.query;
  const errors = [];

  if (catalogType !== undefined && !['main', 'clothing', 'all'].includes(catalogType)) {
    errors.push('Query parameter "catalogType" must be one of: main, clothing, all.');
  }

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
