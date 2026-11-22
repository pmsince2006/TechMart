# TechMart (Sable) — Backend Engineering Syllabus Coverage Report

This document provides a comprehensive mapping of the **Backend Engineering / Web Development Syllabus** against the implemented code in the **TechMart (Sable)** e-commerce platform.

---

## 1. Syllabus Topic Coverage Matrix

| # | Syllabus Area / Topic | Implementation Status | Primary Implementation File | Live Demonstration & Evaluation Procedure |
|---|---|---|---|---|
| **1** | **Node.js Core: HTTP Module** | **Fully Implemented** | [`backend/server.js`](file:///d:/SEM5/BT/Sable/backend/server.js) | Server is instantiated via `http.createServer(app)`. Handles port binding, connection keep-alive, headers, status codes, and graceful server teardown (`SIGINT`/`SIGTERM`). |
| **2** | **Node.js Core: File System (`fs` & `fs.promises`)** | **Fully Implemented** | [`backend/utils/fileUtils.js`](file:///d:/SEM5/BT/Sable/backend/utils/fileUtils.js) | Demonstrates non-blocking file I/O, asynchronous directory traversal, and atomic file writes using temporary swap files (`.tmp`) and `fs.rename` protected by an asynchronous concurrency mutex queue. |
| **3** | **Node.js Core: Path Module** | **Fully Implemented** | [`backend/config/environment.js`](file:///d:/SEM5/BT/Sable/backend/config/environment.js), [`backend/services/storageService.js`](file:///d:/SEM5/BT/Sable/backend/services/storageService.js) | Cross-platform path resolution with `path.join()`, `path.resolve()`, `path.extname()`, `path.basename()`. Demonstrates path traversal defense preventing arbitrary file access. |
| **4** | **Node.js Core: Streams** | **Fully Implemented** | [`backend/routes/coreDemoRoutes.js`](file:///d:/SEM5/BT/Sable/backend/routes/coreDemoRoutes.js#L18-L45) | `GET /api/demo/stream-products` streams the product database directly to the HTTP client using `fs.createReadStream(filePath).pipe(res)`, avoiding high memory buffers. |
| **5** | **Node.js Core: Buffers** | **Fully Implemented** | [`backend/routes/coreDemoRoutes.js`](file:///d:/SEM5/BT/Sable/backend/routes/coreDemoRoutes.js#L47-L70), [`test/helpers.js`](file:///d:/SEM5/BT/Sable/test/helpers.js#L70-L125) | Demonstrates binary allocations with `Buffer.alloc(16)`, `Buffer.from(text, 'utf8')`, measuring byte length vs character length, and converting between Hex and Base64 encodings. |
| **6** | **Node.js Core: Events & EventEmitter** | **Fully Implemented** | [`backend/events/authEvents.js`](file:///d:/SEM5/BT/Sable/backend/events/authEvents.js), [`backend/events/productEvents.js`](file:///d:/SEM5/BT/Sable/backend/events/productEvents.js) | Custom classes extending `EventEmitter`. Emits decoupled business audit events: `userRegistered`, `userLoggedIn`, `productCreated`, `productUpdated`, `productDeleted`, `productImageUploaded`. |
| **7** | **Node.js Core: Crypto** | **Fully Implemented** | [`backend/routes/coreDemoRoutes.js`](file:///d:/SEM5/BT/Sable/backend/routes/coreDemoRoutes.js#L72-L95), [`backend/middleware/uploadMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/uploadMiddleware.js#L18) | Generates cryptographically secure random bytes via `crypto.randomBytes(16)`, RFC4122 UUIDs with `crypto.randomUUID()`, and SHA-256 cryptographic digests. |
| **8** | **Express.js Architecture & Setup** | **Fully Implemented** | [`backend/server.js`](file:///d:/SEM5/BT/Sable/backend/server.js), [`backend/config/environment.js`](file:///d:/SEM5/BT/Sable/backend/config/environment.js) | Express 5 application setup, clean directory structuring into config, controllers, middleware, routes, services, events, and utils. |
| **9** | **Express Modular Routing** | **Fully Implemented** | [`backend/routes/authRoutes.js`](file:///d:/SEM5/BT/Sable/backend/routes/authRoutes.js), [`backend/routes/productRoutes.js`](file:///d:/SEM5/BT/Sable/backend/routes/productRoutes.js) | Separation of routes with `express.Router()`. Uses route chaining (`router.route('/...')`) and strict HTTP method restrictions. |
| **10** | **Express Middleware Lifecycle & `next()`** | **Fully Implemented** | [`backend/middleware/loggingMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/loggingMiddleware.js) | Demonstrates request interceptor pattern, timing calculation on `res.on('finish')`, passing control to downstream handlers with `next()`. |
| **11** | **Static File Serving & Page Aliasing** | **Fully Implemented** | [`backend/server.js`](file:///d:/SEM5/BT/Sable/backend/server.js#L68-L98) | Serves the preserved frontend vanilla directory using `express.static()`. Preserves clean URLs: `/`, `/clothing`, `/login`, `/register`. Sets explicit MIME types. |
| **12** | **Centralized Error & 404 Handling** | **Fully Implemented** | [`backend/middleware/errorMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/errorMiddleware.js) | Differentiates between API routes (uniform JSON errors) and web pages (styled HTML 404). Central error handler with 4 parameters `(err, req, res, next)` capturing syntax errors, payload limits, and Multer errors. |
| **13** | **Password Security with bcrypt** | **Fully Implemented** | [`backend/services/authService.js`](file:///d:/SEM5/BT/Sable/backend/services/authService.js#L65-L95) | Salts and hashes passwords with `bcryptjs` using 10 cost rounds. Raw passwords are never persisted, logged, or returned in API responses. |
| **14** | **JWT Authentication** | **Fully Implemented** | [`backend/services/authService.js`](file:///d:/SEM5/BT/Sable/backend/services/authService.js#L97-L140), [`backend/middleware/authMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/authMiddleware.js) | Generates signed tokens containing claims (`id`, `email`, `name`, `role`). Verified on protected routes. Supports in-memory revocation blocklist upon logout. |
| **15** | **Secure Cookie Management** | **Fully Implemented** | [`backend/services/authService.js`](file:///d:/SEM5/BT/Sable/backend/services/authService.js#L155-L185) | Issues JWTs inside `HttpOnly; SameSite=Lax; Path=/` cookies. Cookies are unreadable by client JavaScript (XSS mitigation) and cleared upon sign out. |
| **16** | **Role-Based Authorization (RBAC)** | **Fully Implemented** | [`backend/middleware/roleMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/roleMiddleware.js), [`backend/utils/seedAdmin.js`](file:///d:/SEM5/BT/Sable/backend/utils/seedAdmin.js) | Distinguishes `customer` and `admin` roles. Customer accounts cannot create, update, or delete products (returns 403 Forbidden). Dedicated CLI utility for seeding and promoting admin accounts. |
| **17** | **Product REST API (Full CRUD)** | **Fully Implemented** | [`backend/controllers/productController.js`](file:///d:/SEM5/BT/Sable/backend/controllers/productController.js), [`backend/services/productService.js`](file:///d:/SEM5/BT/Sable/backend/services/productService.js) | REST collection & resource endpoints: `GET /api/products`, `GET :id`, `POST` (admin), `PUT :id` (admin), `PATCH :id` (admin), `DELETE :id` (admin), `GET /api/categories`, `GET /api/clothing`. |
| **18** | **Search, Filtering, Sorting & Pagination** | **Fully Implemented** | [`backend/services/productService.js`](file:///d:/SEM5/BT/Sable/backend/services/productService.js#L85-L175) | Multi-criteria query engine: case-insensitive search (`search`), category filter (`category`), price bounds (`minPrice`, `maxPrice`), sorting (`price-asc`, `price-desc`, `name-asc`, `rating-desc`), and pagination envelope (`page`, `limit`). |
| **19** | **Multer File Upload & Validation** | **Fully Implemented** | [`backend/middleware/uploadMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/uploadMiddleware.js), [`backend/services/storageService.js`](file:///d:/SEM5/BT/Sable/backend/services/storageService.js) | Multipart image uploads to `backend/uploads/`. Enforces 5MB size limit, validates MIME types and file extensions (JPEG, PNG, WebP, GIF), attaches generated URLs to products, and safely serves images via static routing. |
| **20** | **Server-Side Input Validation & Sanitization** | **Fully Implemented** | [`backend/middleware/validationMiddleware.js`](file:///d:/SEM5/BT/Sable/backend/middleware/validationMiddleware.js) | Validates registration, login, product mutations, and query parameters. Sanitizes user strings by stripping HTML tags and escaping special characters to guard against Stored and Reflected XSS. |
| **21** | **Automated Testing & Isolated Fixtures** | **Fully Implemented** | [`test/runAllTests.js`](file:///d:/SEM5/BT/Sable/test/runAllTests.js), [`test/auth.test.js`](file:///d:/SEM5/BT/Sable/test/auth.test.js), [`test/rbac.test.js`](file:///d:/SEM5/BT/Sable/test/rbac.test.js), [`test/products.test.js`](file:///d:/SEM5/BT/Sable/test/products.test.js), [`test/upload.test.js`](file:///d:/SEM5/BT/Sable/test/upload.test.js) | 70 automated assertions executing across isolated fixtures (`users.test.json`, `products.test.json`). Zero data loss guarantee: production `backend/data/users.json` is never overwritten during tests. |
| **22** | **Code Quality & Linting** | **Fully Implemented** | [`eslint.config.js`](file:///d:/SEM5/BT/Sable/eslint.config.js), [`.eslintrc.json`](file:///d:/SEM5/BT/Sable/.eslintrc.json) | Clean ESLint flat configuration enforcing ES2022 standards. Zero lint errors or warnings across entire backend and test codebase. |
| **23** | **API Documentation & Postman Collection** | **Fully Implemented** | [`postman/TechMart_API.postman_collection.json`](file:///d:/SEM5/BT/Sable/postman/TechMart_API.postman_collection.json) | Ready-to-import Postman collection with organized folders, environment variables, authentication scripts, and positive/negative test cases. |

---

## 2. Step-by-Step Demonstration Script for Examiner Viva

### Step 1: Start the Production Server
```bash
npm start
```
*Observe*: Express application boots on port 3000, initializes middleware, binds to `http.createServer(app)`, and logs active API routes.

### Step 2: Run the 70-Assertion Master Test Suite
```bash
npm test
```
*Observe*: Runs all 5 test suites (Auth, RBAC, Product CRUD, Multer Upload, Static/Core Modules). All 70 assertions pass with 100% success rate, using isolated fixtures.

### Step 3: Run the Legacy Auth Test Suite
```bash
npm run test:auth
```
*Observe*: Verifies 34 baseline assertions on port 3999 without corrupting `backend/data/users.json`.

### Step 4: Verify ESLint Quality
```bash
npm run lint
```
*Observe*: Zero errors, zero warnings.

### Step 5: Demonstrate Node.js Core Modules in Browser / Terminal
- **Streams**: Open `http://localhost:3000/api/demo/stream-products` — Notice JSON streamed via `fs.createReadStream().pipe(res)`.
- **Buffers**: Open `http://localhost:3000/api/demo/buffer-demo` — Observe byte length, Hex, and Base64 representations.
- **Crypto**: Open `http://localhost:3000/api/demo/crypto-demo` — Observe secure random bytes, UUIDv4, and SHA-256 digest.
- **EventEmitter**: Check server console to view real-time decoupled event audit logs (`[Event: userLoggedIn]`, `[Event: productCreated]`).

### Step 6: Demonstrate Role-Based Access Control
1. Sign in as Customer: Attempt `POST /api/products` -> **403 Forbidden**.
2. Sign in as Admin (`admin@techmart.in` / `AdminSecurePassword123!`): Attempt `POST /api/products` -> **201 Created**.
