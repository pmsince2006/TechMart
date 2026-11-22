# TechMart — Modern Luxury E-Commerce Platform & Backend Engineering Implementation

TechMart is an Amazon-style multi-category e-commerce storefront engineered with a minimalist aesthetic inspired by high-fashion editorial catalogs (reference: SABLE). The project combines a responsive vanilla JavaScript frontend with a production-grade, modular Node.js & Express.js backend demonstrating core web engineering concepts.

---

## 🌟 1. Project Architecture

The application adopts a **Layered Architecture (MVC/Service-Repository)** with clean separation of concerns:

```text
Sable/
├── backend/
│   ├── config/
│   │   └── environment.js          # Centralized configuration, .env loader & path resolution
│   ├── controllers/
│   │   ├── authController.js       # Auth endpoint handlers (register, login, me, logout)
│   │   └── productController.js    # Product CRUD, catalogue queries, and image upload
│   ├── data/
│   │   └── users.json              # Persistent user records with bcrypt hashes & roles
│   ├── events/
│   │   ├── authEvents.js           # Decoupled auth event emitter (audit logs)
│   │   └── productEvents.js        # Decoupled product mutation event emitter
│   ├── middleware/
│   │   ├── authMiddleware.js       # JWT extraction & signature verification
│   │   ├── errorMiddleware.js      # Centralized 404 & error-handling middleware
│   │   ├── loggingMiddleware.js    # Request timing & lifecycle logger
│   │   ├── roleMiddleware.js       # Role-Based Access Control (Customer vs Admin)
│   │   ├── uploadMiddleware.js     # Multer file upload & MIME/size validation
│   │   └── validationMiddleware.js # Input sanitization & server-side validation
│   ├── routes/
│   │   ├── authRoutes.js           # /api/auth routes
│   │   ├── coreDemoRoutes.js       # Node.js Core Modules demonstration routes
│   │   └── productRoutes.js        # /api/products, /api/categories, /api/clothing
│   ├── services/
│   │   ├── authService.js          # User storage, bcrypt hashing, JWT issuance & revocation
│   │   ├── productService.js       # Product DAO, multi-criteria filtering, sorting, pagination
│   │   └── storageService.js       # Local disk storage & cloud abstraction interface
│   ├── uploads/
│   │   └── .gitkeep                # Directory for uploaded product images
│   ├── utils/
│   │   ├── fileUtils.js            # Atomic file write (temp file + rename) & mutex queue
│   │   ├── seedAdmin.js            # Safe CLI admin creation and user promotion utility
│   │   └── validation.js           # Regular expressions and core validation rules
│   └── server.js                   # Node.js HTTP server encapsulation & Express pipeline
├── frontend/
│   ├── css/
│   │   ├── auth.css                # Authentication forms and responsive modal styles
│   │   ├── clothing.css            # Clothing catalogue sidebar and filter drawer styles
│   │   └── style.css               # Global responsive design system
│   ├── data/
│   │   ├── clothing.json           # Master clothing dataset (16 products)
│   │   └── products.json           # Master store products dataset
│   ├── js/
│   │   ├── app.js                  # Landing page dynamic UI, cart, wishlist, search
│   │   ├── auth.js                 # Auth form handling, client validation, alert banners
│   │   ├── clothing-data.js        # Clothing catalog fallback dataset
│   │   ├── clothing.js             # Multi-criteria filter engine, search, and sorting
│   │   ├── data.js                 # Sample categories and landing page fallback products
│   │   └── header-auth.js          # Global header authentication state manager
│   ├── clothing.html               # Clothing catalogue page (/clothing)
│   ├── index.html                  # Storefront landing page (/)
│   ├── login.html                  # Sign in page (/login)
│   └── register.html               # Account registration page (/register)
├── postman/
│   └── TechMart_API.postman_collection.json # Complete API collection with environment variables
├── test/
│   ├── fixtures/                   # Isolated test databases (never mutates production data)
│   ├── auth.test.js                # Auth, JWT, and session lifecycle tests
│   ├── helpers.js                  # Test fixtures setup, teardown, and HTTP/upload clients
│   ├── products.test.js            # Product REST CRUD, query filters, and pagination tests
│   ├── rbac.test.js                # Role-Based Access Control barrier tests (401 vs 403)
│   ├── runAllTests.js              # Master test runner (70 assertions, 100% pass)
│   ├── staticAndCore.test.js       # Express static, Streams, Buffers, Crypto, 404 tests
│   └── upload.test.js              # Multer upload, MIME validation, and file access tests
├── scratch/
│   └── test_auth_api.js            # Baseline integration test suite (34 assertions)
├── .env.example                    # Template environment variables
├── .eslintrc.json                  # ESLint configuration
├── eslint.config.js                # Modern ESLint flat config
├── BACKEND_SYLLABUS_COVERAGE.md    # Detailed academic syllabus mapping
├── IMPLEMENTATION_PLAN.md          # Migration and architectural audit plan
├── VIVA_PREPARATION.md             # Oral exam questions and technical explanations
├── package.json                    # Project dependencies and npm scripts
└── README.md                       # Main documentation
```

