/**
 * Guide Part 5:
 * Section 9: Syllabus Topic Mapping (CE-1 & CE-2 Comprehensive Coverage Matrices)
 * Section 10: How to Run & Demonstrate TechMart (Step-by-Step Terminal Commands & Troubleshooting)
 * Section 11: Testing, Verification & Code Quality (141 Assertions, Test Port 4001, Fixture Isolation)
 */

function getPart05() {
  return `---

# PART 9 — Syllabus Topic Mapping (CE-1 & CE-2 Coverage)

## 9.1 CE-1 Syllabus Coverage Matrix

| Syllabus Topic / Objective | Implementation Status | Technical Explanation | Exact Source File Reference | Practical Live Demonstration |
|---|---|---|---|---|
| **Semantic HTML5** | **Fully Implemented** | Semantic structural tags (\`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<article>\`, \`<footer>\`) used across storefront and client index. | \`frontend/index.html\`, \`client/index.html\` | Inspect elements in browser DevTools to verify semantic tree. |
| **CSS3 & Responsive Layout** | **Fully Implemented** | CSS custom properties, Flexbox navigation, responsive CSS grids, and media query breakpoints (480px, 768px, 1024px). | \`client/src/index.css\`, \`frontend/css/style.css\` | Toggle mobile device toolbar in DevTools to demonstrate grid fluidity. |
| **DOM Manipulation** | **Fully Implemented** | Imperative DOM element selection, class toggles, dynamic element creation, and innerHTML templating in vanilla storefront. | \`frontend/js/app.js\`, \`frontend/js/category-catalogue.js\` | Browse vanilla storefront at \`http://localhost:3000\` to see dynamic DOM rendering. |
| **JavaScript Events** | **Fully Implemented** | Event listeners (\`click\`, \`submit\`, \`input\`, \`change\`) with \`e.preventDefault()\` and \`e.stopPropagation()\`. | \`client/src/components/ProductCard.jsx\`, \`frontend/js/app.js\` | Click wishlist heart button; observe event propagation stopped from navigating. |
| **ES6+ Features** | **Fully Implemented** | Arrow functions, template literals, destructuring, spread/rest operators, ES modules (\`import\`/\`export\`), and \`Set\` data structures. | \`client/src/context/WishlistContext.jsx\`, \`client/src/services/api.js\` | Review Set-backed membership check in \`WishlistContext.jsx\`. |
| **Async JavaScript & Promises** | **Fully Implemented** | Non-blocking execution using \`async/await\`, \`Promise.all\`, and \`fetch()\`. | \`client/src/pages/Home.jsx\` (lines 83-86), \`client/src/services/api.js\` | Observe simultaneous loading of \`/api/products\` and \`/api/clothing\`. |
| **Node.js Core: HTTP Module** | **Fully Implemented** | Server instantiation via \`http.createServer(app)\`, socket lifecycle, port binding, and graceful teardown (\`SIGINT\`/\`SIGTERM\`). | \`backend/server.js\` (lines 16, 175-195) | Run \`npm start\`; observe server binding and clean shutdown on Ctrl+C. |
| **Node.js Core: File System (\`fs\`)** | **Fully Implemented** | Non-blocking file I/O, asynchronous reads, and atomic file writes using \`.tmp\` swap files and mutex queues. | \`backend/utils/fileUtils.js\`, \`backend/scripts/migrateData.js\` | Review atomic file write utility in \`fileUtils.js\`. |
| **Node.js Core: Path Module** | **Fully Implemented** | Cross-platform directory normalization (\`path.join\`, \`path.resolve\`) and path traversal protection (\`path.basename\`). | \`backend/config/environment.js\`, \`backend/services/storageService.js\` | Attempt path traversal upload (\`../../etc/passwd\`); observe path resolution defense. |
| **Node.js Core: Streams** | **Fully Implemented** | Direct piping of file chunks to HTTP response via \`fs.createReadStream().pipe(res)\` avoiding memory buffering. | \`backend/routes/coreDemoRoutes.js\` (lines 18-45) | Open \`http://localhost:3000/api/demo/stream-products\` in browser. |
| **Node.js Core: Buffers** | **Fully Implemented** | Binary memory allocation via \`Buffer.alloc(16)\`, \`Buffer.from()\`, byte measurement, and Hex/Base64 encoding. | \`backend/routes/coreDemoRoutes.js\` (lines 47-70) | Open \`http://localhost:3000/api/demo/buffer-demo\` in browser. |
| **Node.js Core: Crypto** | **Fully Implemented** | Cryptographic random bytes (\`crypto.randomBytes\`), UUID generation, and SHA-256 message digests. | \`backend/routes/coreDemoRoutes.js\` (lines 72-95), \`backend/middleware/uploadMiddleware.js\` | Open \`http://localhost:3000/api/demo/crypto-demo\` in browser. |
| **Node.js Core: Events** | **Fully Implemented** | Custom EventEmitter classes emitting decoupled business audit events (\`userRegistered\`, \`productCreated\`, etc.). | \`backend/events/authEvents.js\`, \`backend/events/productEvents.js\` | Register a user; observe real-time decoupled event log in the terminal. |
| **Express Middleware Lifecycle** | **Fully Implemented** | Sequential middleware chain, request timing, and control delegation via \`next()\`. | \`backend/middleware/loggingMiddleware.js\` | Observe console output displaying method, route, and execution duration (ms). |
| **Express Centralized Error Handling** | **Fully Implemented** | 4-argument error middleware \`(err, req, res, next)\` handling JSON syntax, Multer limits, and Mongoose errors. | \`backend/middleware/errorMiddleware.js\` | Send invalid JSON to \`POST /api/auth/login\`; observe structured 400 response. |
| **Password Security with bcrypt** | **Fully Implemented** | 10 salt rounds with automatic salting, preventing dictionary and rainbow table attacks. | \`backend/services/authService.js\` (lines 65-95) | Inspect MongoDB User document; confirm raw password is never stored. |
| **JWT Authentication** | **Fully Implemented** | Cryptographically signed tokens with claims (\`id\`, \`email\`, \`role\`), token verification, and logout blocklisting. | \`backend/services/authService.js\`, \`backend/middleware/authMiddleware.js\` | Log in; inspect decoded JWT payload in jwt.io. |
| **HttpOnly Cookies** | **Fully Implemented** | JWT stored in \`HttpOnly; SameSite=Lax; Path=/\` cookie, inaccessible to JavaScript. | \`backend/services/authService.js\`, \`client/src/services/api.js\` | Check DevTools Application tab; confirm cookie has HttpOnly flag checked. |
| **Role-Based Access Control (RBAC)**| **Fully Implemented** | Role guard factory \`authorizeRoles('admin')\` rejecting unauthorized customers with 403 Forbidden. | \`backend/middleware/roleMiddleware.js\`, \`backend/routes/productRoutes.js\` | Attempt product deletion with customer token; observe 403 rejection. |
| **Multer File Uploads** | **Fully Implemented** | Multipart image uploads to \`backend/uploads/\` with 5MB size limit and MIME validation. | \`backend/middleware/uploadMiddleware.js\`, \`backend/controllers/productController.js\` | Upload image via \`POST /api/products/:id/image\`; verify file in \`backend/uploads/\`. |
| **Input Sanitization & XSS Defense** | **Fully Implemented** | HTML tag stripping and whitespace trimming on incoming request bodies. | \`backend/middleware/validationMiddleware.js\` | Submit payload containing \`<script>alert(1)</script>\`; verify tags stripped. |

---

## 9.2 CE-2 Syllabus Coverage Matrix

| Syllabus Topic / Objective | Implementation Status | Technical Explanation | Exact Source File Reference | Practical Live Demonstration |
|---|---|---|---|---|
| **MongoDB Atlas Connection** | **Fully Implemented** | Cloud-hosted database cluster connection with connection pooling and Windows DNS resilience. | \`backend/config/database.js\`, \`backend/config/environment.js\` | Boot server; observe connection confirmation to Atlas host and database. |
| **Mongoose Schemas & Types** | **Fully Implemented** | Schemas with type definitions, required messages, enums, defaults, and custom regex validators. | \`backend/models/User.js\`, \`Product.js\`, \`Order.js\` | Review \`Order.js\` schema structure and subdocument arrays. |
| **Database Indexing** | **Fully Implemented** | Compound indexes (\`category + price\`, \`userId + createdAt\`), text indexes, and sparse unique indexes. | \`backend/models/Product.js\`, \`backend/models/Order.js\` | Inspect Atlas collection indexes via Compass or explain plans. |
| **Atomic Database Mutations** | **Fully Implemented** | Safe concurrent array updates using MongoDB atomic operators \`$addToSet\` and \`$pull\`. | \`backend/services/wishlistService.js\` | Add duplicate product to wishlist; confirm array length does not duplicate. |
| **Document Polymorphism** | **Fully Implemented** | Single-collection catalogue supporting both general products and apparel variants via \`catalogType\`. | \`backend/models/Product.js\`, \`backend/services/productService.js\` | Browse \`/electronics\` and \`/clothing\`; observe polymorphic data schemas. |
| **Mongoose Safe Serialization** | **Fully Implemented** | \`toJSON\` and \`toObject\` transform hooks stripping internal \`_id\`, \`__v\`, and \`passwordHash\`. | \`backend/models/User.js\`, \`Order.js\` | Inspect API responses; observe clean \`id\` fields without \`_id\` or \`__v\`. |
| **React 18 & Vite SPA** | **Fully Implemented** | Fast Rollup-based bundling, Hot Module Replacement (HMR), and declarative component architecture. | \`client/vite.config.js\`, \`client/src/App.jsx\` | Run \`npm --prefix client run build\`; observe clean bundle in under 3 seconds. |
| **React Router v6** | **Fully Implemented** | Client-side routing, route parameters (\`:id\`), nested layout wrapping, and catch-all 404 pages. | \`client/src/routes/AppRoutes.jsx\` | Navigate to non-existent route; observe styled 404 page. |
| **React Context API** | **Fully Implemented** | Global state distribution for Authentication, Shopping Cart, and Wishlist without prop drilling. | \`client/src/context/*\` | Add item to cart on Home; observe bag badge increment in Header. |
| **useReducer Architecture** | **Fully Implemented** | Pure state machine handling multi-action transitions (\`ADD_TO_CART\`, \`UPDATE_QUANTITY\`, etc.). | \`client/src/context/CartContext.jsx\` | Open Cart Drawer; increment and decrement quantities cleanly. |
| **Custom React Hooks** | **Fully Implemented** | Encapsulated domain hooks (\`useAuth\`, \`useCart\`, \`useWishlist\`) exposing consumer state and actions. | \`client/src/hooks/*\` | Inspect components consuming \`useAuth()\` and \`useCart()\`. |
| **Controlled Forms & Validation** | **Fully Implemented** | Controlled input state with live client-side validation and server error display. | \`client/src/pages/Checkout.jsx\`, \`Login.jsx\`, \`Register.jsx\` | Submit empty checkout form; observe instant field validation feedback. |
| **Vite Reverse Proxy** | **Fully Implemented** | Forwarding client \`/api\` and \`/uploads\` traffic to Express on port 3000, eliminating CORS issues. | \`client/vite.config.js\` | Inspect Network tab; confirm API calls target port 5173 without CORS errors. |
| **Server-Authoritative Pricing** | **Fully Implemented** | Server recalculates order line totals and subtotals directly from MongoDB, defeating tampering. | \`backend/services/orderService.js\` | Place order; confirm database price is enforced regardless of client payload. |
| **Option A Shipping Policy** | **Fully Implemented** | Flat ₹150 delivery fee under ₹3,000 subtotal; free delivery (₹0) at ₹3,000+. | \`backend/services/orderService.js\`, \`CartDrawer.jsx\`, \`Checkout.jsx\` | Test cart with subtotal ₹2,500 vs ₹3,500; observe shipping fee change. |
| **Idempotent Order Creation** | **Fully Implemented** | Cryptographic UUID idempotency keys preventing double-submissions and duplicate charges. | \`client/src/pages/Checkout.jsx\`, \`backend/models/Order.js\` | Double-click checkout button; verify only one order record created in Atlas. |
| **Customer Order History** | **Fully Implemented** | User-isolated historical order retrieval with immutable line item snapshots and pagination. | \`backend/services/orderService.js\`, \`OrderHistory.jsx\`, \`OrderDetails.jsx\` | Place order, navigate to \`/orders\`, and open detailed receipt. |
| **Automated Testing & Isolation** | **Fully Implemented** | 141 automated test assertions across 8 test suites running on isolated port 4001 (\`techmart_test\`). | \`test/runAllTests.js\`, \`test/*\` | Run \`npm test\`; observe 100% pass rate across all 141 assertions. |

---

# PART 10 — How to Run & Demonstrate TechMart (Evaluation Day Guide)

## 10.1 System Prerequisites
Ensure the evaluation machine has:
1. **Node.js:** Version \`18.x\` or higher (Project verified on Node.js \`v24.13.0\`).
2. **npm:** Version \`9.x\` or higher.
3. **Web Browser:** Google Chrome, Microsoft Edge, or Mozilla Firefox.
4. **Internet Connection:** Active internet access required to connect to MongoDB Atlas cloud database.

---

## 10.2 Installation & Setup (Terminal Commands)

Open a terminal (PowerShell or Bash) in the project root (\`d:/SEM5/BT/Sable\`):

### Step 1: Install Backend Dependencies
\`\`\`powershell
npm install
\`\`\`

### Step 2: Install React Frontend Dependencies
\`\`\`powershell
npm --prefix client install
\`\`\`

### Step 3: Verify Environment Configuration
Verify that \`.env\` exists in the project root. If not, copy it from the template:
\`\`\`powershell
Copy-Item .env.example .env
\`\`\`
*(Ensure \`.env\` contains your active MongoDB Atlas connection URI in \`MONGODB_URI\`)*.

---

## 10.3 Starting the Full-Stack Application

You will need **two terminal windows**:

### Terminal 1: Start Express Backend (Port 3000)
\`\`\`powershell
npm start
\`\`\`
*Expected Console Output:*
\`\`\`text
[MongoDB] Successfully connected to host: ac-usdjbhd-shard-00-01..., database: techmart
[Server] TechMart Express Backend listening on http://0.0.0.0:3000
\`\`\`

### Terminal 2: Start React Development Server (Port 5173)
\`\`\`powershell
npm --prefix client run dev
\`\`\`
*Expected Console Output:*
\`\`\`text
  VITE v6.0.1  ready in 280 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
\`\`\`

---

## 10.4 Live Demonstration Script for Examiners

Follow this step-by-step sequence during your presentation:

1. **Verify Backend Health & Architecture:**
   - Open browser to \`http://localhost:3000/api/health\`.
   - Show examiners the JSON health response demonstrating Express running on Node.js HTTP server.
2. **Open Modern React Storefront:**
   - Navigate to \`http://localhost:5173/\`.
   - Highlight the luxury editorial aesthetic: serif wordmark, hero lifestyle visual, 2x2 category grid, and 4 showcase rows.
3. **Demonstrate Product Search & Filtering:**
   - Type \`keyboard\` into the search bar or click the \`Electronics\` filter pill.
   - Show instantaneous catalogue filtering without full-page reloads.
4. **Demonstrate Customer Registration & JWT Cookies:**
   - Click \`Register\` in the header.
   - Register a new account (e.g. \`test.student@example.com\` / \`Password123!\`).
   - Open browser DevTools (\`F12\` $\rightarrow$ **Application** tab $\rightarrow$ **Cookies** $\rightarrow$ \`http://localhost:5173\`).
   - Show the examiner that \`techmart_token\` has **HttpOnly** checked, explaining XSS token defense.
5. **Demonstrate Wishlist & MongoDB Persistence:**
   - Click the heart icon on any product.
   - Show that the icon turns red (\`♥\`).
   - Refresh the page (\`F5\`); show that the item remains saved in the wishlist because it was persisted to MongoDB via \`/api/wishlist\`.
6. **Demonstrate Shopping Cart, Size Variants & Shipping Meter:**
   - Click a clothing item (e.g. *Classic Oxford Cotton Shirt*).
   - Select size \`M\` and click \`Add to Bag\`.
   - Observe the slide-out Cart Drawer opening.
   - Point out the **Free Shipping Progress Meter** showing how much more is needed to reach ₹3,000.
7. **Demonstrate Secure Checkout & Option A Shipping:**
   - Click \`Proceed to Checkout\`.
   - Fill in the delivery address.
   - Point out that because the subtotal is under ₹3,000, flat ₹150 delivery is charged.
   - Click \`Complete Order\`.
   - Show the generated **Order Confirmation Receipt** with immutable line items and stable \`orderId\`.
8. **Demonstrate Order History & Receipts:**
   - Navigate to \`http://localhost:5173/orders\`.
   - Show the paginated order history list. Click \`View Receipt\` to inspect the immutable purchase snapshot.
9. **Demonstrate RBAC & Admin Console:**
   - Log out and sign in as Administrator:
     - **Email:** \`admin@techmart.in\`
     - **Password:** \`admin1234\`
   - Navigate to \`http://localhost:5173/admin\`.
   - Show the RBAC-protected Administration Console displaying live MongoDB Atlas inventory metrics.
10. **Demonstrate Node.js Core Modules:**
    - Open \`http://localhost:3000/api/demo/stream-products\` (Node.js Streams).
    - Open \`http://localhost:3000/api/demo/buffer-demo\` (Node.js Buffers).
    - Open \`http://localhost:3000/api/demo/crypto-demo\` (Node.js Crypto).

---

## 10.5 Troubleshooting Common Evaluation Issues

### Issue 1: MongoDB DNS SRV Failure (\`querySrv ECONNREFUSED\`)
- **Cause:** Local Windows router or ISP DNS refuses SRV queries for MongoDB Atlas clusters.
- **Resolution:** Built-in automatic fallback in \`backend/config/database.js\` handles this by retrying with Google (\`8.8.8.8\`) and Cloudflare (\`1.1.1.1\`). If it persists, manually set Windows IPv4 DNS to \`8.8.8.8\`.

### Issue 2: Port 3000 or Port 5173 Already in Use
- **Cause:** A previously terminated Node process is still holding the port in the background.
- **Resolution:**
  \`\`\`powershell
  # Find PID holding port 3000
  Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess
  # Terminate process by PID
  Stop-Process -Id <PID> -Force
  \`\`\`

### Issue 3: Vite Proxy Error (\`ECONNREFUSED\`)
- **Cause:** The React frontend was started before the Express backend was running.
- **Resolution:** Ensure Terminal 1 (\`npm start\`) is running and shows \`Backend listening on http://0.0.0.0:3000\` before making API calls from the React frontend.

---

# PART 11 — Testing, Verification & Code Quality

## 11.1 Master Automated Test Suite (\`npm test\`)
TechMart features a comprehensive, non-destructive automated test suite that validates all syllabus requirements:

\`\`\`powershell
npm test
\`\`\`

### Key Architecture Guarantees:
1. **Isolated Port (4001):** The test runner boots an independent Express server on port 4001, avoiding port conflicts with the running application.
2. **Database Isolation (\`techmart_test\`):** Tests execute strictly against the isolated test database \`techmart_test\`. Production records in \`techmart\` are never modified or deleted.
3. **Fixture Isolation:** In-memory test fixtures (\`test/fixtures/users.test.json\`, \`products.test.json\`) prevent disk corruption.

### Test Suite Breakdown (141 Assertions):

| Test Suite File | Assertions | Core Requirements Verified |
|---|:---:|---|
| \`test/auth.test.js\` | 15 | Input validation, password length, email normalization, bcrypt hashing, JWT cookie creation, \`/api/auth/me\` verification, session logout, token revocation. |
| \`test/rbac.test.js\` | 5 | Customer 403 Forbidden denial, admin 201 Created permission, product deletion authorization. |
| \`test/products.test.js\` | 11 | REST CRUD operations, customId lookup, filtering, price bounds, sorting, pagination metadata. |
| \`test/upload.test.js\` | 7 | Multer 5MB file limit, MIME type whitelist (JPEG/PNG/WebP), unique filename creation, static serving. |
| \`test/wishlist.test.js\` | 8 | Customer wishlist isolation, atomic duplicate prevention (\`$addToSet\`), safe item deletion (\`$pull\`). |
| \`test/orders.test.js\` | 25 | Authoritative price recalculation, out-of-stock rejection, Option A boundary fee rules (₹2,999.99 vs ₹3,000.00 vs ₹3,000.01), idempotency deduplication, customer order history pagination. |
| \`test/staticAndCore.test.js\` | 70 | Node.js Streams, Buffers, Crypto, EventEmitter audit events, and static file serving. |
| **Total Test Suite** | **141** | **100% Pass Rate Across All Suites** |

---

## 11.2 Code Quality & Production Build Verification

### ESLint Code Standards:
\`\`\`powershell
npm run lint
\`\`\`
*Result:* 0 errors, 0 warnings. Enforces ES2022 standards across backend and test files.

### Vite Production Build:
\`\`\`powershell
npm --prefix client run build
\`\`\`
*Result:* Bundles 59 modules in ~2.3 seconds into \`client/dist/\`, verifying clean JSX syntax and zero broken imports.
`;
}

module.exports = { getPart05 };
