/**
 * TechMart — Centralized Error & 404 Handling Middleware
 * Demonstrates: Express Error-Handling Lifecycle (4-argument signature), Status Code Mapping
 */

const config = require('../config/environment');

/**
 * 404 Not Found Middleware.
 * Catches unhandled routes and returns either JSON or an accessible HTML page.
 */
function notFoundHandler(req, res, _next) {
  const isApi = req.originalUrl.startsWith('/api/') || req.headers.accept?.includes('application/json');

  if (isApi) {
    return res.status(404).json({
      success: false,
      message: `The requested endpoint '${req.originalUrl}' does not exist on TechMart API.`,
      statusCode: 404
    });
  }

  // HTML 404 fallback page matching existing styling
  res.status(404).send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>404 Not Found — TechMart</title>
      <link rel="stylesheet" href="/css/style.css" />
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center; padding: 60px 20px; background-color: #faf9f6; color: #111;">
      <h1 style="font-size: 2.5rem; margin-bottom: 12px; font-weight: 700; letter-spacing: -0.02em;">404 — Page Not Found</h1>
      <p style="color: #666; margin-bottom: 28px; max-width: 500px; margin-left: auto; margin-right: auto; line-height: 1.6;">
        The requested resource <code style="background: #e9e8e4; padding: 2px 6px; border-radius: 3px;">${req.originalUrl}</code> was not found on TechMart.
      </p>
      <a href="/" style="display: inline-block; padding: 12px 24px; background: #000; color: #fff; text-decoration: none; border-radius: 4px; font-weight: 500;">
        Return to Home Store
      </a>
    </body>
    </html>
  `);
}

/**
 * Centralized Error-Handling Middleware.
 * Express requires all 4 parameters (err, req, res, next) to recognize this as error middleware.
 */
function errorHandler(err, req, res, next) {
  // If response has already started streaming, delegate to default Express handler
  if (res.headersSent) {
    return next(err);
  }

  console.error(`[Central Error Handler] ${req.method} ${req.originalUrl} failed:`, err.message);

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || undefined;

  // Handle standard Express/Node parsing errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON payload provided in request body.';
  }

  // Handle Payload Too Large
  if (err.type === 'entity.too.large' || err.statusCode === 413) {
    statusCode = 413;
    message = 'Request payload too large. Maximum allowable size is 1MB.';
  }

  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded file exceeds the maximum allowed limit of 5MB.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = `Unexpected upload field '${err.field}'. Expected 'image'.`;
    }
  }

  // Handle JWT errors passed along
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token signature.';
  }

  const responseBody = {
    success: false,
    message,
    statusCode
  };

  if (errors) {
    responseBody.errors = errors;
  }

  // Include stack trace only in non-production debugging
  if (!config.isProduction && statusCode === 500) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
}

module.exports = {
  notFoundHandler,
  errorHandler
};
