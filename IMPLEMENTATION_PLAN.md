# TechMart (Sable) — Backend Syllabus Implementation & Migration Plan

## 1. Executive Summary & Audit

This document outlines the systematic, verified architectural upgrade of the **TechMart (Sable)** e-commerce backend from a vanilla Node.js HTTP server to a production-grade, syllabus-complete **Express.js** application.

All upgrades strictly adhere to the project constraints:
- **Zero Frontend Degradation**: The existing vanilla HTML/CSS/JS frontend (Landing page, Clothing catalogue, Login, Register, Header auth sync, Cart, Wishlist, LocalStorage) will remain 100% functional.
- **Data Integrity**: Existing user records and product datasets are preserved. No destructive operations against `backend/data/users.json`.
- **Academic Rigor**: Concrete demonstrations of Node.js core modules (`http`, `fs`, `path`, `events`, `crypto`, `stream`, `buffer`) alongside Express, JWT authentication, RBAC, Multer file upload, and REST API standards.
- **No Heavy External Databases**: Reliable, atomic JSON-based persistence organized through clean repository/service patterns.

---

## 2. Existing Architecture Audit

### 2.1 Backend (`backend/`)
- **`backend/server.js`**:
  - Uses `http.createServer()` with manual URL path parsing (`url.URL`).
  - Custom stream parsing for JSON bodies (`parseRequestBody` with `req.on('data')` + `Buffer.concat`).
  - Custom static file server using `fs.stat` and `fs.createReadStream().pipe(res)`.
  - In-memory `activeSessions` Map storing random 32-byte session tokens.
  - Endpoints:
    - `GET /api/health`
    - `GET /api/categories`
    - `GET /api/clothing`
    - `GET /api/products` (supports `?category=...`)
    - `POST /api/auth/register`
    - `POST /api/auth/login`
    - `GET /api/auth/me`
    - `POST /api/auth/logout`
    - Static page aliases: `/`, `/clothing`, `/login`, `/register`.
- **`backend/routes/authRoutes.js`**:
  - Controller functions: `handleRegister`, `handleLogin`, `handleMe`, `handleLogout`.
  - Uses `fs.promises` with atomic `.tmp` rename pattern + concurrency mutex queue (`synchronizedWrite`).
  - Uses `bcryptjs` with 10 salt rounds for password hashing.
  - Generates `techmart_session` HttpOnly cookie.
- **`backend/events/authEvents.js`**:
  - EventEmitter instance listening to `userRegistered`, `userLoggedIn`, and `error`.
  - Logs audit records without sensitive credentials.
- **`backend/utils/validation.js`**:
  - Validates `name`, `email`, `password`, `confirmPassword`.
- **`backend/data/users.json`**:
  - JSON array of user records: `id`, `name`, `email`, `passwordHash`, `createdAt`.
  - Baseline contains existing accounts (Priya Sharma, Sanjami Malhotra).

### 2.2 Frontend (`frontend/`)
- **`frontend/index.html`**: Storefront landing page, hero, categories, featured products, cart drawer, wishlist drawer, search pill.
- **`frontend/clothing.html`**: Dedicated clothing catalog with multi-facet sidebar filtering, sorting, active chips.
- **`frontend/login.html` & `frontend/register.html`**: Accessible auth forms, inline alerts, password eye toggles.
- **`frontend/js/header-auth.js`**: Queries `/api/auth/me` with `credentials: 'include'`; renders desktop user dropdown and mobile sign-out.
- **`frontend/js/auth.js`**: Client-side validation, calls `POST /api/auth/login` and `POST /api/auth/register`, sets `localStorage.getItem('techmart_user')`.
- **`frontend/js/app.js` & `frontend/js/clothing.js`**: Fetch `/api/products` and `/api/clothing` respectively, falling back to local JSON or window data.

### 2.3 Existing Test Suite (`scratch/test_auth_api.js`)
- 34 assertions verifying server startup on port 3999, status codes, hashing, and auth lifecycle.
- **Critical Safety Flaw Identified**: Lines 14-15 execute `fs.writeFileSync(USERS_PATH, '[]\n')`, erasing `users.json` before testing.

---

## 3. Syllabus Gap Analysis & Target Requirements