---

## ⚡ 2. Installation and Startup Commands

### Prerequisites
- **Node.js**: v18.0.0 or higher (Tested on Node.js v24.13.0)
- **npm**: v9.0.0 or higher

### Installation
```bash
git clone <repository-url>
cd Sable
npm install
```

### Environment Setup
Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

### Launch Server
```bash
# Production / Standard startup
npm start

# Development startup
npm run dev
```
The server will boot on `http://localhost:3000`.

### Seed Default Admin Account
```bash
npm run seed:admin
```
This safely creates an administrative user (`admin@techmart.in` / `AdminSecurePassword123!`) if one does not exist, or promotes an existing user:
```bash
node backend/utils/seedAdmin.js user@example.com
```

---

## ⚙️ 3. Environment Variables

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `3000` | Port for the HTTP server |
| `HOST` | `0.0.0.0` | Network binding interface |
| `NODE_ENV` | `development` | Runtime environment (`development` / `production`) |
| `JWT_SECRET` | `techmart_default_secret...` | Cryptographic secret for signing JWTs |
| `JWT_EXPIRES_IN` | `24h` | Token expiration duration |
| `COOKIE_NAME` | `techmart_token` | Name of the HttpOnly authentication cookie |
| `ADMIN_NAME` | `TechMart Administrator` | Seed admin display name |
| `ADMIN_EMAIL` | `admin@techmart.in` | Seed admin login email |
| `ADMIN_PASSWORD` | `AdminSecurePassword123!`| Seed admin default password |

---

## 🔄 4. Express Application Flow & Middleware Lifecycle

Every incoming HTTP request flows sequentially through the Express middleware pipeline:

```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> Logger["1. Logging Middleware (timing)"]
    Logger --> CORS["2. Trusted Origin CORS & Preflight Check"]
    CORS --> BodyParser["3. express.json() (1MB Limit) & urlencoded()"]
    BodyParser --> CookieParser["4. cookie-parser()"]
    CookieParser --> UploadStatic["5. /uploads static serving (images)"]
    UploadStatic --> FrontendStatic["6. express.static() (HTML/CSS/JS)"]
    FrontendStatic --> PageAliases["7. Page URL Aliases (/, /clothing, /login, /register)"]
    PageAliases --> Health["8. GET /api/health"]
    Health --> AuthRouter["9. /api/auth Router (register, login, me, logout)"]
    AuthRouter --> ProductRouter["10. /api Router (products CRUD, categories, clothing)"]
    ProductRouter --> CoreDemoRouter["11. /api/demo Router (streams, buffers, crypto)"]
    CoreDemoRouter --> NotFound["12. Centralized notFoundHandler (404)"]
    NotFound --> ErrorHandler["13. Centralized errorHandler (err, req, res, next)"]
```

### Purpose of `next()`
`next()` is a callback passed to middleware functions. Calling `next()` hands control over to the subsequent middleware function in the stack. If arguments are passed (`next(err)`), Express bypasses all regular route handlers and jumps directly to the **4-argument centralized error middleware** `(err, req, res, next)`.

---

## 🔑 5. JWT Authentication & Password Security

