# TechMart (Sable) — Backend Engineering Viva Preparation Guide

This guide provides concise, academically precise answers to key viva and oral evaluation questions based on the architecture implemented in the TechMart project.

---

## 1. Architecture & Framework Questions

### Q1: Why migrate from a vanilla Node.js HTTP server to Express.js?
**Answer**:
A vanilla Node.js HTTP server requires manual routing trees, manual query string parsing, custom stream chunk accumulation for JSON body decoding, manual header setting, and ad-hoc error handling. **Express.js** provides a standard **Middleware Pipeline**, modular routing via `express.Router()`, robust content-negotiation, built-in static asset serving, and standardized centralized error handling `(err, req, res, next)`.
- *Project Reference*: [`backend/server.js`](file:///d:/SEM5/BT/Sable/backend/server.js) demonstrates encapsulating an Express application inside `http.createServer(app)`.

### Q2: What is the Express Middleware Lifecycle and what does `next()` do?
**Answer**:
An Express application is essentially a sequential chain of middleware functions. Each middleware has access to `req`, `res`, and `next`. When a middleware completes its work (e.g. logging a request or parsing cookies), calling `next()` passes execution to the next handler in the stack. If a middleware does not call `next()` and does not send a response, the request hangs. If an error is passed to `next(err)`, Express skips all remaining regular middleware and directly invokes the **centralized error-handling middleware**.
- *Project Reference*: [`backend/middleware/loggingMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/loggingMiddleware.js) demonstrates timing requests and invoking `next()`.

### Q3: How is centralized error handling structured in Express?
**Answer**:
Express identifies error-handling middleware strictly by its **4-argument function signature**: `(err, req, res, next)`. If an argument is omitted, Express treats it as a standard middleware. Our centralized error handler inspects the error type (e.g. `SyntaxError` for malformed JSON, `MulterError` for file limits, or `ValidationError`), sets the appropriate HTTP status code (400, 401, 403, 404, 413, 500), and returns a uniform JSON response while suppressing internal stack traces in production.
- *Project Reference*: [`backend/middleware/errorMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/errorMiddleware.js#L42-L105).

---

## 2. Authentication, Security & Authorization Questions

### Q4: What is the difference between a Random Session Token and a JSON Web Token (JWT)?
**Answer**:
- **Random Session Token (Stateful)**: The server generates random cryptographic bytes and must store them in an active session database or memory map (`Map`). On every incoming request, the server must query storage to look up which user owns that token. If the server restarts or multiple instances run without a shared Redis store, active sessions are lost.
- **JSON Web Token (Stateless)**: A JWT is a cryptographically signed string comprising three Base64URL-encoded parts: `Header.Payload.Signature`. The payload carries verified user claims (`id`, `email`, `role`). The server verifies the token's mathematical signature using a private secret (`JWT_SECRET`) without needing to query a session store on every request.
- *Project Reference*: [`backend/services/authService.js`](file:///d:/SEM5/BT/Sable/backend/services/authService.js#L95-L135).

### Q5: What security flags are configured on the authentication cookie, and why?
**Answer**:
The JWT is stored in an **HttpOnly cookie** (`techmart_token`):
1. **`HttpOnly`**: Prevents client-side JavaScript (`document.cookie`) from accessing the token, providing robust defense against Cross-Site Scripting (XSS) token theft.
2. **`SameSite=Lax`**: Instructs browsers not to send the cookie on cross-site subrequests (such as malicious image embeds), mitigating Cross-Site Request Forgery (CSRF).
3. **`Secure`**: When `NODE_ENV=production`, ensures cookies are transmitted strictly over encrypted HTTPS channels.
4. **`Path=/`**: Ensures the authentication token is available across all store routes.
- *Project Reference*: [`backend/services/authService.js`](file:///d:/SEM5/BT/Sable/backend/services/authService.js#L145-L180).

### Q6: Why do we use `bcrypt` for password hashing instead of SHA-256 or MD5?
**Answer**:
SHA-256 and MD5 are general-purpose cryptographic hash functions designed to be extremely fast. Because of their speed, attackers can compute billions of hashes per second using GPUs and rainbow tables. **`bcrypt`** is an adaptive, one-way cryptographic key derivation function that includes:
1. **Automatic Salting**: Generates a random salt for every user, ensuring two identical passwords result in completely different hashes (defeats rainbow tables).
2. **Work Factor (Cost Parameter)**: In our application, 10 salt rounds ($2^{10} = 1024$ iterations) introduce deliberate computational cost, making brute-force dictionary attacks infeasible.
- *Project Reference*: [`backend/services/authService.js`](file:///d:/SEM5/BT/Sable/backend/services/authService.js#L65-L85).

### Q7: What is the difference between Authentication and Authorization?
**Answer**:
- **Authentication (401 Unauthorized)**: Answers *"Who are you?"* Verifies user identity via credentials (email/password) or token signature. Handled by `authenticateJWT` middleware.
- **Authorization (403 Forbidden)**: Answers *"Do you have permission to do this?"* Verifies whether an authenticated user has the necessary role or privilege. Handled by `authorizeRoles('admin')` middleware.
- *Project Reference*: [`backend/middleware/authMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/authMiddleware.js) vs [`backend/middleware/roleMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/roleMiddleware.js).

---

## 3. Node.js Core Modules & Data Integrity Questions

### Q8: How does the application demonstrate Node.js Streams?
**Answer**:
A stream is an abstract interface for working with streaming data in Node.js. Instead of reading an entire large file into RAM with `fs.readFile()` (which can exhaust server memory), `fs.createReadStream()` reads file chunks sequentially and pipes them directly to the HTTP writable response stream with `.pipe(res)`.
- *Project Reference*: [`backend/routes/coreDemoRoutes.js`](file:///d:/SEM5/BT/Sable/backend/routes/coreDemoRoutes.js#L18-L45) (`GET /api/demo/stream-products`).

### Q9: How are atomic file operations implemented, and why are they critical?
**Answer**:
Writing directly to a production JSON file with `fs.writeFile` risks permanent data corruption if the Node process crashes or power fails during a write operation. Our **atomic file utility**:
1. Serializes concurrent writes using an asynchronous Promise queue (`synchronizedWrite`).
2. Writes the full JSON string to a unique temporary file: `${filePath}.tmp.<timestamp>.<rand>`.
3. Calls `fs.rename()`, which is an atomic filesystem operation on POSIX and NTFS systems. The file is either replaced completely or remains intact.
- *Project Reference*: [`backend/utils/fileUtils.js`](file:///d:/SEM5/BT/Sable/backend/utils/fileUtils.js#L45-L70).

### Q10: How does the application prevent Path Traversal attacks?
**Answer**:
When files are uploaded or deleted by filename, a malicious user could attempt to supply filenames like `../../etc/passwd` or `../../backend/data/users.json`. Our storage service uses `path.basename()` to strip directory prefixes, resolves the path using `path.resolve()`, and verifies with `resolvedPath.startsWith(allowedDir)` before performing any filesystem operation.
- *Project Reference*: [`backend/services/storageService.js`](file:///d:/SEM5/BT/Sable/backend/services/storageService.js#L30-L55).

### Q11: How does EventEmitter decouple business logic in the backend?
**Answer**:
`EventEmitter` implements the **Observer pattern**. When a user registers or an admin modifies a product, the controller emits an event (`authEvents.emit('userRegistered', data)`). Separate listeners handle audit logging or notifications asynchronously without cluttering the HTTP request/response logic or exposing sensitive passwords.
- *Project Reference*: [`backend/events/authEvents.js`](file:///d:/SEM5/BT/Sable/backend/events/authEvents.js), [`backend/events/productEvents.js`](file:///d:/SEM5/BT/Sable/backend/events/productEvents.js).

---

## 4. REST API & Multer Questions

### Q12: What HTTP status codes are used across the TechMart API?
**Answer**:
- `200 OK`: Successful retrieval, update, or deletion.
- `201 Created`: Resource successfully created (User registration, Product creation).
- `204 No Content`: Successful preflight CORS options.
- `400 Bad Request`: Validation failure, bad JSON syntax, or unsupported file type.
- `401 Unauthorized`: Missing, expired, or invalid authentication token.
- `403 Forbidden`: Authenticated user lacks necessary role permissions (Customer attempting admin actions).
- `404 Not Found`: Target product, file, or route does not exist.
- `405 Method Not Allowed`: Incorrect HTTP verb on endpoint (e.g. GET on `/api/auth/register`).
- `409 Conflict`: Duplicate unique resource (Email already registered).
- `413 Payload Too Large`: Request body exceeds 1MB limit.
- `500 Internal Server Error`: Unhandled server exception.

### Q13: How does Multer handle file uploads, and how is it secured?
**Answer**:
Multer is Express middleware for handling `multipart/form-data`. We secure file uploads by:
1. **Disk Storage**: Storing files in `backend/uploads/` with generated collision-resistant names: `prod-img-<timestamp>-<randomHex>.<ext>`.
2. **File Filter**: Whitelisting allowed MIME types (`image/jpeg`, `image/png`, `image/webp`, `image/gif`) and extensions.
3. **File Size Limit**: Limiting files to a maximum of 5MB via Multer limits.
4. **Role Restriction**: Requiring `authenticateJWT` and `authorizeRoles('admin')`.
- *Project Reference*: [`backend/middleware/uploadMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/uploadMiddleware.js).

### Q14: How was test safety guaranteed without corrupting the production database?
**Answer**:
The original test script reset `backend/data/users.json` to `[]`. To fix this, we implemented **Fixture Isolation**:
1. `backend/config/environment.js` uses dynamic getters for `usersFile` and `productsFile`.
2. The test suite sets `process.env.USERS_FILE = test/fixtures/users.test.json` and `process.env.PRODUCTS_FILE = test/fixtures/products.test.json`.
3. Tests run in complete isolation on a dedicated test port (4001).
4. Upon test completion, test fixtures are discarded, ensuring `backend/data/users.json` and existing user records are never mutated or deleted.
- *Project Reference*: [`test/helpers.js`](file:///d:/SEM5/BT/Sable/test/helpers.js), [`test/runAllTests.js`](file:///d:/SEM5/BT/Sable/test/runAllTests.js).
