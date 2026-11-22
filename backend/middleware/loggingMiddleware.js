/**
 * TechMart — Request Logging Middleware
 * Demonstrates: Express Middleware Lifecycle, Request Timing, next() chaining
 */

/**
 * Express middleware that logs incoming requests and their duration.
 * Calls next() to pass control to the next handler in the stack.
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  const timestamp = new Date().toISOString();
  const { method, originalUrl } = req;

  // Intercept the 'finish' event on the response stream
  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    const logPrefix = `[HTTP ${timestamp}]`;

    // Visual color/indicator based on status code
    let level = 'INFO';
    if (statusCode >= 500) level = 'ERROR';
    else if (statusCode >= 400) level = 'WARN';

    console.log(`${logPrefix} [${level}] ${method} ${originalUrl} -> ${statusCode} (${duration}ms)`);
  });

  // Proceed to next middleware/route handler in the Express lifecycle
  next();
}

module.exports = requestLogger;