| Syllabus Topic | Current Project Status | Target Upgrade |
| :--- | :--- | :--- |
| **Express Framework & Routing** | Missing (Zero-framework `http.createServer`) | Express 4.x application, modular `express.Router()` architecture, HTTP server encapsulation |
| **Express Middleware Lifecycle** | Missing (Manual ad-hoc checks) | Logging middleware, auth middleware, role authorization, validation, 404 handler, centralized error handler `(err, req, res, next)` |
| **JWT Authentication** | Missing (In-memory session Map + random token) | `jsonwebtoken`, signed tokens with secret, claims (`id`, `email`, `role`), HttpOnly cookie, `/api/auth/me` |
| **Role-Based Access Control (RBAC)** | Missing (No roles) | `customer` and `admin` roles, authorization middleware `authorizeRoles('admin')`, admin promotion CLI/utility |
| **Full Product REST API** | Read-only (`GET` only) | Complete REST API: `GET`, `GET :id`, `POST`, `PUT`, `PATCH`, `DELETE`, filtering, sorting, pagination, route params |
| **Multer File Upload** | Missing | `multer` disk storage, mime-type validation, file size limits, safe unique filenames, static upload serving, cloud storage abstraction |
| **Input Validation & Sanitization** | Basic validation in utils, no sanitization | Reusable Express validation middleware, XSS sanitization, parameter validation |
| **Node.js Core Demonstrations** | HTTP, FS, Path, Streams, Buffers, Events | Preserved and enriched: `http.createServer(app)`, atomic FS, safe Path traversal guards, Streams (export/stream), Buffers, EventEmitter |
| **Testing, ESLint, Tooling** | Flawed scratch script resetting users.json | Isolated test fixtures (env-based test storage), ESLint config, npm scripts (`start`, `dev`, `test`, `lint`), Postman collection |

---

## 4. Architectural Target Structure

```text
Sable/
├── backend/
│   ├── config/
│   │   └── environment.js          # Centralized env config & validation
│   ├── controllers/
│   │   ├── authController.js       # Auth handlers (register, login, me, logout)
│   │   └── productController.js    # Product CRUD handlers & catalog queries
│   ├── data/
│   │   ├── users.json              # Persistent user store (customer/admin)
│   │   ├── products.json           # Master product store
│   │   └── clothing.json           # Master clothing store
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT extraction & verification
│   │   ├── roleMiddleware.js       # RBAC authorization (customer vs admin)
│   │   ├── validationMiddleware.js # Input validation & sanitization
│   │   ├── uploadMiddleware.js     # Multer file upload & error handling
│   │   ├── loggingMiddleware.js    # Request lifecycle logger
│   │   └── errorMiddleware.js      # Centralized 404 & 500 error handlers
│   ├── routes/
│   │   ├── authRoutes.js           # /api/auth routes
│   │   ├── productRoutes.js        # /api/products, /api/clothing, /api/categories
│   │   └── streamRoutes.js         # Core module stream export demonstration
│   ├── services/
│   │   ├── authService.js          # User storage, bcrypt, JWT logic
│   │   ├── productService.js       # Product data access, filtering, pagination
│   │   └── storageService.js       # File storage & cloud abstraction
│   ├── events/
│   │   ├── authEvents.js           # Auth EventEmitter
│   │   └── productEvents.js        # Product CRUD EventEmitter
│   ├── utils/
│   │   ├── validation.js           # Data validation rules
│   │   └── fileUtils.js            # Atomic file read/write helpers
│   ├── uploads/
│   │   └── .gitkeep                # Upload directory for product images
│   └── server.js                   # Express application & HTTP server entry
├── frontend/                       # 100% Preserved UI assets
│   ├── css/
│   ├── data/
│   ├── js/
│   ├── index.html
│   ├── clothing.html
│   ├── login.html
│   └── register.html
├── test/
│   ├── auth.test.js                # Isolated auth integration tests
│   ├── products.test.js            # Product CRUD & filter tests
│   ├── upload.test.js              # Multer upload & validation tests
│   ├── static.test.js              # Page routing & asset delivery tests
│   └── runAllTests.js              # Master test runner (zero data loss)
├── postman/
│   └── TechMart_API.postman_collection.json # Complete API collection
├── .env.example                    # Documented environment variables
├── .eslintrc.json                  # Academic ESLint configuration
├── package.json                    # Updated dependencies and scripts
└── README.md                       # Comprehensive documentation
```

