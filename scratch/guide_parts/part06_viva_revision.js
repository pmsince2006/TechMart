/**
 * Guide Part 6:
 * Section 12: Master Technical Viva Preparation (84 Questions across 14 Topics + Code Tracing + Pitfalls)
 * Section 13: Quick Revision Sheets & Pitch Scripts
 */

function getPart06() {
  return `---

# PART 12 — Master Technical Viva Preparation (84 Questions & Answers)

This section contains **84 comprehensive technical questions and answers** organized into 14 topics (6 per topic), plus practical code-tracing questions and common pitfalls to avoid during your viva.

---

### Topic 1: HTML, CSS & JavaScript Fundamentals

#### Q1.1: Why are semantic HTML5 elements superior to generic \`<div>\` containers?
- **Answer:** Semantic elements like \`<header>\`, \`<nav>\`, \`<main>\`, \`<section>\`, \`<article>\`, and \`<footer>\` clearly describe their meaning to both the browser and developers. They provide built-in accessibility landmarks for screen readers, improve SEO indexability, and establish a natural structural hierarchy.
- **TechMart Reference:** Used throughout \`frontend/index.html\` and React components like \`client/src/components/ProductCard.jsx\` (which uses \`<article className="product-card">\`).
- **Follow-up / Pitfall:** Don't say semantic elements are just for styling; styling is handled by CSS, while semantics define document structure and accessibility.

#### Q1.2: What is the difference between CSS Flexbox and CSS Grid, and where is each used in TechMart?
- **Answer:** **Flexbox** is one-dimensional (content-driven, distributing space along either a row or a column), ideal for alignment in navigation bars, card footers, and toolbars. **CSS Grid** is two-dimensional (layout-driven, simultaneously organizing items into rows and columns), ideal for structured product galleries and multi-column dashboard layouts.
- **TechMart Reference:** \`client/src/index.css\` uses Flexbox for \`.site-header\` and \`.hero-actions\`, and CSS Grid for \`.product-grid-4col\` and \`.category-grid-2x2\`.

#### Q1.3: How does Event Delegation work in JavaScript, and why is it beneficial?
- **Answer:** Event delegation leverages **event bubbling**, where events triggered on child elements propagate up through parent ancestors in the DOM tree. Instead of attaching separate event listeners to dozens of individual elements, a single listener is attached to a common parent.
- **TechMart Reference:** \`frontend/js/app.js\` uses event delegation on product grid containers to handle card click navigation efficiently.

#### Q1.4: What is the difference between \`let\`, \`const\`, and \`var\` in modern JavaScript?
- **Answer:** \`var\` is function-scoped and hoisted with an initial value of \`undefined\`, leading to subtle bugs. \`let\` and \`const\` are block-scoped and exist in a **Temporal Dead Zone (TDZ)** from block entry until declaration. \`const\` prevents variable reassignment, though object properties can still be mutated unless frozen.
- **TechMart Reference:** Modern ES6 \`const\` and \`let\` are used exclusively across both \`backend/\` and \`client/\`. Zero occurrences of \`var\`.

#### Q1.5: How does JavaScript handle asynchronous execution if it is single-threaded?
- **Answer:** JavaScript executes on a single main thread via the **Call Stack**, but offloads asynchronous I/O (timers, network requests, file access) to browser Web APIs or Node's C++ **libuv thread pool**. When an asynchronous operation completes, its callback is placed in the **Callback Queue** (or **Microtask Queue** for Promises). The **Event Loop** continually monitors the Call Stack and pushes queued callbacks onto the stack once it becomes empty.

#### Q1.6: What is the difference between \`==\` and \`===\` in JavaScript?
- **Answer:** \`==\` performs **loose equality** with implicit type coercion (e.g. \`'5' == 5\` is true). \`===\` performs **strict equality** without type coercion, checking both value and type (e.g. \`'5' === 5\` is false). Strict equality is universally preferred in production code to prevent coercion bugs.

---

### Topic 2: Node.js Fundamentals

#### Q2.1: What is Node.js, and how does it differ from browser-based JavaScript?
- **Answer:** Node.js is an open-source, cross-platform JavaScript runtime built on Chrome's **V8 JavaScript engine**. Unlike the browser, Node.js has no DOM, \`window\`, or UI rendering engine. Instead, it provides native operating system bindings through C++ and the **libuv** library for filesystem access, networking, binary buffers, and process control.

#### Q2.2: What is the role of \`package.json\` and \`package-lock.json\`?
- **Answer:** \`package.json\` defines project metadata, npm scripts, and semver dependency ranges (e.g. \`^5.3.0\`). \`package-lock.json\` records the exact, deterministic dependency tree (exact version, resolved download URL, and cryptographic SHA-512 integrity hash), guaranteeing identical installations across all machines.

#### Q2.3: What is the difference between CommonJS and ES Modules in Node.js?
- **Answer:** **CommonJS (CJS)** uses synchronous \`require()\` and \`module.exports\`, evaluated at runtime. **ES Modules (ESM)** use \`import\` and \`export\`, parsed and statically analyzed at compile time before execution.
- **TechMart Reference:** TechMart demonstrates **both**: the backend uses CommonJS (\`backend/\`), while the modern React client uses native ES Modules (\`client/package.json\` specifies \`"type": "module"\`).

#### Q2.4: What is the libuv library in Node.js?
- **Answer:** libuv is a multi-platform C library that powers Node's event loop and asynchronous I/O. It provides an abstraction over OS event mechanisms (epoll on Linux, kqueue on macOS, IOCP on Windows) and manages a default thread pool of 4 worker threads for CPU-intensive tasks like crypto and filesystem I/O.

#### Q2.5: What are process environment variables in Node.js and how are they accessed?
- **Answer:** Environment variables are key-value pairs provided by the operating system to configure running processes without hardcoding secrets in source code. In Node.js, they are exposed globally on the \`process.env\` object and populated from \`.env\` files using the \`dotenv\` package.
- **TechMart Reference:** Centralized in \`backend/config/environment.js\`.

#### Q2.6: What is the purpose of npm scripts in \`package.json\`?
- **Answer:** npm scripts provide standardized, cross-platform aliases for common terminal workflows. They allow developers to execute complex CLI commands without memorizing long paths.
- **TechMart Reference:** \`npm start\` runs \`node backend/server.js\`, \`npm test\` runs \`node test/runAllTests.js\`, and \`npm run seed:admin\` runs \`node backend/utils/seedAdmin.js\`.

---

### Topic 3: Node.js Core Modules

#### Q3.1: How does TechMart demonstrate the Node.js native \`http\` module?
- **Answer:** While Express provides application routing, \`backend/server.js\` uses Node's native \`http\` module to instantiate the server: \`const server = http.createServer(app)\`. This demonstrates raw server lifecycle control, socket connection keep-alives, and graceful shutdown handling.

#### Q3.2: Why use Node.js Streams instead of \`fs.readFile()\` for large files?
- **Answer:** \`fs.readFile()\` loads an entire file into RAM at once, which can quickly exhaust server memory and block the event loop for large datasets. **Streams** process data sequentially in small chunks (buffers), piping data directly from source to destination via \`.pipe()\`.
- **TechMart Reference:** \`backend/routes/coreDemoRoutes.js\` exposes \`GET /api/demo/stream-products\`, streaming catalogue data directly to the HTTP response via \`fs.createReadStream().pipe(res)\`.

#### Q3.3: What is a Node.js Buffer, and why is it necessary?
- **Answer:** JavaScript was originally designed only for strings, not binary data. Node.js introduced the global \`Buffer\` class to represent fixed-size raw memory allocations outside the V8 heap. Buffers are essential for reading binary files, processing TCP network streams, and handling image uploads.
- **TechMart Reference:** Demonstrated at \`GET /api/demo/buffer-demo\` using \`Buffer.alloc()\` and \`Buffer.from()\`.

#### Q3.4: How does TechMart demonstrate the Node.js \`crypto\` module?
- **Answer:** TechMart uses \`crypto\` for cryptographically secure random bytes (\`crypto.randomBytes(16)\`), collision-resistant Multer image filenames, SHA-256 message digests, and RFC4122 cryptographic UUID generation.
- **TechMart Reference:** Demonstrated at \`GET /api/demo/crypto-demo\` and in \`backend/middleware/uploadMiddleware.js\`.

#### Q3.5: What is the EventEmitter class, and how does it implement the Observer pattern?
- **Answer:** \`EventEmitter\` is a core Node.js class that facilitates decoupled, event-driven communication. An object emits named events via \`.emit(eventName, data)\`, and interested functions listen via \`.on(eventName, callback)\`.
- **TechMart Reference:** \`backend/events/authEvents.js\` and \`productEvents.js\` emit audit events (\`userRegistered\`, \`productCreated\`) that log audit trails without coupling logging code to route controllers.

#### Q3.6: How does TechMart prevent Path Traversal attacks when handling files?
- **Answer:** When reading or deleting files, attackers might supply malicious paths like \`../../etc/passwd\`. \`backend/services/storageService.js\` uses \`path.basename()\` to strip path prefixes, resolves the path using \`path.resolve()\`, and verifies that the resolved path strictly starts with the allowed directory using \`resolvedPath.startsWith(allowedDir)\`.

---

### Topic 4: Express.js & Middleware

#### Q4.1: What is Express.js, and why is it called a "routing and middleware web framework"?
- **Answer:** Express is a minimal, unopinionated framework that sits on top of Node's \`http\` module. It organizes request handling into a sequential pipeline of **middleware functions** that inspect, transform, or reject requests before delegating to modular **routers** matching HTTP verbs and paths.

#### Q4.2: What are the three parameters of standard Express middleware, and what does \`next()\` do?
- **Answer:** \`(req, res, next)\`. \`req\` represents the HTTP request, \`res\` represents the HTTP response, and \`next\` is a callback that passes control to the next middleware in the pipeline. If a middleware does not call \`next()\` and does not end the response, the client hangs indefinitely.

#### Q4.3: How does Express distinguish error-handling middleware from regular middleware?
- **Answer:** Express identifies error-handling middleware strictly by its **4-argument function signature**: \`(err, req, res, next)\`. If an argument is omitted, Express treats it as regular middleware. When an error is passed to \`next(err)\`, Express skips all remaining regular middleware and directly executes the error handler.
- **TechMart Reference:** Implemented in \`backend/middleware/errorMiddleware.js\`.

#### Q4.4: What is the purpose of \`express.json({ limit: '1mb' })\`?
- **Answer:** It parses incoming request streams containing JSON payloads and populates \`req.body\` as a JavaScript object. The \`limit: '1mb'\` option protects against Denial of Service (DoS) attacks by rejecting excessively large payloads with \`413 Payload Too Large\`.

#### Q4.5: What is CORS, and how does TechMart configure it?
- **Answer:** Cross-Origin Resource Sharing (CORS) is a browser security mechanism that restricts web pages from making cross-origin HTTP requests. In \`backend/server.js\`, TechMart dynamically reflects the trusted \`origin\` header and sets \`Access-Control-Allow-Credentials: true\`. Wildcard \`*\` is strictly avoided because browsers reject credentials (cookies) when \`*\` is used.

#### Q4.6: How does Express modular routing work via \`express.Router()\`?
- **Answer:** \`express.Router()\` creates isolated mini-applications capable of performing middleware and routing functions. Routers are mounted at specific base paths in \`server.js\` (e.g. \`app.use('/api/auth', authRoutes)\`), creating clean, maintainable route boundaries.

---

### Topic 5: REST APIs & CRUD Operations

#### Q5.1: What are the core architectural constraints of a RESTful API?
- **Answer:**
  1. **Statelessness:** Each request must contain all information necessary to process it; no server-side session state is required to understand the request.
  2. **Client-Server Separation:** UI concerns are separated from data storage concerns.
  3. **Uniform Interface:** Standard HTTP verbs (GET, POST, PUT, PATCH, DELETE) operate on clear resource URIs (e.g. \`/api/products\`).
  4. **Layered System:** The client cannot tell whether it is connected directly to the end server or an intermediate proxy.

#### Q5.2: What is the difference between \`PUT\` and \`PATCH\` in REST API design?
- **Answer:** **\`PUT\`** represents a complete replacement of the target resource; any field omitted in the request body is typically reset to null or its default. **\`PATCH\`** represents a partial mutation; only the fields explicitly supplied in the payload are updated, leaving other fields intact.
- **TechMart Reference:** Both are implemented in \`backend/controllers/productController.js\`.

#### Q5.3: What is the difference between Route Parameters and Query Parameters?
- **Answer:** **Route parameters** (\`/api/products/:id\`) identify a specific resource by its unique identifier. **Query parameters** (\`/api/products?category=Electronics&sortBy=price-asc\`) are optional key-value pairs used for filtering, sorting, searching, or paginating a resource collection.

#### Q5.4: What is the purpose of an HTTP \`201 Created\` response versus \`200 OK\`?
- **Answer:** \`200 OK\` indicates general success for operations like retrieval or updates. \`201 Created\` specifically confirms that a new persistent resource was successfully generated as a result of the request (e.g. User Registration, Product Creation, Order Placement).

#### Q5.5: How does the TechMart API structure paginated responses?
- **Answer:** Instead of returning raw arrays that could transfer megabytes of data, paginated endpoints return a structured envelope:
  \`\`\`json
  {
    "products": [ ... ],
    "page": 1,
    "limit": 10,
    "total": 33,
    "totalPages": 4
  }
  \`\`\`

#### Q5.6: Why should API responses never expose internal database identifiers like \`_id\` and \`__v\`?
- **Answer:** Exposing database-specific internals leaks backend implementation details, increases payload size unnecessarily, and tightly couples frontend consumers to a specific database engine. TechMart uses Mongoose \`toJSON\` transformation hooks to map internal \`customId\` to \`id\` and completely delete \`_id\` and \`__v\`.

---

### Topic 6: Authentication, JWT, bcrypt & RBAC

#### Q6.1: What is the structure of a JSON Web Token (JWT)?
- **Answer:** A JWT consists of three Base64URL-encoded strings separated by dots:
  1. **Header:** Algorithm and token type (e.g. \`{ "alg": "HS256", "typ": "JWT" }\`).
  2. **Payload:** Claims containing user identity and metadata (e.g. \`{ "id": "usr_xxx", "role": "customer" }\`).
  3. **Signature:** Cryptographic hash generated by signing \`Base64(Header) + "." + Base64(Payload)\` using the secret key (\`JWT_SECRET\`).

#### Q6.2: Why does TechMart store JWTs in an \`HttpOnly\` cookie instead of browser \`localStorage\`?
- **Answer:** Any data stored in \`localStorage\` can be read by any JavaScript running on the page (\`localStorage.getItem()\`). If the application suffers an XSS vulnerability (e.g. a compromised third-party script), the attacker can steal the JWT. An **\`HttpOnly\` cookie** is physically inaccessible to JavaScript, completely neutralizing XSS token theft.

#### Q6.3: How does \`bcrypt\` work, and why is it superior to SHA-256 for passwords?
- **Answer:** SHA-256 is an ultra-fast hashing algorithm; specialized GPUs can test billions of SHA-256 hashes per second. **bcrypt** is an adaptive, slow hashing algorithm that incorporates an automatic cryptographic **salt** (defeating rainbow tables) and a **work factor (cost parameter)** (e.g. 10 rounds = $2^{10} = 1,024$ iterations), introducing deliberate computational cost that makes brute-force attacks infeasible.

#### Q6.4: What is the difference between Authentication and Authorization?
- **Answer:** **Authentication (401 Unauthorized)** verifies *who you are* (verifying credentials or token validity). **Authorization (403 Forbidden)** determines *what you are allowed to do* (verifying whether an authenticated user has the required role, like \`admin\`).

#### Q6.5: How does TechMart implement Role-Based Access Control (RBAC)?
- **Answer:** \`backend/middleware/roleMiddleware.js\` provides a higher-order middleware factory: \`authorizeRoles(...allowedRoles)\`. It inspects \`req.user.role\`. If the user's role is not included in the allowed list, execution is halted immediately and a \`403 Forbidden\` JSON response is returned.

#### Q6.6: How does session logout work with stateless JWTs in TechMart?
- **Answer:** When \`POST /api/auth/logout\` is invoked:
  1. The server issues a \`Set-Cookie\` header that expires and clears \`techmart_token\`.
  2. \`authService.js\` adds the token to an in-memory revocation blocklist (\`revokedTokens\` Set), ensuring that even if an attacker copied the token string, it is rejected upon subsequent requests.

---

### Topic 7: MongoDB & Mongoose ODM

#### Q7.1: What is MongoDB, and how does a document database differ from a relational SQL database?
- **Answer:** MongoDB is a NoSQL document database that stores data in flexible, JSON-like **BSON** (Binary JSON) documents. Unlike SQL databases with rigid tabular schemas and foreign keys, MongoDB supports dynamic schemas, nested objects, and embedded arrays, facilitating hierarchical data representation without expensive multi-table joins.

#### Q7.2: What is Mongoose, and what advantages does an ODM provide?
- **Answer:** Mongoose is an **Object Data Modeling (ODM)** library for MongoDB and Node.js. It provides schema validation, type casting, query building, lifecycle middleware hooks, virtual properties, and business logic encapsulation at the application layer.

#### Q7.3: What is a Compound Index in MongoDB, and what is the "Equality, Sort, Range" (ESR) rule?
- **Answer:** A compound index indexes multiple fields within a single B-tree data structure. The ESR rule states that compound index fields should be ordered:
  1. **Equality:** Fields queried with exact values first.
  2. **Sort:** Fields determining sort order second.
  3. **Range:** Fields filtered with range operators (\`$gt\`, \`$lt\`) last.
- **TechMart Reference:** \`productSchema.index({ category: 1, price: 1 })\` matches category browsing sorted by price.

#### Q7.4: What is a Sparse Index, and how does TechMart use it for idempotency?
- **Answer:** A standard unique index creates index entries for every document, treating missing fields as \`null\` (and thus allowing only one document with a missing field). A **Sparse Index** only indexes documents that actually contain the indexed field.
- **TechMart Reference:** \`orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true })\` enforces uniqueness for orders with an idempotency key while ignoring documents that do not have one.

#### Q7.5: What are Mongoose Virtual Properties?
- **Answer:** Virtuals are document attributes that can be read and set but are **not persisted** to MongoDB storage.
- **TechMart Reference:** \`User.js\` defines a virtual \`id\` getter that returns \`this.customId\`. When serialized with \`toJSON: { virtuals: true }\`, API responses include \`id\` while internal \`customId\` is hidden.

#### Q7.6: When should data be Embedded versus Referenced in MongoDB?
- **Answer:** **Embed** when data is strictly bounded, queried together, and requires transactional snapshotting (e.g. \`order.items\` and \`shippingAddress\`). **Reference** when data is unbounded, updated independently, or queried in multiple contexts (e.g. \`user.wishlist\` storing product IDs).

---

### Topic 8: React Fundamentals & Vite

#### Q8.1: What is the Virtual DOM, and how does React's reconciliation algorithm work?
- **Answer:** The Virtual DOM is a lightweight JavaScript object representation of the real DOM kept in memory. When state changes occur, React creates a new virtual DOM tree and compares it with the previous tree using a heuristic $O(N)$ **diffing algorithm** called **Reconciliation**. It computes the minimal set of real DOM operations necessary and applies them in a batch.

#### Q8.2: Why use Vite instead of Create React App (CRA)?
- **Answer:** CRA bundles the entire application using Webpack before starting the dev server, causing slow startup times as projects grow. **Vite** leverages native browser **ES Modules (ESM)** in development, serving source code on demand without bundling. For production builds, Vite uses **Rollup**, generating highly optimized chunks in seconds.

#### Q8.3: What are the Rules of Hooks in React?
- **Answer:**
  1. **Only call hooks at the top level:** Do not call hooks inside loops, conditions, or nested functions, ensuring that React preserves hook state across multiple renders.
  2. **Only call hooks from React function components or custom hooks:** Never call hooks from standard regular JavaScript functions.

#### Q8.4: What is the difference between Props and State?
- **Answer:** **Props** (short for properties) are immutable inputs passed down from parent components to child components. **State** is internal, mutable data managed within the component that triggers a re-render when updated via state setter functions.

#### Q8.5: Why must React list items have a unique \`key\` prop?
- **Answer:** Keys give elements a stable identity across renders. During reconciliation, React uses the \`key\` to match elements in the old tree with elements in the new tree. Using stable IDs (like \`product.id\`) allows React to insert, move, or delete items efficiently without re-rendering the entire list.

#### Q8.6: What is the purpose of React 18 \`StrictMode\`?
- **Answer:** \`StrictMode\` is a development-only tool that highlights potential side-effect issues. In React 18, it intentionally mounts, unmounts, and re-mounts components a second time to ensure that cleanup functions (in \`useEffect\`) are properly implemented and resilient to concurrent rendering.

---

### Topic 9: Context API, useReducer & Custom Hooks

#### Q9.1: What is "Prop Drilling", and how does the React Context API solve it?
- **Answer:** Prop drilling occurs when data must be passed through multiple intermediate components that do not need the data themselves, merely to reach a deeply nested child. The **Context API** provides a way to share values across the entire component tree, allowing any component to consume data directly via \`useContext()\`.

#### Q9.2: When should \`useReducer\` be chosen over \`useState\`?
- **Answer:** \`useReducer\` is preferred when:
  1. State logic is complex and involves multiple sub-values.
  2. The next state depends heavily on the previous state.
  3. Multiple actions can trigger different modifications of the same state shape.
  4. Business logic needs to be extracted into a pure, testable function outside the component.
- **TechMart Reference:** \`client/src/context/CartContext.jsx\` uses \`cartReducer\`.

#### Q9.3: What is a Pure Function, and why must React reducers be pure?
- **Answer:** A pure function is a function that:
  1. Given the same inputs, always returns the exact same output.
  2. Has **zero side effects** (does not mutate arguments, make network calls, or write to external storage).
  React reducers must be pure so that state transitions are predictable, time-travel debugging works, and concurrent rendering does not produce inconsistencies.

#### Q9.4: What is the purpose of \`useMemo\` and \`useCallback\`?
- **Answer:**
  - **\`useMemo\`**: Caches the result of an expensive calculation between renders: \`const val = useMemo(() => compute(), [deps])\`.
  - **\`useCallback\`**: Caches a function definition between renders to prevent unnecessary re-renders of child components that depend on reference equality: \`const fn = useCallback(() => {}, [deps])\`.

#### Q9.5: How does TechMart demonstrate a Custom Hook?
- **Answer:** Custom hooks are JavaScript functions whose names start with \`use\` and that call other hooks. They encapsulate reusable stateful logic.
- **TechMart Reference:** \`useAuth.js\`, \`useCart.js\`, and \`useWishlist.js\` consume their respective contexts, enforce that they are used within their provider, and expose state and action dispatchers cleanly.

#### Q9.6: How does \`WishlistContext\` achieve $O(1)$ membership lookup?
- **Answer:** Checking whether a product is in a wishlist array using \`wishlist.some(item => item.id === id)\` takes $O(N)$ linear time. \`WishlistContext.jsx\` uses \`useMemo\` to convert the wishlist into a JavaScript \`Set\` of IDs: \`new Set(wishlist.map(i => i.id))\`. Checking \`wishlistIds.has(productId)\` runs in $O(1)$ constant time.

---

### Topic 10: Full-Stack Integration

#### Q10.1: How does the React development server communicate with Express on port 3000 without CORS issues?
- **Answer:** \`client/vite.config.js\` configures a **reverse proxy**. When the React app sends requests to \`/api\` or \`/uploads\`, the browser connects to port 5173 (same origin). The Vite development server intercepts these requests and proxies them behind the scenes to \`http://localhost:3000\`. Because the browser only communicates with port 5173, same-origin policy is satisfied.

#### Q10.2: Why is \`credentials: 'include'\` critical in \`client/src/services/api.js\`?
- **Answer:** By default, the browser Fetch API does not send or store cookies for cross-origin or proxied requests. Setting \`credentials: 'include'\` instructs the browser to always transmit HttpOnly session cookies (\`techmart_token\`) and store incoming \`Set-Cookie\` headers.

#### Q10.3: How does TechMart handle asynchronous loading and error states in React?
- **Answer:** Components maintain three complementary state variables: \`data\`, \`loading\`, and \`error\`. When an API call begins, \`setLoading(true)\` renders a spinner. If the call succeeds, \`setData()\` renders the content. If the call fails, \`setError(err.message)\` renders an error alert with a retry button.

#### Q10.4: What is an Optimistic UI Update, and where does TechMart demonstrate it?
- **Answer:** An optimistic UI update immediately updates the client interface before the server responds, assuming the network request will succeed.
- **TechMart Reference:** When toggling a wishlist heart, \`WishlistContext\` immediately updates the heart icon to red. If the backend POST request fails, the context catches the error and rolls back the state to an outline heart.

#### Q10.5: How does the application prevent memory leaks when components unmount during an active fetch request?
- **Answer:** In \`useEffect\` hooks, a boolean flag (\`let isMounted = true\`) is established. When the async promise resolves, state setters are only executed if \`isMounted\` is true. The cleanup function sets \`isMounted = false\` upon unmount, preventing React state update warnings on unmounted components.

#### Q10.6: How are protected routes structured in React Router?
- **Answer:** \`client/src/components/ProtectedRoute.jsx\` acts as a wrapper element around protected page components. It checks \`useAuth()\`. If \`isLoading\`, it renders a loading indicator. If \`!isAuthenticated\`, it returns \`<Navigate to="/login" state={{ from: location }} replace />\`. If a \`requiredRole\` is specified and the user's role does not match, it redirects to \`/\`.

---

### Topic 11: Wishlist, Cart & Checkout Integrity

#### Q11.1: Why does TechMart ignore client-supplied prices during checkout?
- **Answer:** In client-server architectures, any code running in the browser can be manipulated via browser DevTools, proxy scripts (Burp Suite), or modified HTTP payloads. If the backend trusted a client-supplied \`totalAmount\`, an attacker could buy a ₹14,999 item for ₹1. TechMart's backend fetches the authoritative price directly from MongoDB and recalculates all line totals independently.

#### Q11.2: What is TechMart's Option A shipping policy?
- **Answer:**
  1. If order subtotal $< ₹3,000 \rightarrow$ charge a flat delivery fee of ₹150.
  2. If order subtotal $\ge ₹3,000 \rightarrow$ delivery is completely free (₹0).
  3. The threshold is determined using the server-calculated product subtotal before shipping is added.

#### Q11.3: What is an Idempotency Key, and how does it prevent double-charging?
- **Answer:** An idempotency key is a unique token generated by the client for a specific transaction attempt. If network lag causes a user to click "Place Order" twice, or if a network timeout causes a retry, both requests carry the same key. The server detects the key in the database and returns the already-created order snapshot without charging the customer or creating a duplicate record.

#### Q11.4: How does TechMart implement idempotency keys?
- **Answer:**
  1. \`client/src/pages/Checkout.jsx\` generates \`idem_\` + \`crypto.randomUUID()\`.
  2. It reuses the same key across logical retries of the same form.
  3. It resets the key if cart items change.
  4. \`backend/models/Order.js\` enforces a **sparse unique index** on \`idempotencyKey\`.
  5. If duplicate error 11000 occurs, \`orderService.js\` catches it and returns the existing order snapshot.

#### Q11.5: How does the Cart Drawer visually reinforce the shipping policy?
- **Answer:** \`CartDrawer.jsx\` calculates \`remainingForFreeShipping = Math.max(0, 3000 - totalPrice)\`. It displays a live animated progress bar (\`meter-fill\`). If the subtotal is under ₹3,000, it encourages upselling: *"Add ₹X more for FREE Delivery"*. Once ₹3,000 is reached, it displays: *"Congratulations! Your order qualifies for FREE Delivery"*.

#### Q11.6: Does placing an order decrement an inventory stock counter in TechMart?
- **Answer:** **No.** In TechMart, stock availability is governed by a boolean flag (\`inStock\`). \`orderService.js\` validates that \`product.inStock !== false\`. It does not decrement numeric quantities because stock quantity tracking was not in the scope of this project.

---

### Topic 12: Security, Validation & Error Handling

#### Q12.1: What is Cross-Site Scripting (XSS), and how does TechMart defend against it?
- **Answer:** XSS occurs when malicious scripts are injected into trusted websites. TechMart defends against XSS in two ways:
  1. **Stored XSS:** \`backend/middleware/validationMiddleware.js\` sanitizes all incoming strings, stripping HTML tags and escaping special characters.
  2. **Token Theft:** JWTs are stored in **HttpOnly cookies**, preventing malicious JavaScript from reading the session token.

#### Q12.2: What is Cross-Site Request Forgery (CSRF), and how does TechMart mitigate it?
- **Answer:** CSRF occurs when an unauthorized command is transmitted from a user that the web application trusts. TechMart sets \`SameSite=Lax\` on authentication cookies, instructing browsers not to send the cookie on cross-site subrequests (such as malicious image embeds or form posts from external domains).

#### Q12.3: How does TechMart prevent NoSQL Injection attacks?
- **Answer:** NoSQL injection occurs when unvalidated user objects containing MongoDB operators (like \`{ "$gt": "" }\`) are passed directly into database queries. TechMart prevents this by strictly parsing and validating input types (ensuring strings are strings and numbers are numbers) and utilizing Mongoose schemas that cast inputs strictly to their defined types.

#### Q12.4: How does TechMart prevent Regex Injection (ReDoS)?
- **Answer:** When building dynamic regular expressions for search queries, an attacker could supply catastrophic backtracking patterns (e.g. \`(a+)+$\`). \`backend/services/productService.js\` runs all user search queries through \`escapeRegex(text)\`, escaping special regex characters before passing them to MongoDB.

#### Q12.5: What happens when an unhandled syntax error occurs (e.g. malformed JSON in a request)?
- **Answer:** \`express.json()\` throws a \`SyntaxError\`. Express skips all normal route handlers and passes the error to \`backend/middleware/errorMiddleware.js\`. The centralized error handler intercepts the \`SyntaxError\`, formats a clean JSON payload (\`{ "success": false, "message": "Malformed JSON in request body." }\`), and returns HTTP \`400 Bad Request\` without crashing the server.

#### Q12.6: Why should stack traces never be returned to clients in production?
- **Answer:** Stack traces reveal internal directory structures, filenames, database libraries, and line numbers. Attackers use this information to identify vulnerabilities and library versions. TechMart's centralized error handler checks \`config.isProduction\` and completely suppresses internal stack traces in production responses.

---

### Topic 13: Testing & Debugging

#### Q13.1: How does the TechMart test suite guarantee that production database records are never deleted?
- **Answer:** \`test/helpers.js\` overrides environment variables during test startup. Tests run on a dedicated port (\`4001\`) and connect strictly to the **\`techmart_test\`** database on MongoDB Atlas. Furthermore, file-based tests override file paths to \`test/fixtures/users.test.json\` and \`products.test.json\`. Production \`techmart\` records are physically untouched.

#### Q13.2: What is the difference between Unit Testing and Integration Testing?
- **Answer:** **Unit testing** tests individual functions or classes in complete isolation from external systems. **Integration testing** tests how multiple modules work together across network boundaries, database connections, and HTTP pipelines. TechMart's 141-assertion test suite is primarily an **end-to-end integration test suite**.

#### Q13.3: How do we test boundary conditions in TechMart's shipping policy?
- **Answer:** \`test/orders.test.js\` tests three precise boundary values:
  1. **₹2,999.99 (Boundary Below):** Asserts that shipping fee is exactly ₹150 and total is ₹3,149.99.
  2. **₹3,000.00 (Boundary Exact):** Asserts that shipping fee is exactly ₹0 and total is ₹3,000.00.
  3. **₹3,000.01 (Boundary Above):** Asserts that shipping fee is exactly ₹0 and total is ₹3,000.01.

#### Q13.4: How does ESLint improve code quality in TechMart?
- **Answer:** ESLint performs static code analysis to detect syntax errors, undeclared variables, unused imports, and anti-patterns before runtime. Running \`npm run lint\` validates the entire backend against ES2022 standards with zero warnings.

#### Q13.5: What tools are available to test TechMart's REST APIs?
- **Answer:**
  1. The automated test suite: \`npm test\`.
  2. The VS Code REST Client file: \`techmart-api-tests.http\`.
  3. The pre-configured Postman collection: \`postman/TechMart_API.postman_collection.json\`.

#### Q13.6: How do you debug an \`ECONNREFUSED\` error in the React client?
- **Answer:** \`ECONNREFUSED\` means the client attempted to connect to a port where no server is listening. In TechMart, this occurs if the Vite dev server (port 5173) is running, but the Express backend (port 3000) was not started. Start the backend with \`npm start\` in a separate terminal.

---

### Topic 14: Project Architecture & Design Decisions

#### Q14.1: Why did the team choose a 3-tier architecture (Controllers $\rightarrow$ Services $\rightarrow$ Models) for the backend?
- **Answer:**
  - **Controllers** handle HTTP-specific concerns (reading headers, extracting parameters, setting status codes).
  - **Services** contain pure business logic (financial calculations, shipping rules, password hashing) and can be tested or reused independently of Express.
  - **Models** encapsulate database schemas, validation rules, and indexing.
  This separation ensures that if the framework or database changes, business logic remains unaffected.

#### Q14.2: Why did we maintain the older vanilla storefront on port 3000 alongside the React app on port 5173?
- **Answer:** Preserving the vanilla storefront in \`frontend/\` proves that the backend refactoring was **100% backwards-compatible**. It allows examiners to directly contrast the CE-1 implementation with the CE-2 React implementation on the same machine.

#### Q14.3: Why was MongoDB chosen over a relational SQL database like PostgreSQL or MySQL?
- **Answer:**
  1. **Polymorphic Catalogue:** TechMart sells both standard electronics and apparel with size variants (\`['S', 'M', 'L']\`). Document databases store polymorphic structures naturally without complex polymorphic SQL join tables.
  2. **Immutable Transaction Snapshots:** Storing nested order items and delivery addresses as embedded subdocuments inside an Order matches e-commerce access patterns perfectly.
  3. **Rapid Iteration:** JSON-like BSON documents allowed seamless migration from initial JSON files.

#### Q14.4: What is the purpose of the \`idempotencyKey\` in e-commerce?
- **Answer:** On mobile or poor internet connections, requests can drop after the server processed them but before the client receives the response. Without idempotency, a user retrying would be charged twice. The idempotency key ensures that repeated requests with the same key return the existing transaction.

#### Q14.5: How does the application handle responsive typography and layout?
- **Answer:** TechMart uses a mobile-first responsive strategy in \`client/src/index.css\`:
  - Fluid grid layouts using \`repeat(auto-fit, minmax(280px, 1fr))\`.
  - CSS custom properties (variables) for consistent spacing and typography scales.
  - Media queries targeting tablets (768px) and mobile devices (480px).

#### Q14.6: If you had another month to work on TechMart, what feature would you implement next?
- **Answer:**
  1. Integrate a live payment gateway (Razorpay or Stripe) using webhook event listeners.
  2. Implement an automated email notification service using Nodemailer and Redis job queues.
  3. Add a full GUI administrative product management interface with Multer image upload drag-and-drop directly in the React Admin Dashboard.

---

## Practical Code-Tracing Scenarios

### Code Trace 1: What happens when a user clicks "Log In"?
1. **User Action:** Customer enters \`dev.patel@example.com\` / \`Password123!\` in \`client/src/pages/Login.jsx\` and submits the form.
2. **Client Dispatch:** \`Login.jsx\` calls \`login({ email, password })\` exposed by \`useAuth()\`.
3. **API Client:** \`client/src/services/api.js\` issues \`POST /api/auth/login\` with JSON payload and \`credentials: 'include'\`.
4. **Proxy:** Vite proxy on port 5173 intercepts \`/api\` and forwards the request to \`http://localhost:3000/api/auth/login\`.
5. **Express Routing:** \`backend/server.js\` dispatches to \`backend/routes/authRoutes.js\`, which invokes \`authController.login\`.
6. **Domain Service:** \`backend/services/authService.js\` queries \`User.findOne({ email }).select('+passwordHash')\`.
7. **Password Verification:** \`authService.js\` invokes \`bcrypt.compare(candidatePassword, user.passwordHash)\`.
8. **Token Generation:** Upon match, \`authService.js\` creates a signed JWT containing \`{ id, email, name, role }\` signed with \`JWT_SECRET\`.
9. **Cookie Setting:** \`authController.js\` sets cookie \`techmart_token\` with flags \`HttpOnly\`, \`SameSite=Lax\`, \`Path=/\`.
10. **Client Hydration:** \`AuthContext.jsx\` receives the user profile and updates \`setUser(user)\`. React Router redirects to the target page.

### Code Trace 2: How does the backend prevent a user from buying a ₹14,999 item for ₹1?
1. **Attacker Action:** A malicious user opens DevTools and edits the cart payload in JavaScript to \`{ productId: "prod-1", price: 1 }\`.
2. **Payload Submission:** \`client/src/services/api.js\` transmits the altered payload to \`POST /api/orders\`.
3. **Controller Delegation:** \`orderController.js\` forwards \`req.body.items\` to \`orderService.createOrder\`.
4. **Authoritative Lookup:** In \`orderService.js\` (lines 135-160), the service extracts \`item.productId\` and executes \`Product.findOne({ customId: item.productId })\` directly against MongoDB Atlas.
5. **Price Overwrite:** The service reads \`const unitPrice = Number(product.price)\` directly from the database record (₹14,999).
6. **Total Recalculation:** The service computes \`lineTotal = unitPrice * item.quantity\` and accumulates the true subtotal. The client-supplied \`price: 1\` is discarded and never used.

---

## Common Mistakes & Pitfalls to Avoid in the Viva

1. **DON'T say passwords are encrypted.**
   - *Correction:* Passwords are **one-way hashed** using bcrypt with 10 salt rounds. Encryption is reversible with a key; hashing is irreversible.
2. **DON'T say JWT tokens are stored in \`localStorage\`.**
   - *Correction:* JWT tokens are stored exclusively in **HttpOnly cookies** to prevent XSS theft. \`localStorage\` is only used for the non-sensitive cart items.
3. **DON'T say the database decrements inventory counts on purchase.**
   - *Correction:* Inventory availability in TechMart is governed by a boolean flag (\`inStock\`). The application validates stock availability before placing an order but does not decrement a numeric counter.
4. **DON'T say the Admin Dashboard has full visual CRUD forms.**
   - *Correction:* The React Admin Dashboard is an **RBAC monitoring and metrics console**. Product mutations and Multer image uploads are implemented as **backend REST API endpoints** protected by \`authorizeRoles('admin')\`.
5. **DON'T say taxes or GST are calculated.**
   - *Correction:* TechMart strictly implements the **Option A shipping policy** (₹150 under ₹3,000; free at ₹3,000+). Zero invented taxes or GST are calculated.

---

# PART 13 — Quick Revision Sheets & Pitch Scripts

## 13.1 One-Page Project Snapshot
- **Project Name:** TechMart (Sable)
- **Architecture:** 3-Tier Enterprise Full-Stack Web Application (Dual Storefront)
- **Frontend Stack:** React 18.3, Vite 6.0, React Router 6.28, Context API, useReducer
- **Backend Stack:** Node.js 24.13, Express 5.3, Multer 2.5, bcryptjs 3.0, jsonwebtoken 9.0
- **Database:** MongoDB Atlas (Cloud Cluster \`ac-usdjbhd\`, Mongoose 9.12)
- **Active Ports:** \`3000\` (Express Backend & Vanilla Storefront), \`5173\` (React Vite Dev Server)
- **Test Suite:** 141 Automated Assertions, Isolated Port \`4001\`, Database \`techmart_test\` (100% Pass)
- **Administrator:** \`admin@techmart.in\` / \`admin1234\`

## 13.2 File & Module Directory Cheat Sheet
- **Entry Points:** \`backend/server.js\` (Backend), \`client/src/main.jsx\` (React)
- **Configuration:** \`backend/config/environment.js\`, \`backend/config/database.js\`, \`client/vite.config.js\`
- **Database Models:** \`backend/models/User.js\`, \`Product.js\`, \`Order.js\`
- **Core Services:** \`backend/services/authService.js\`, \`productService.js\`, \`orderService.js\`, \`wishlistService.js\`
- **State Contexts:** \`client/src/context/AuthContext.jsx\`, \`CartContext.jsx\`, \`WishlistContext.jsx\`
- **Master CSS:** \`client/src/index.css\`

## 13.3 Critical API Endpoints Cheat Sheet
- \`POST /api/auth/register\` $\rightarrow$ Register customer (201 Created)
- \`POST /api/auth/login\` $\rightarrow$ Login & set HttpOnly cookie (200 OK)
- \`GET /api/auth/me\` $\rightarrow$ Verify active session (200 OK)
- \`GET /api/products\` $\rightarrow$ Search, filter, and paginate products (200 OK)
- \`GET /api/clothing\` $\rightarrow$ Browse polymorphic fashion catalogue (200 OK)
- \`POST /api/wishlist\` $\rightarrow$ Atomic add to user wishlist (200 OK)
- \`POST /api/orders\` $\rightarrow$ Authoritative checkout & Option A shipping (201 Created)
- \`GET /api/orders\` $\rightarrow$ Paginated customer order history (200 OK)
- \`POST /api/products\` $\rightarrow$ Admin create product (201 Created, RBAC)
- \`POST /api/products/:id/image\` $\rightarrow$ Admin Multer upload (200 OK, RBAC)

## 13.4 Database Schema Summary
- **User:** \`customId\`, \`name\`, \`email\` (unique), \`role\` ('customer'|'admin'), \`passwordHash\` (hidden), \`wishlist\` (array of IDs).
- **Product:** \`customId\`, \`name\`, \`catalogType\` ('main'|'clothing'), \`category\`, \`price\`, \`inStock\`, \`image\`, apparel fields (\`department\`, \`sizes\`).
- **Order:** \`orderId\`, \`userId\`, \`items\` (embedded snapshot subdocuments), \`subtotal\`, \`shippingCharge\`, \`totalAmount\`, \`shippingAddress\` (embedded), \`idempotencyKey\` (sparse unique).

## 13.5 Authentication & Session Lifecycle Summary
1. User submits credentials via controlled form in \`Login.jsx\`.
2. Server verifies password using 10-round \`bcrypt.compare()\`.
3. Server issues stateless JWT signed with \`JWT_SECRET\`.
4. JWT stored in \`HttpOnly; SameSite=Lax\` cookie named \`techmart_token\`.
5. On refresh, \`AuthContext\` calls \`GET /api/auth/me\`; cookie is transmitted automatically.
6. Logout clears cookie and adds token to server-side revocation Set.

## 13.6 Checkout & Shipping Rules Summary
- **Option A Policy:**
  - Subtotal $< ₹3,000 \rightarrow$ ₹150 flat shipping fee.
  - Subtotal $\ge ₹3,000 \rightarrow$ Free delivery (₹0).
- **Integrity Rule:** All prices recalculated server-side from MongoDB. Client prices discarded.
- **Deduplication:** RFC4122 cryptographic UUID idempotency key defeats double-submissions.

## 13.7 CE-1 vs. CE-2 Core Differentiators
- **CE-1:** Flat JSON files, multi-page vanilla HTML/JS, DOM injection, 34 basic tests, port 3000.
- **CE-2:** MongoDB Atlas cloud database, Mongoose schemas, compound indexes, React 18 SPA, Vite 6, Context API, useReducer, HttpOnly JWT cookies, RBAC, Option A shipping, 141 automated tests.

## 13.8 Critical CLI & Terminal Commands
\`\`\`powershell
# 1. Start Express Backend (Port 3000)
npm start

# 2. Start React Frontend (Port 5173)
npm --prefix client run dev

# 3. Run 141-Assertion Automated Master Test Suite (Port 4001)
npm test

# 4. Run ESLint Code Quality Check
npm run lint

# 5. Build React Production Bundle
npm --prefix client run build

# 6. Seed / Reset Administrator Account
npm run seed:admin
\`\`\`

## 13.9 Top 25 Rapid-Fire Viva Questions
1. **What port does the backend run on?** Port 3000.
2. **What port does the React Vite app run on?** Port 5173.
3. **What database is used?** MongoDB Atlas cloud cluster (database: \`techmart\`).
4. **How are passwords stored?** Salted and hashed using bcrypt with 10 cost rounds.
5. **Where is the JWT stored?** In an \`HttpOnly\`, \`SameSite=Lax\` cookie (\`techmart_token\`).
6. **Why not localStorage for JWT?** To prevent token theft via Cross-Site Scripting (XSS).
7. **What is the shipping policy?** Option A: Flat ₹150 under ₹3,000 subtotal; free (₹0) at ₹3,000+.
8. **How does checkout prevent price tampering?** The server looks up prices in MongoDB and recalculates totals authoritatively.
9. **How are duplicate orders prevented?** Cryptographic UUID idempotency keys with a MongoDB sparse unique index.
10. **How is the shopping cart managed?** \`useReducer\` state pipeline persisted to \`localStorage\`.
11. **How is the wishlist persisted?** Saved to MongoDB via atomic \`$addToSet\` and \`$pull\` operators.
12. **How does the client communicate without CORS issues?** Vite reverse proxy forwards \`/api\` to port 3000.
13. **How is file upload handled?** Multer 2.5 with 5MB limit, MIME whitelisting, and disk storage in \`backend/uploads/\`.
14. **How are Node.js Streams demonstrated?** \`GET /api/demo/stream-products\` pipes JSON using \`fs.createReadStream().pipe(res)\`.
15. **How are Node.js Buffers demonstrated?** \`GET /api/demo/buffer-demo\` allocates binary memory and converts Hex/Base64.
16. **How does RBAC work?** \`authorizeRoles('admin')\` middleware rejects unauthorized customers with 403 Forbidden.
17. **How many test assertions exist?** 141 automated assertions with 100% pass rate.
18. **What database is used during tests?** \`techmart_test\` on isolated port 4001.
19. **What are the admin credentials?** \`admin@techmart.in\` with password \`admin1234\`.
20. **Is inventory quantity decremented on purchase?** No; stock is verified as boolean \`inStock !== false\`.
21. **What is the role of \`MainLayout.jsx\`?** Wraps pages with Header, CartDrawer, Outlet, and Footer.
22. **Why embed order items in Order documents?** To preserve an immutable transaction snapshot even if catalogue items change later.
23. **What is the purpose of \`escapeRegex\`?** To prevent Regular Expression Denial of Service (ReDoS) injection in search.
24. **How does Windows handle MongoDB SRV failures?** \`database.js\` automatically retries with public DNS resolvers (\`8.8.8.8\`).
25. **What happened to the State Lab?** It was completely removed in Stage 5; \`/state-demo\` now returns a clean 404 page.

---

## 13.10 Five-Minute Full Project Walkthrough Script

> *"Good morning, esteemed members of the evaluation committee. Today, our team is proud to present **TechMart**, an enterprise-grade luxury minimalist e-commerce platform built on React 18, Vite 6, Express 5, and MongoDB Atlas.*
> 
> *During CE-1, TechMart existed as a multi-page vanilla HTML/CSS prototype backed by flat JSON files. For CE-2, we undertook a complete architectural transformation:
> First, we migrated our data tier from volatile JSON files to **MongoDB Atlas cloud database** managed by **Mongoose 9 ODM**. We established polymorphic inventory schemas, compound indexing, full-text weighted search, and transactional snapshotting.
> 
> Second, we built a modern **React 18 Single-Page Application** in \`client/\` powered by **Vite 6**. We implemented declarative routing via React Router v6, global state distribution via the **Context API**, and an immutable **useReducer** shopping cart pipeline.
> 
> Third, we hardened security across the entire stack. Authentication uses **stateless JSON Web Tokens stored in HttpOnly cookies**, completely eliminating XSS token theft. Passwords use **10-round bcrypt hashing**, administrative routes enforce **Role-Based Access Control**, and checkout enforces **server-authoritative pricing** with an **Option A shipping policy**—flat ₹150 under ₹3,000 subtotal, and completely free at or above ₹3,000.
> 
> Finally, our application maintains 100% backwards compatibility, serving our preserved vanilla storefront on port 3000, while our automated test suite executes **141 assertions across 8 suites** with a 100% pass rate on an isolated test database.
> 
> We are excited to demonstrate our live storefront, customer workflows, and architectural code."*

---

## 13.11 Two-Minute Architecture Pitch Script

> *"At an architectural level, TechMart follows a clean **3-tier decoupled system**:
> At the presentation tier, we have a **React 18 SPA** running on Vite. It communicates with the backend through a centralized \`api.js\` client that transparently attaches credentials. In development, Vite's reverse proxy forwards \`/api\` traffic to port 3000, completely eliminating cross-origin CORS complexity.
> 
> At the application tier, our backend is structured on a strict **Controllers-Services-Models pattern**. \`backend/server.js\` encapsulates Express within Node's native \`http.createServer(app)\`. Incoming requests flow through a unified middleware pipeline: high-resolution execution logging, CORS headers, body parsing with payload limits, and cookie parsing. Protected routes pass through our \`authenticateJWT\` and \`authorizeRoles('admin')\` middleware guards before reaching domain services.
> 
> At the data tier, our domain services communicate with **MongoDB Atlas** through Mongoose 9 models. We designed compound indexes for category price sorting and order history, weighted text indexes for keyword search, and sparse unique indexes for cryptographic UUID idempotency keys to defeat double-charging.
> 
> Centralized 4-argument error middleware captures runtime exceptions, ensuring predictable JSON error responses across all endpoints."*

---

## 13.12 Evaluation Day Live Demonstration Checklist

- [ ] **Step 1:** Verify internet connectivity (required for MongoDB Atlas).
- [ ] **Step 2:** Open Terminal 1: Run \`npm start\`. Confirm \`[MongoDB] Successfully connected\` and \`listening on http://0.0.0.0:3000\`.
- [ ] **Step 3:** Open Terminal 2: Run \`npm --prefix client run dev\`. Confirm Vite ready at \`http://localhost:5173/\`.
- [ ] **Step 4:** Open Chrome to \`http://localhost:5173/\`. Show Homepage layout, 2x2 categories, and showcase rows.
- [ ] **Step 5:** Search for \`keyboard\` or filter by \`Electronics\`. Show instant client filtering.
- [ ] **Step 6:** Click \`Register\`. Create new account. Open DevTools Application tab; show \`HttpOnly\` flag on \`techmart_token\` cookie.
- [ ] **Step 7:** Click heart icon on a product. Refresh page; show item remains saved via MongoDB \`/api/wishlist\`.
- [ ] **Step 8:** Add clothing item with size \`M\` to bag. Open Cart Drawer; highlight the Free Shipping Meter.
- [ ] **Step 9:** Proceed to Checkout. Submit order with subtotal under ₹3,000; show flat ₹150 delivery fee applied.
- [ ] **Step 10:** Show Order Confirmation Receipt. Navigate to \`/orders\` and inspect order receipt snapshot.
- [ ] **Step 11:** Log out and log in as Admin (\`admin@techmart.in\` / \`admin1234\`). Navigate to \`/admin\`. Show live inventory counts.
- [ ] **Step 12:** Open Terminal: Run \`npm test\`. Show all 141 backend test assertions passing at 100%.
- [ ] **Step 13:** Demonstrate Node.js core modules at \`/api/demo/stream-products\`, \`/api/demo/buffer-demo\`, \`/api/demo/crypto-demo\`.
`;
}

module.exports = { getPart06 };
