/**
 * Guide Part 3:
 * Section 5: Module-Wise Implementation Deep Dive (15 Modules)
 * Section 6: End-to-End Traced Workflows (11 Workflows with Mermaid Sequence Diagrams)
 */

function getPart03() {
  return `---

# PART 5 — Module-Wise Implementation Deep Dive

## 5.1 Authentication, Registration & Session Recovery
- **What It Does:** Enables new visitors to register as customers, existing users to log in securely, and existing sessions to automatically recover on page refresh without exposing JWT tokens in client storage.
- **Frontend Files:** \`client/src/pages/Register.jsx\`, \`client/src/pages/Login.jsx\`, \`client/src/context/AuthContext.jsx\`, \`client/src/hooks/useAuth.js\`.
- **Backend Files:** \`backend/routes/authRoutes.js\`, \`backend/controllers/authController.js\`, \`backend/services/authService.js\`, \`backend/middleware/authMiddleware.js\`.
- **Database Model:** \`backend/models/User.js\` (users collection).
- **API Endpoints:** \`POST /api/auth/register\`, \`POST /api/auth/login\`, \`GET /api/auth/me\`, \`POST /api/auth/logout\`.
- **Interaction & Workflow:** When a customer registers, input fields are validated using regular expressions. \`api.post('/api/auth/register')\` sends the payload to Express. \`authService.registerUser()\` verifies email uniqueness, hashes the password with 10 salt rounds of bcrypt, assigns the \`customer\` role, saves the document in MongoDB Atlas, and generates a signed JWT. The token is set in an \`HttpOnly\`, \`SameSite=Lax\` cookie named \`techmart_token\`. On application load, \`AuthContext\` calls \`GET /api/auth/me\`. The browser automatically transmits the cookie, the server verifies the JWT, and the user profile state is hydrated seamlessly.
- **Security & Concepts:** Salting defeats rainbow table attacks; HttpOnly flags prevent XSS token theft; SameSite=Lax mitigates CSRF attacks; \`passwordHash\` has \`select: false\` to prevent accidental serialization.

## 5.2 User Profile & Current User Retrieval
- **What It Does:** Renders verified account information, live statistics (total orders placed), and recent order activity for the authenticated customer.
- **Frontend Files:** \`client/src/pages/Profile.jsx\`, \`client/src/components/Header.jsx\`.
- **Backend Files:** \`backend/routes/authRoutes.js\`, \`backend/routes/orderRoutes.js\`, \`backend/controllers/authController.js\`, \`backend/controllers/orderController.js\`.
- **Database Models:** \`User.js\`, \`Order.js\`.
- **API Endpoints:** \`GET /api/auth/me\`, \`GET /api/orders?page=1&limit=3\`.
- **Interaction & Workflow:** Visiting \`/profile\` triggers an authenticated request. \`authController.getMe\` extracts the authenticated user customId from \`req.user.id\`, queries MongoDB, and returns the sanitized user object (with \`_id\`, \`__v\`, and \`passwordHash\` stripped). Simultaneously, \`orderController.getOrders\` retrieves the customer's recent orders to display lifetime order metrics.

## 5.3 Product Catalogue & Polymorphic Inventory
- **What It Does:** Unifies two distinct catalog types—general products and apparel with size variants—in a single, high-performance database collection.
- **Frontend Files:** \`client/src/pages/Home.jsx\`, \`client/src/pages/CategoryCatalogue.jsx\`, \`client/src/pages/ClothingCatalogue.jsx\`, \`client/src/components/ProductCard.jsx\`.
- **Backend Files:** \`backend/routes/productRoutes.js\`, \`backend/controllers/productController.js\`, \`backend/services/productService.js\`.
- **Database Model:** \`backend/models/Product.js\` (products collection).
- **API Endpoints:** \`GET /api/products\`, \`GET /api/clothing\`, \`GET /api/products/:id\`.
- **Interaction & Workflow:** Main catalogue requests query MongoDB using \`{ catalogType: 'main' }\`, whereas fashion routes query \`{ catalogType: 'clothing' }\`. Apparel documents include polymorphic fields (\`department\`, \`clothingType\`, \`sizes\`, \`fit\`). \`ProductCard.jsx\` detects whether a product contains sizes, rendering an interactive size selector badge when applicable.

## 5.4 Search, Filtering, Sorting & Pagination
- **What It Does:** Provides dynamic multi-criteria product discovery with zero server crashes or regex injection vulnerabilities.
- **Frontend Files:** \`client/src/components/SearchBar.jsx\`, \`client/src/components/SortControl.jsx\`, \`client/src/components/Pagination.jsx\`, \`client/src/pages/CategoryCatalogue.jsx\`.
- **Backend Files:** \`backend/services/productService.js\` (\`getAllProducts\`).
- **Database Model:** \`Product.js\`.
- **Interaction & Workflow:** \`productService.js\` extracts URL query parameters (\`search\`, \`category\`, \`minPrice\`, \`maxPrice\`, \`sortBy\`, \`page\`, \`limit\`). User search strings are sanitized via \`escapeRegex(text)\` before passing to a case-insensitive regex query. Sort modes (\`price-asc\`, \`price-desc\`, \`rating-desc\`, \`name-asc\`) are mapped to MongoDB sort definitions (\`{ price: 1 }\`, \`{ price: -1 }\`, \`{ rating: -1 }\`). Pagination calculates skip boundaries via \`(page - 1) * limit\` and returns an envelope with total records and pages.

## 5.5 Product REST CRUD (Admin Boundary)
- **What It Does:** Provides a complete RESTful interface for product management, strictly restricted to authenticated administrators.
- **Frontend Files:** Verified via Postman and REST Client; live metrics displayed in \`client/src/pages/AdminDashboard.jsx\`.
- **Backend Files:** \`backend/routes/productRoutes.js\`, \`backend/controllers/productController.js\`, \`backend/middleware/roleMiddleware.js\`.
- **Database Model:** \`Product.js\`.
- **API Endpoints:** \`POST /api/products\` (201 Created), \`PUT /api/products/:id\` (200 OK), \`PATCH /api/products/:id\` (200 OK), \`DELETE /api/products/:id\` (200 OK).
- **Security Check:** Every mutation route is guarded by \`authenticateJWT\` followed by \`authorizeRoles('admin')\`. If an unauthenticated user or customer submits a request, Express immediately halts execution and returns a 401 Unauthorized or 403 Forbidden JSON error.

## 5.6 Product Image Uploads & Multer Storage
- **What It Does:** Allows administrators to upload product photographs, storing binary files safely on disk and attaching public URLs to database records.
- **Backend Files:** \`backend/middleware/uploadMiddleware.js\`, \`backend/services/storageService.js\`, \`backend/controllers/productController.js\`.
- **Destination:** Filesystem storage in \`backend/uploads/\`.
- **API Endpoint:** \`POST /api/products/:id/image\`.
- **Interaction & Workflow:** Multer intercepts the \`multipart/form-data\` stream. The file filter verifies that the MIME type is in \`image/jpeg\`, \`image/png\`, \`image/webp\`, or \`image/gif\`. The disk storage engine generates a collision-resistant filename (\`prod-img-<timestamp>-<randomHex>.<ext>\`). \`storageService.getPublicUrl()\` constructs the public URL (\`/uploads/filename\`), which is saved to the product's \`image\` field in MongoDB.

## 5.7 User Wishlist (Atomic Operations & Isolation)
- **What It Does:** Enables logged-in customers to save items to an isolated wishlist that persists across devices and browser sessions.
- **Frontend Files:** \`client/src/pages/Wishlist.jsx\`, \`client/src/context/WishlistContext.jsx\`, \`client/src/components/ProductCard.jsx\`.
- **Backend Files:** \`backend/routes/wishlistRoutes.js\`, \`backend/controllers/wishlistController.js\`, \`backend/services/wishlistService.js\`.
- **Database Models:** \`User.js\` (\`wishlist\` array), \`Product.js\`.
- **API Endpoints:** \`GET /api/wishlist\`, \`POST /api/wishlist\`, \`DELETE /api/wishlist/:productId\`.
- **Interaction & Workflow:** Clicking the heart icon on any product calls \`toggleWishlist()\`. If unauthenticated, the user is redirected to \`/login\`. If authenticated, the frontend performs an optimistic UI update and issues a POST or DELETE request. The backend executes atomic MongoDB updates: \`$addToSet: { wishlist: productId }\` prevents duplicate entries, and \`$pull: { wishlist: productId }\` safely removes items without race conditions.

## 5.8 Shopping Cart & useReducer State Transitions
- **What It Does:** Manages in-memory shopping cart operations with immutability, quantity updates, variant discrimination, derived financial totals, and \`localStorage\` persistence.
- **Frontend Files:** \`client/src/context/CartContext.jsx\`, \`client/src/hooks/useCart.js\`, \`client/src/components/CartDrawer.jsx\`.
- **Key Concepts:** Pure reducer architecture (\`cartReducer\`), zero state duplication (derives \`totalItems\` and \`totalPrice\` via \`useMemo\`), out-of-stock validation guards, and automated persistence to \`localStorage\` key \`techmart_cart_react\`.

## 5.9 Checkout Process & Double-Submission Defense
- **What It Does:** Collects customer shipping addresses, enforces client and server validation, and prevents duplicate order creation during network lag or repeated button clicks.
- **Frontend Files:** \`client/src/pages/Checkout.jsx\`.
- **Backend Files:** \`backend/routes/orderRoutes.js\`, \`backend/services/orderService.js\`.
- **Key Concepts:** Generates an **RFC4122 cryptographic UUID idempotency key** (\`idem_\` + \`crypto.randomUUID()\`). Reuses the identical key if retrying the same checkout attempt, but resets the key if the cart contents change. Submits the key in the payload. The backend enforces a **MongoDB sparse unique index** on \`idempotencyKey\`, ensuring that duplicate submissions return the original order snapshot with zero duplicate charges.

## 5.10 Server-Side Price Calculation & Option A Shipping
- **What It Does:** Computes financial order totals entirely on the server, completely ignoring client-supplied prices to prevent fraud, and enforces TechMart's Option A shipping policy.
- **Backend Files:** \`backend/services/orderService.js\` (\`createOrder\`).
- **Policy Rules:**
  - If order subtotal $< ₹3,000 \rightarrow$ charge flat ₹150 delivery fee.
  - If order subtotal $\ge ₹3,000 \rightarrow$ free delivery (₹0).
- **Security Guarantee:** \`orderService.js\` looks up every product directly in MongoDB Atlas to retrieve the true authoritative price. It calculates \`lineTotal = unitPrice * quantity\` and derives the true subtotal. Client-supplied subtotals, shipping charges, and totals are discarded.

## 5.11 Customer Order History & Immutable Snapshots
- **What It Does:** Allows customers to review past purchases, track order statuses, and view immutable receipts.
- **Frontend Files:** \`client/src/pages/OrderHistory.jsx\`, \`client/src/pages/OrderDetails.jsx\`.
- **Backend Files:** \`backend/routes/orderRoutes.js\`, \`backend/controllers/orderController.js\`, \`backend/services/orderService.js\`.
- **Database Model:** \`backend/models/Order.js\`.
- **Data Isolation:** \`orderService.getUserOrders\` queries \`Order.find({ userId: authenticatedUserId })\`. It is impossible for Customer A to view Customer B's order history. Accessing an order belonging to another customer returns a 404 Not Found error.

## 5.12 Admin Console & Role-Based UI Boundaries
- **What It Does:** Restricts administrative controls to users holding the \`admin\` role, displaying live MongoDB Atlas inventory metrics and security notices.
- **Frontend Files:** \`client/src/pages/AdminDashboard.jsx\`, \`client/src/components/ProtectedRoute.jsx\`.
- **Backend Files:** \`backend/middleware/roleMiddleware.js\`.
- **Technical Reality:** \`ProtectedRoute requiredRole="admin"\` checks \`user.role === 'admin'\`. If a customer navigates to \`/admin\`, they are redirected to \`/\`. The dashboard fetches live statistics from \`/api/products\` and \`/api/clothing\`.

## 5.13 React Router & Protected Route Guards
- **What It Does:** Manages declarative client-side navigation, URL parameter extraction, and route protection.
- **Frontend Files:** \`client/src/routes/AppRoutes.jsx\`, \`client/src/components/ProtectedRoute.jsx\`.
- **Key Concepts:** Nested routing inside \`MainLayout\`, dynamic route parameters (\`/products/:id\`, \`/orders/:id\`), catch-all 404 handling (\`path="*"\`), and higher-order route authentication guards.

## 5.14 Database Connection Lifecycle & Windows DNS Resilience
- **What It Does:** Connects the Express backend to MongoDB Atlas, manages connection pooling, and recovers from Windows local DNS SRV query failures.
- **Backend Files:** \`backend/config/database.js\`, \`backend/config/environment.js\`.
- **Key Concepts:** \`mongoose.connect()\` with connection state checking (0 = disconnected, 1 = connected, 2 = connecting). Catches \`querySrv ECONNREFUSED\` errors and automatically overrides DNS servers to Google and Cloudflare (\`8.8.8.8\`, \`1.1.1.1\`), establishing connection reliably on Windows development machines.

## 5.15 Centralized Error Handling, Logging & EventEmitter Auditing
- **What It Does:** Provides structured observability and graceful recovery from runtime exceptions.
- **Backend Files:** \`backend/middleware/loggingMiddleware.js\`, \`backend/middleware/errorMiddleware.js\`, \`backend/events/*\`.
- **Key Concepts:** High-resolution request timing via \`res.on('finish')\`, centralized 4-parameter error middleware mapping error types to standard HTTP status codes, and decoupled EventEmitter audit logging.

---

# PART 6 — End-to-End Traced Workflows

## Workflow 1: Application Boot & Reverse Proxy Handshake

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / Terminal
    participant Backend as Node.js / Express (Port 3000)
    participant Mongo as MongoDB Atlas Cluster
    participant Vite as Vite Dev Server (Port 5173)
    participant Browser as Client Browser

    Dev->>Backend: npm start (node backend/server.js)
    Backend->>Backend: Load environment & create Express app
    Backend->>Mongo: mongoose.connect(MONGODB_URI)
    alt Local DNS Refuses SRV
        Backend->>Backend: Catch ECONNREFUSED & set DNS to 8.8.8.8
        Backend->>Mongo: Retry connection
    end
    Mongo-->>Backend: Connected to host & techmart DB
    Backend->>Backend: http.createServer(app).listen(3000)
    Dev->>Vite: npm --prefix client run dev
    Vite->>Vite: Start Vite dev server on port 5173 with proxy
    Dev->>Browser: Open http://localhost:5173
    Browser->>Vite: GET / (index.html)
    Vite-->>Browser: Serve HTML & bundle main.jsx
    Browser->>Browser: Execute main.jsx -> Mount React DOM root
\`\`\`

---

## Workflow 2: Customer Registration

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant RegPage as Register.jsx
    participant Api as api.js
    participant Route as authRoutes.js
    participant Ctrl as authController.js
    participant Svc as authService.js
    participant Model as User.js (Mongoose)
    participant DB as MongoDB Atlas
    participant Evt as authEvents.js

    User->>RegPage: Enter name, email, password & submit
    RegPage->>RegPage: Client-side format & password match check
    RegPage->>Api: api.post('/api/auth/register', payload)
    Api->>Route: POST /api/auth/register
    Route->>Ctrl: authController.register(req, res, next)
    Ctrl->>Svc: authService.registerUser({ name, email, password })
    Svc->>Svc: Normalize email to lowercase
    Svc->>Model: User.findOne({ email })
    Model->>DB: Query by email index
    DB-->>Model: Null (No duplicate)
    Svc->>Svc: bcrypt.genSalt(10) & bcrypt.hash(password, salt)
    Svc->>Model: User.create({ customId, name, email, passwordHash, role: 'customer' })
    Model->>DB: Insert BSON document
    DB-->>Model: Document created
    Svc->>Svc: jwt.sign({ id, email, name, role }, JWT_SECRET, { expiresIn: '24h' })
    Svc->>Evt: authEvents.emit('userRegistered', { user, timestamp })
    Evt-->>Evt: Log decoupled audit log to console
    Svc-->>Ctrl: { user, token }
    Ctrl->>Ctrl: res.cookie('techmart_token', token, { httpOnly: true, sameSite: 'lax' })
    Ctrl-->>Api: 201 Created { success: true, user }
    Api-->>RegPage: Resolved Promise
    RegPage->>User: Update AuthContext & navigate to '/'
\`\`\`

---

## Workflow 3: Customer Login & HttpOnly Cookie Session

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant LoginPage as Login.jsx
    participant Api as api.js
    participant Ctrl as authController.js
    participant Svc as authService.js
    participant Model as User.js
    participant DB as MongoDB Atlas

    User->>LoginPage: Enter email & password
    LoginPage->>Api: api.post('/api/auth/login', credentials)
    Api->>Ctrl: POST /api/auth/login
    Ctrl->>Svc: authService.loginUser({ email, password })
    Svc->>Model: User.findOne({ email }).select('+passwordHash')
    Model->>DB: Index query for user record
    DB-->>Model: User document with passwordHash
    Svc->>Svc: bcrypt.compare(password, user.passwordHash)
    alt Password Mismatch
        Svc-->>Ctrl: Throw 401 'Invalid email or password'
        Ctrl-->>User: 401 Unauthorized Error Message
    else Password Matches
        Svc->>Svc: jwt.sign(claims, JWT_SECRET)
        Svc-->>Ctrl: { user: sanitizedUser, token }
        Ctrl->>Ctrl: Set-Cookie: techmart_token=token; HttpOnly; SameSite=Lax; Path=/
        Ctrl-->>Api: 200 OK { success: true, user }
        Api-->>LoginPage: Resolved user payload
        LoginPage->>LoginPage: AuthContext setUser(user)
        LoginPage->>User: Redirect to previous page / home
    end
\`\`\`

---

## Workflow 4: Product Catalogue Retrieval & Rendering

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Browser Visitor
    participant Page as Home.jsx / CategoryCatalogue.jsx
    participant Api as api.js
    participant Route as productRoutes.js
    participant Ctrl as productController.js
    participant Svc as productService.js
    participant Model as Product.js
    participant DB as MongoDB Atlas
    participant Card as ProductCard.jsx

    User->>Page: Navigate to Storefront
    Page->>Api: api.get('/api/products') & api.get('/api/clothing')
    Api->>Route: GET /api/products
    Route->>Ctrl: productController.getProducts(req, res, next)
    Ctrl->>Svc: productService.getAllProducts(queryParams)
    Svc->>Model: Product.find({ catalogType: 'main' }).sort(...)
    Model->>DB: Query collection using Compound Indexes
    DB-->>Model: Matching product documents
    Svc->>Svc: Map to sanitized objects (virtual id, strip _id, __v)
    Svc-->>Ctrl: Array of products
    Ctrl-->>Api: 200 OK [ { id: 'prod-1', name, price, image, inStock }, ... ]
    Api-->>Page: Hydrate products state
    Page->>Card: Render <ProductCard key={prod.id} product={prod} />
    Card->>User: Display lazy-loaded image, price, title, and heart toggle
\`\`\`

---

## Workflow 5: Dynamic Search, Filtering & Sorting

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant UI as SearchBar / SortControl
    participant Page as CategoryCatalogue.jsx
    participant Api as api.js
    participant Svc as productService.js
    participant Model as Product.js
    participant DB as MongoDB Atlas

    User->>UI: Type 'headphone' and select 'Price: Low to High'
    UI->>Page: Trigger state update (search='headphone', sortBy='price-asc')
    Page->>Api: api.get('/api/products?search=headphone&sortBy=price-asc&page=1')
    Api->>Svc: productService.getAllProducts({ search, sortBy, page })
    Svc->>Svc: escapeRegex('headphone') -> Safe pattern
    Svc->>Model: Product.find({ $or: [ { name: regex }, { subcategory: regex } ] }).sort({ price: 1 })
    Model->>DB: Execute query with Text & Compound indexes
    DB-->>Model: Sorted matching documents & count
    Svc-->>Api: 200 OK { products: [...], total, page, totalPages }
    Api-->>Page: Update catalogue state
    Page->>User: Re-render product grid with matching items
\`\`\`

---

## Workflow 6: Wishlist Toggle & Server Sync

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant Card as ProductCard.jsx
    participant Context as WishlistContext.jsx
    participant Api as api.js
    participant Svc as wishlistService.js
    participant Model as User.js
    participant DB as MongoDB Atlas

    User->>Card: Click Wishlist Heart Icon
    Card->>Context: toggleWishlist(product)
    alt User is Unauthenticated
        Context->>User: Redirect to /login with return path
    else User is Authenticated
        Context->>Context: Optimistic UI toggle (Update local Set)
        alt Item Not In Wishlist
            Context->>Api: api.post('/api/wishlist', { productId: product.id })
            Api->>Svc: wishlistService.addToWishlist(userId, productId)
            Svc->>Model: User.findOneAndUpdate({ customId: userId }, { $addToSet: { wishlist: productId } })
            Model->>DB: Atomic $addToSet operation
            DB-->>Model: Updated document
            Svc-->>Api: 200 OK { wishlist: [...] }
        else Item Already In Wishlist
            Context->>Api: api.delete('/api/wishlist/' + product.id)
            Api->>Svc: wishlistService.removeFromWishlist(userId, productId)
            Svc->>Model: User.findOneAndUpdate({ customId: userId }, { $pull: { wishlist: productId } })
            Model->>DB: Atomic $pull operation
            DB-->>Model: Updated document
            Svc-->>Api: 200 OK { wishlist: [...] }
        end
        Context->>User: Finalize icon fill state (Filled Red ♥ / Outline ♡)
    end
\`\`\`

---

## Workflow 7: Cart Operations & LocalStorage Persistence

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant Card as ProductCard.jsx
    participant Context as CartContext.jsx (useReducer)
    participant Storage as window.localStorage
    participant Drawer as CartDrawer.jsx

    User->>Card: Select size 'M' & click 'Add to Bag'
    Card->>Context: addToCart(product, 1, 'M')
    Context->>Context: dispatch({ type: 'ADD_TO_CART', payload: { product, quantity: 1, size: 'M' } })
    Context->>Context: cartReducer processes pure state transition
    Context->>Context: Check compound key (prod-1::M) -> Add new item
    Context->>Context: Recalculate derived totalItems & totalPrice
    Context->>Storage: localStorage.setItem('techmart_cart_react', JSON.stringify(items))
    Context->>Drawer: Open slide-out cart drawer
    Drawer->>User: Animate drawer, update free shipping meter & show item stepper
\`\`\`

---

## Workflow 8: Secure Checkout & Idempotent Order Creation

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant Page as Checkout.jsx
    participant Api as api.js
    participant Ctrl as orderController.js
    participant Svc as orderService.js
    participant ProdModel as Product.js
    participant OrderModel as Order.js
    participant DB as MongoDB Atlas

    User->>Page: Fill shipping form & click 'Complete Order'
    Page->>Page: Validate fields & generate UUID idempotencyKey (idem_uuid)
    Page->>Api: api.post('/api/orders', { items, shippingAddress, idempotencyKey })
    Api->>Ctrl: POST /api/orders (Cookie attached)
    Ctrl->>Svc: orderService.createOrder({ userId, items, shippingAddress, idempotencyKey })
    Svc->>OrderModel: Order.findOne({ idempotencyKey, userId })
    alt Key Already Processed
        OrderModel-->>Svc: Existing order document found
        Svc-->>Ctrl: Return existing order snapshot (Idempotent 200 OK)
    else First Submission
        loop For Each Cart Item
            Svc->>ProdModel: Product.findOne({ customId: item.productId })
            ProdModel->>DB: Fetch authoritative price & inStock status
            DB-->>ProdModel: True MongoDB document
            Svc->>Svc: Verify inStock !== false & size variant exists
            Svc->>Svc: Calculate lineTotal = authoritativePrice * quantity
            Svc->>Svc: Add to authoritative subtotal
        end
        Svc->>Svc: Apply Option A: subtotal >= 3000 ? 0 : 150
        Svc->>Svc: Calculate totalAmount = subtotal + shippingCharge
        Svc->>OrderModel: Order.create({ orderId, userId, items: snapshot, subtotal, shippingCharge, totalAmount, idempotencyKey })
        OrderModel->>DB: Insert order document (Indexed)
        DB-->>OrderModel: Order persisted
        Svc-->>Ctrl: Created order object
        Ctrl-->>Api: 201 Created { success: true, order }
        Api-->>Page: Order confirmation response
        Page->>Page: clearCart() -> Remove items from localStorage
        Page->>User: Display Order Confirmation Receipt & orderId
    end
\`\`\`

---

## Workflow 9: Customer Order History & Receipt Lookup

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor User as Customer
    participant HistPage as OrderHistory.jsx
    participant DetPage as OrderDetails.jsx
    participant Api as api.js
    participant Svc as orderService.js
    participant OrderModel as Order.js
    participant DB as MongoDB Atlas

    User->>HistPage: Open /orders
    HistPage->>Api: api.get('/api/orders?page=1&limit=5')
    Api->>Svc: orderService.getUserOrders({ userId: req.user.id, page: 1, limit: 5 })
    Svc->>OrderModel: Order.find({ userId }).sort({ createdAt: -1 }).skip(0).limit(5)
    OrderModel->>DB: Query compound index { userId: 1, createdAt: -1 }
    DB-->>OrderModel: Matching orders & count
    Svc-->>Api: 200 OK { orders: [...], total, page, totalPages }
    Api-->>HistPage: Render historical order list with status pills
    User->>HistPage: Click 'View Receipt' for specific order
    HistPage->>DetPage: Navigate to /orders/ord_xxx
    DetPage->>Api: api.get('/api/orders/ord_xxx')
    Api->>Svc: orderService.getOrderById('ord_xxx', userId)
    Svc->>OrderModel: Order.findOne({ orderId: 'ord_xxx' })
    alt Order Belongs to Another User
        Svc-->>Api: 404 Not Found (Customer data isolation)
        Api-->>DetPage: 404 Error Card
    else Order Belongs to Authenticated User
        Svc-->>Api: 200 OK { order }
        Api-->>DetPage: Render immutable product snapshots, delivery address & totals
    end
\`\`\`

---

## Workflow 10: Admin Product Management & RBAC Protection

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    actor Attacker as Malicious Customer
    participant Api as HTTP Client
    participant AuthMW as authMiddleware.js
    participant RoleMW as roleMiddleware.js
    participant Ctrl as productController.js
    participant Svc as productService.js
    participant DB as MongoDB Atlas

    Attacker->>Api: POST /api/products (Customer Token)
    Api->>AuthMW: authenticateJWT
    AuthMW->>AuthMW: Token valid -> req.user.role = 'customer'
    AuthMW->>RoleMW: authorizeRoles('admin')
    RoleMW->>RoleMW: Inspect role ('customer' !== 'admin')
    RoleMW-->>Attacker: 403 Forbidden { success: false, message: 'Access denied: Admin role required' }

    Admin->>Api: POST /api/products (Admin Token)
    Api->>AuthMW: authenticateJWT
    AuthMW->>AuthMW: Token valid -> req.user.role = 'admin'
    AuthMW->>RoleMW: authorizeRoles('admin')
    RoleMW->>Ctrl: Role matches -> Call productController.createProduct
    Ctrl->>Svc: productService.createProduct(productData)
    Svc->>DB: Product.create(productData)
    DB-->>Svc: Product created
    Svc-->>Ctrl: Sanitized product
    Ctrl-->>Admin: 201 Created { success: true, product }
\`\`\`

---

## Workflow 11: Multer Product Image Upload Pipeline

\`\`\`mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant Client as Postman / Browser
    participant Multer as uploadMiddleware.js
    participant Disk as backend/uploads/
    participant Ctrl as productController.js
    participant Svc as productService.js
    participant Model as Product.js
    participant DB as MongoDB Atlas

    Admin->>Client: Select image.png & send POST /api/products/prod-1/image
    Client->>Multer: multipart/form-data upload
    Multer->>Multer: Verify MIME type (image/png) & size <= 5MB
    Multer->>Disk: Write stream as prod-img-1795...-hash.png
    Multer->>Ctrl: req.file attached -> Call productController.uploadProductImage
    Ctrl->>Svc: productService.getProductById('prod-1')
    alt Product Does Not Exist
        Ctrl->>Disk: Discard uploaded file (unlink)
        Ctrl-->>Admin: 404 Not Found
    else Product Exists
        Ctrl->>Svc: productService.updateProductImage('prod-1', '/uploads/prod-img-...')
        Svc->>Model: Product.findOneAndUpdate({ customId: 'prod-1' }, { image: publicUrl })
        Model->>DB: Update document in Atlas
        DB-->>Model: Updated document
        Ctrl-->>Admin: 200 OK { success: true, imageUrl: '/uploads/prod-img-...' }
    end
\`\`\`
`;
}

module.exports = { getPart03 };