### 5.1 Registration & Login Flow
1. **Validation & Sanitization**: Inputs are validated against format constraints, and HTML tags are stripped.
2. **Password Hashing**: Passwords are salted and hashed using `bcryptjs` with 10 salt rounds ($2^{10}$ iterations).
3. **JWT Generation**: On successful authentication, a signed JWT is issued with payload claims:
   ```json
   {
     "id": "usr_mws4sinb_1nl2v",
     "email": "customer@example.com",
     "name": "Customer Name",
     "role": "customer",
     "iat": 1795369747,
     "exp": 1795456147
   }
   ```
4. **Secure HttpOnly Cookie**: The JWT is set in an `HttpOnly` cookie:
   - `HttpOnly`: Inaccessible to `document.cookie` (XSS mitigation).
   - `SameSite=Lax`: Prevents cross-site cookie transmission on third-party embeds (CSRF mitigation).
   - `Secure`: Enabled in production for strict HTTPS transmission.
5. **Stateful Invalidation on Logout**: An in-memory revocation blocklist ensures logged-out tokens are immediately denied even if re-sent before expiration.

### 5.2 Differences: Session Tokens vs. JWTs
| Feature | Legacy Random Session Token | Modern JSON Web Token (JWT) |
|---|---|---|
| **Storage** | Stored in server memory (`Map`) | Stateless; verified cryptographically |
| **Server Restarts** | All user sessions invalidated | Valid until expiration without restart loss |
| **Payload** | Contains no claims; lookup required | Contains user `id`, `email`, and `role` |
| **Scalability** | Requires distributed Redis across nodes | Scales horizontally across multiple servers |

---

## 🛡️ 6. Role-Based Access Control (RBAC)

TechMart enforces two distinct privilege tiers:
- **`customer`**: Default role assigned to all public registrations. Customers can browse products, manage their cart and wishlist, and view their profile.
- **`admin`**: Privileged role. Admins can create (`POST`), fully update (`PUT`), partially update (`PATCH`), and delete (`DELETE`) products, as well as upload product images.

### Security Guarantees:
- Public registration (`POST /api/auth/register`) **never** accepts or honors a role parameter; it strictly sets `role: 'customer'`.
- Unauthenticated requests to protected endpoints return `401 Unauthorized`.
- Authenticated customers attempting admin operations return `403 Forbidden`.
- Safe admin creation is performed via the non-public CLI script `backend/utils/seedAdmin.js`.

---

## 📦 7. Product REST API Reference

All requests and responses use `application/json; charset=utf-8`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server health status and environment |
| `GET` | `/api/categories` | Public | Store categories listing |
| `GET` | `/api/clothing` | Public | Clothing catalogue (16 items) |
| `GET` | `/api/products` | Public | Store products. Supports `category`, `search`, `minPrice`, `maxPrice`, `sortBy`, `page`, `limit` |
| `GET` | `/api/products/:id` | Public | Single product details |
| `POST` | `/api/products` | Admin Only | Create new product |
| `PUT` | `/api/products/:id` | Admin Only | Full product update |
| `PATCH` | `/api/products/:id` | Admin Only | Partial product update |
| `DELETE`| `/api/products/:id` | Admin Only | Remove product |
| `POST` | `/api/products/:id/image` | Admin Only | Upload image via Multer (`multipart/form-data`) |
| `POST` | `/api/auth/register` | Public | Register customer account |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT |
| `GET` | `/api/auth/me` | Authenticated | Inspect current authenticated user |
| `POST` | `/api/auth/logout` | Authenticated | Revoke token and clear session cookies |
| `GET` | `/api/demo/stream-products` | Public | Node.js Streams demonstration |
| `GET` | `/api/demo/buffer-demo` | Public | Node.js Buffer demonstration |
| `GET` | `/api/demo/crypto-demo` | Public | Node.js Crypto demonstration |

### Query Filter Examples:
- Filter by category: `GET /api/products?category=Electronics`
- Search keywords: `GET /api/products?search=Headphones`
- Price bounds: `GET /api/products?minPrice=5000&maxPrice=15000`
- Sorting: `GET /api/products?sortBy=price-asc` (`price-asc`, `price-desc`, `name-asc`, `rating-desc`)
- Pagination: `GET /api/products?page=1&limit=4` returns:
  ```json
  {
    "success": true,
    "count": 4,
    "total": 12,
    "page": 1,
    "limit": 4,
    "totalPages": 3,
    "data": [ ... ]
  }
  ```