---

## 5. Planned Migration Sequence

```mermaid
flowchart TD
    P0["Phase 0: Audit & Checkpoint (DONE)"] --> P1["Phase 1: Express Migration & Static Routing"]
    P1 --> P2["Phase 2: Express Middleware & Error Handling"]
    P2 --> P3["Phase 3: JWT Authentication Upgrade"]
    P3 --> P4["Phase 4: Role-Based Authorization (RBAC)"]
    P4 --> P5["Phase 5: Product REST API & CRUD"]
    P5 --> P6["Phase 6: Multer File Upload & Storage Abstraction"]
    P6 --> P7["Phase 7: Validation & Input Sanitization"]
    P7 --> P8["Phase 8: Node.js Core Modules Demonstration"]
    P8 --> P9["Phase 9: Isolated Testing, ESLint & Postman"]
    P9 --> P10["Phase 10: Regression Verification & Viva Prep"]
```

### Detailed Phase Milestones:
1. **Phase 1 — Express Migration**:
   - Install `express`, `cookie-parser`.
   - Setup `backend/config/environment.js`.
   - Create Express app mounted to `http.createServer(app)`.
   - Setup static serving for `frontend/` and page aliases (`/`, `/clothing`, `/login`, `/register`).
   - Verify all existing frontend pages load.
2. **Phase 2 — Middleware & Error Handling**:
   - Add request logger middleware.
   - Configure cookie parser and JSON body parser with payload limits.
   - Implement centralized 404 and global error-handling middleware with uniform JSON response schemas.
3. **Phase 3 — JWT Authentication Upgrade**:
   - Install `jsonwebtoken`.
   - Implement JWT signing on register and login.
   - Set HttpOnly cookies with `SameSite=Lax`.
   - Keep existing user records intact in `users.json`, adding default role `customer`.
   - Implement `authenticateJWT` middleware and `/api/auth/me`.
4. **Phase 4 — Role-Based Authorization (RBAC)**:
   - Implement `authorizeRoles('admin')`.
   - Ensure public registration always forces `role: 'customer'`.
   - Provide safe admin seeding / promotion utility script (`backend/utils/seedAdmin.js`).
5. **Phase 5 — Product REST API & CRUD**:
   - Implement centralized product service with atomic JSON persistence.
   - Implement `GET /api/products` (search, category, price range, sort, pagination).
   - Implement `GET /api/products/:id`.
   - Implement `POST`, `PUT`, `PATCH`, `DELETE` on `/api/products` protected by admin role.
   - Implement `GET /api/categories` and `GET /api/clothing`.
6. **Phase 6 — Multer File Upload**:
   - Install `multer`.
   - Configure safe disk storage in `backend/uploads/` with MIME/ext filter and size limits.
   - Implement `POST /api/products/:id/image` for admins.
   - Implement `storageService.js` abstraction (local disk vs potential S3/cloud).
   - Serve `/uploads` via Express static.
7. **Phase 7 — Validation & Sanitization**:
   - Strict server-side validation middleware for auth, product CRUD, and upload.
   - HTML sanitization helper to strip script tags and harmful inputs.
8. **Phase 8 — Node.js Core Modules Preservation**:
   - Enforce demonstration of `http`, `fs`, `path`, Streams, Buffers, `EventEmitter`, and `crypto`.
   - Add streaming catalog export endpoint (`GET /api/products/export/stream`) demonstrating Node.js readable streams.
9. **Phase 9 — Safe Automated Testing & Tooling**:
   - Build a clean test runner using isolated test files (`users.test.json`, `products.test.json`), guaranteeing `backend/data/users.json` is never overwritten.
   - Add ESLint config and npm scripts (`start`, `dev`, `test`, `lint`).
   - Create Postman collection JSON.
10. **Phase 10 — Integration, Regression & Documentation**:
    - End-to-end regression check of all frontend UI flows.
    - Write `BACKEND_SYLLABUS_COVERAGE.md` and `VIVA_PREPARATION.md`.
    - Update `README.md` with complete architecture and setup guide.