---

## 📁 8. Multer File Upload & Storage Abstraction

The image upload feature is implemented using **Multer**:
1. **Role Restriction**: Protected by `authenticateJWT` and `authorizeRoles('admin')`.
2. **Storage**: Uses disk storage saving to `backend/uploads/`.
3. **File Naming**: Collision-resistant unique filenames: `prod-img-<timestamp>-<randomHex>.<ext>`.
4. **Validation**:
   - Whitelisted MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`.
   - Max file size: 5MB (`5 * 1024 * 1024` bytes).
   - Rejects text, executables, or unknown files with `400 Bad Request`.
5. **Static Serving**: Uploaded images are served at `/uploads/<filename>`.
6. **Path Traversal Guard**: Filename sanitization via `path.basename()` and directory boundary checks.
7. **Cloud Storage Extensibility**: The `storageService.js` class defines a standard interface (`getPublicUrl`, `deleteFile`, `uploadToCloud`). In cloud production, AWS S3 or Cloudinary can be plugged in without changing the controller logic.

---

## 💻 9. Node.js Core Modules Demonstrations

The backend preserves and enriches academic demonstrations of Node.js core modules:

| Core Module | Implementation Details | Live Endpoint / Demonstration |
|---|---|---|
| **`http`** | Server encapsulation via `http.createServer(app)`. | Used across the entire backend; handles connections, graceful shutdown (`SIGTERM`/`SIGINT`). |
| **`fs` & `fs.promises`** | Asynchronous non-blocking file reads and atomic writes with mutex concurrency queue (`synchronizedWrite`). | [`backend/utils/fileUtils.js`](file:///d:/SEM5/BT/Sable/backend/utils/fileUtils.js) |
| **`path`** | Safe path joining, normalization, and directory traversal defense. | [`backend/services/storageService.js`](file:///d:/SEM5/BT/Sable/backend/services/storageService.js) |
| **Streams** | `fs.createReadStream().pipe(res)` pipelines file data directly to HTTP response stream. | `GET /api/demo/stream-products` |
| **Buffers** | Binary memory allocation (`Buffer.alloc`), string encoding, byte length measurement, and Base64/Hex conversions. | `GET /api/demo/buffer-demo` |
| **`events`** | Custom `EventEmitter` instances emitting decoupled audit logs for authentication and product mutations. | Console logs `[Event: userRegistered]`, `[Event: productCreated]` |
| **`crypto`** | Cryptographically secure random bytes (`randomBytes(16)`), UUIDv4 generation (`randomUUID()`), and SHA-256 hashes. | `GET /api/demo/crypto-demo` |

---

## 🧪 10. Automated Testing & Postman Collection

### 10.1 Running Automated Tests
```bash
# Run the complete 70-assertion master test suite
npm test

# Run legacy auth integration tests (34 assertions)
npm run test:auth

# Run ESLint quality checks
npm run lint
```

### 10.2 Critical Test Safety
Unlike scripts that reset production databases, our test runner uses **Fixture Isolation**:
- It sets `process.env.USERS_FILE = test/fixtures/users.test.json` and `process.env.PRODUCTS_FILE = test/fixtures/products.test.json`.
- Tests run on an isolated port (`4001`).
- Production data in `backend/data/users.json` is **never overwritten or altered**.

### 10.3 Importing into Postman
1. Open Postman -> Click **Import**.
2. Select [`postman/TechMart_API.postman_collection.json`](file:///d:/SEM5/BT/Sable/postman/TechMart_API.postman_collection.json).
3. The collection includes predefined requests for:
   - Health & Core Demonstrations (Streams, Buffers, Crypto)
   - Authentication (Registration, Login, Duplicate Conflict, Me, Logout)
   - Product Catalog & REST CRUD (GET, POST, PUT, PATCH, DELETE, Filtering, Pagination)
   - Multer File Upload (Admin success, Customer 403 Forbidden)
4. Running the **Login Admin** request automatically saves the JWT token into the collection variable `adminToken`.
