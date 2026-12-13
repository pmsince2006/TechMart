/**
 * Guide Part 2:
 * Section 3: Complete Project Architecture (13 layers + 4 Mermaid Diagrams A, B, C, D)
 * Section 4: File-by-File Project Explanation (Root, Backend, React, Vanilla, Testing/API)
 */

function getPart02() {
  return `---

# PART 3 — Complete Project Architecture

## 3.1 The 13 Architecture Layers Explained

The TechMart application is organized into 13 distinct architectural layers, ensuring loose coupling, separation of concerns, and enterprise-grade maintainability:

1. **Browser / Client Runtime Layer:** The user's web browser executing standard ECMAScript, rendering the DOM, managing cookies, handling user events, and storing local offline cart state in \`localStorage\`.
2. **React 18 Single-Page Application (SPA):** Located in \`client/\`. Built with Vite 6. Utilizes virtual DOM diffing, component-based view composition, and client-side routing. Runs in development on \`http://localhost:5173\`.
3. **Preserved Vanilla JavaScript Frontend:** Located in \`frontend/\`. Multi-page HTML/CSS/JS storefront served directly by Express on \`http://localhost:3000\`. Acts as the verified baseline demonstrating non-destructive backwards compatibility.
4. **Centralized API Client Service:** Encapsulated in \`client/src/services/api.js\`. An abstraction over the native Fetch API that automatically serializes JSON, attaches \`credentials: 'include'\` for HttpOnly cookies, and maps HTTP error status codes into typed \`ApiError\` objects.
5. **Node.js HTTP Server Core:** \`backend/server.js\` wraps the Express app in Node's native \`http.createServer(app)\`. Manages port binding, connection keep-alives, socket lifecycles, and graceful process teardown (\`SIGINT\`/\`SIGTERM\`).
6. **Express Application & Middleware Pipeline:** A sequential chain of request interceptors: request logging, CORS headers, JSON/URL-encoded body parsers (1MB limit), cookie parsing, static asset serving, and centralized 4-parameter error handling.
7. **Modular RESTful Routing Layer:** Sub-routers constructed with \`express.Router()\` in \`backend/routes/*\`. Enforces HTTP verbs (GET, POST, PUT, PATCH, DELETE) and maps URI paths to controller functions.
8. **Controller Layer:** Located in \`backend/controllers/*\`. Pure HTTP transport handlers that extract \`req.body\`, \`req.params\`, and \`req.query\`, invoke underlying service methods, and format uniform JSON responses with correct HTTP status codes.
9. **Domain Service Layer:** Located in \`backend/services/*\`. Contains all business logic, financial calculations, Option A shipping fee rules, password hashing, JWT signing, and data transformations. Completely independent of HTTP request/response objects.
10. **Data Access Object (DAO) / Mongoose Models:** Located in \`backend/models/*\`. Defines Mongoose schemas for \`User\`, \`Product\`, and \`Order\`. Enforces database validation, custom types, subdocuments, compound/text indexes, and safe JSON serialization.
11. **Persistence Layer (MongoDB Atlas Cloud):** Multi-tenant cloud NoSQL database cluster (\`ac-usdjbhd\`). Maintains the active \`techmart\` production database and the isolated \`techmart_test\` database for automated test suites.
12. **Static & File Upload Infrastructure:** \`backend/uploads/\` directory managed by Multer 2.5 for product images, combined with \`backend/services/storageService.js\` providing path traversal protection and static URL generation.
13. **Security, Auth & RBAC Layer:** Decoupled security subsystems: 10-round bcrypt password hashing, stateless signed JWTs, HttpOnly cookie lifecycle management, and \`authorizeRoles('admin')\` route guards.

---

## 3.2 Diagram A: Complete System Architecture

\`\`\`mermaid
flowchart TD
    subgraph ClientTier ["CLIENT TIER (Browser Runtime)"]
        ReactApp["React 18 SPA (Vite Dev Port 5173)<br/>Context API & Hooks"]
        VanillaStore["Vanilla Storefront (Port 3000)<br/>HTML5, CSS3, DOM JS"]
        ApiClient["api.js Service<br/>(credentials: 'include')"]
        LocalStore[("Browser localStorage<br/>techmart_cart_react")]
        ReactApp --> ApiClient
        ReactApp <--> LocalStore
    end

    subgraph ProxyTier ["DEVELOPMENT REVERSE PROXY"]
        ViteProxy["Vite Dev Server Proxy<br/>/api -> 3000<br/>/uploads -> 3000"]
        ApiClient -->|HTTP Requests| ViteProxy
    end

    subgraph BackendTier ["BACKEND TIER (Node.js & Express 5 Port 3000)"]
        HttpServer["Node.js http.createServer(app)"]
        MiddlewareStack["Express Middleware Stack<br/>Logger | CORS | BodyParser | CookieParser"]
        ViteProxy --> HttpServer
        VanillaStore --> HttpServer
        HttpServer --> MiddlewareStack

        subgraph Routers ["Modular Route Layer"]
            AuthR["/api/auth"]
            ProdR["/api/products"]
            WishR["/api/wishlist"]
            OrderR["/api/orders"]
            DemoR["/api/demo"]
        end
        MiddlewareStack --> Routers

        subgraph Guards ["Security Middleware Guards"]
            AuthGuard["authenticateJWT<br/>(Verifies Cookie)"]
            RoleGuard["authorizeRoles('admin')<br/>(RBAC Guard)"]
            UploadGuard["uploadProductImage<br/>(Multer 5MB / MIME)"]
        end
        Routers --> Guards

        subgraph Controllers ["Controller Layer"]
            AuthC["authController"]
            ProdC["productController"]
            WishC["wishlistController"]
            OrderC["orderController"]
        end
        Guards --> Controllers

        subgraph Services ["Domain Service Layer (Business Logic)"]
            AuthS["authService<br/>bcrypt & JWT"]
            ProdS["productService<br/>Search, Filter & Sort"]
            WishS["wishlistService<br/>$addToSet & $pull"]
            OrderS["orderService<br/>Option A Shipping & Idempotency"]
            StorageS["storageService<br/>Path Traversal Defense"]
        end
        Controllers --> Services

        subgraph Models ["Mongoose 9 ODM Models"]
            UserM["User Model<br/>(users collection)"]
            ProdM["Product Model<br/>(products collection)"]
            OrderM["Order Model<br/>(orders collection)"]
        end
        Services --> Models
    end

    subgraph DatabaseTier ["DATABASE & STORAGE TIER"]
        MongoAtlas[("MongoDB Atlas Cloud Database<br/>Cluster ac-usdjbhd<br/>DB: techmart")]
        UploadDisk[("Server Filesystem<br/>backend/uploads/<br/>prod-img-*.png")]
        Models -->|Mongoose Connection Pool| MongoAtlas
        Services -->|Disk Writes & Reads| UploadDisk
    end
\`\`\`

---

## 3.3 Diagram B: Backend Layered Request Pipeline

\`\`\`mermaid
flowchart TD
    ReqIn["1. Client HTTP Request<br/>(Cookie: techmart_token=jwt)"] --> NetIn["2. Node.js http.Server Socket Handshake"]
    NetIn --> LogMW["3. loggingMiddleware.js<br/>(Starts high-res request timer)"]
    LogMW --> CorsMW["4. CORS Middleware<br/>(Sets Access-Control-Allow-Credentials)"]
    CorsMW --> BodyMW["5. express.json({ limit: '1mb' })<br/>(Parses stream into req.body)"]
    BodyMW --> CookieMW["6. cookieParser()<br/>(Populates req.cookies)"]
    CookieMW --> StaticMW["7. express.static('/uploads')<br/>(Serves uploaded media)"]
    StaticMW --> Router["8. express.Router() Dispatcher<br/>(Matches HTTP Method & URL path)"]
    Router --> AuthCheck{"9. Protected Route?"}
    
    AuthCheck -- Yes --> AuthMW["10. authMiddleware.authenticateJWT<br/>(Verifies JWT signature & blocklist)"]
    AuthMW --> RBACCheck{"11. Admin Required?"}
    RBACCheck -- Yes --> RoleMW["12. roleMiddleware.authorizeRoles('admin')<br/>(Inspects req.user.role)"]
    RBACCheck -- No --> Controller["13. Controller Handler<br/>(Extracts parameters & validates payload)"]
    RoleMW --> Controller
    AuthCheck -- No --> Controller

    Controller --> Service["14. Domain Service Method<br/>(Calculates financials, hashes, or filters)"]
    Service --> Model["15. Mongoose Model Query<br/>(Validation, Hooks & Custom Indexes)"]
    Model --> DB["16. MongoDB Atlas Execution<br/>(Returns BSON Document)"]
    DB --> Model
    Model --> Service["17. Sanitization / toJSON()<br/>(Strips _id, __v, passwordHash)"]
    Service --> Controller
    Controller --> JsonRes["18. res.status(code).json(payload)"]
    JsonRes --> LogFinish["19. res.on('finish') Logger<br/>(Logs Method, URL, Status & Duration in ms)"]
    LogFinish --> ClientOut["20. HTTP Response Sent to Client"]

    subgraph ErrorPipeline ["Centralized Error Catching Pipeline"]
        CatchErr["Unhandled Exception / next(err)"] --> ErrorMW["errorMiddleware.js (4-arguments)<br/>Captures SyntaxError, MulterError, ValidationError"]
        ErrorMW --> ErrJson["res.status(err.status).json({ success: false, message })"]
        ErrJson --> ClientOut
    end
    Controller -.->|Error Thrown| CatchErr
    Service -.->|Error Thrown| CatchErr
    AuthMW -.->|401 Unauthorized| CatchErr
    RoleMW -.->|403 Forbidden| CatchErr
\`\`\`

---

## 3.4 Diagram C: React Frontend Component & State Architecture

\`\`\`mermaid
flowchart TD
    IndexHTML["index.html<br/>(#root mounting point)"] --> MainJSX["main.jsx<br/>(ReactDOM.createRoot)"]
    MainJSX --> AppJSX["App.jsx<br/>(Global Provider Composition Tree)"]

    subgraph Providers ["React Context Provider Hierarchy"]
        AuthProv["AuthProvider<br/>(State: user, isAuthenticated, isLoading, error)"]
        CartProv["CartProvider<br/>(useReducer: items, totalItems, totalPrice, isCartOpen)"]
        WishProv["WishlistProvider<br/>(State: wishlist items, O(1) Set lookup)"]
        RouterProv["BrowserRouter<br/>(HTML5 History API)"]
        AppJSX --> RouterProv
        RouterProv --> AuthProv
        AuthProv --> CartProv
        CartProv --> WishProv
    end

    subgraph RoutingLayer ["Declarative AppRoutes.jsx"]
        MainLayout["MainLayout.jsx<br/>(Header + CartDrawer + Outlet + Footer)"]
        WishProv --> MainLayout
        MainLayout --> RoutesSwitch{"React Router Outlet"}
    end

    subgraph PublicViews ["Public Storefront Pages"]
        HomeP["Home.jsx<br/>(Hero, 2x2 Categories, 4 Showcase Rows)"]
        CatP["CategoryCatalogue.jsx<br/>(Electronics, Home, Beauty)"]
        ClothP["ClothingCatalogue.jsx<br/>(Polymorphic Apparel View)"]
        DetailP["ProductDetails.jsx<br/>(/products/:id + Size Selector)"]
        LoginP["Login.jsx<br/>(Credentials Form, Viewport-Fitted)"]
        RegP["Register.jsx<br/>(Registration Form, Viewport-Fitted)"]
        NotFoundP["NotFound.jsx<br/>(404 Catch-All Route)"]
    end

    subgraph ProtectedViews ["Protected Pages (ProtectedRoute Guard)"]
        WishP["Wishlist.jsx<br/>(Saved Items Grid)"]
        CheckP["Checkout.jsx<br/>(Option A Shipping, Form Validation, Idempotency)"]
        HistoryP["OrderHistory.jsx<br/>(Paginated Customer Orders)"]
        OrderDetP["OrderDetails.jsx<br/>(Immutable Order Receipt Snapshot)"]
        ProfP["Profile.jsx<br/>(Account Info & Metrics)"]
        AdminP["AdminDashboard.jsx<br/>(RBAC: requiredRole='admin')"]
    end

    RoutesSwitch --> PublicViews
    RoutesSwitch --> ProtectedViews

    subgraph SharedComponents ["Reusable UI Components"]
        HeaderC["Header.jsx (Serif Brand, SVG Icons, Search Bar)"]
        NavbarC["Navbar.jsx (Active Route Indicators)"]
        DrawerC["CartDrawer.jsx (Slide-out Bag, Free Shipping Meter)"]
        CardC["ProductCard.jsx (Lazy Image, Heart Toggle, Add to Bag)"]
        GridC["ProductGrid.jsx (Responsive CSS Grid)"]
        FooterC["Footer.jsx (Storefront Sitemap & Links)"]
    end
    MainLayout --> HeaderC
    HeaderC --> NavbarC
    MainLayout --> DrawerC
    MainLayout --> FooterC
    HomeP --> CardC
    CatP --> CardC
    ClothP --> CardC
    WishP --> CardC

    subgraph CustomHooks ["Custom React Hooks"]
        useAuthH["useAuth() -> AuthContext"]
        useCartH["useCart() -> CartContext"]
        useWishlistH["useWishlist() -> WishlistContext"]
    end
    SharedComponents --> CustomHooks
    PublicViews --> CustomHooks
    ProtectedViews --> CustomHooks

    subgraph ServiceLayer ["API Integration Layer"]
        ApiJS["api.js (Fetch Wrapper, JSON Parser, Cookie Credentials)"]
    end
    CustomHooks --> ApiJS
    PublicViews --> ApiJS
    ProtectedViews --> ApiJS
\`\`\`

---

## 3.5 Diagram D: Database Schema & Entity Relationships

\`\`\`mermaid
erDiagram
    USER ||--o{ ORDER : "places (one-to-many via userId)"
    USER }o--o{ PRODUCT : "saves to wishlist (references customId)"
    ORDER ||--|{ ORDER_ITEM : "contains (embedded subdocuments)"
    ORDER ||--|| SHIPPING_ADDRESS : "delivers to (embedded subdocument)"

    USER {
        string customId PK "Unique ID (usr_...)"
        string name "User Full Name (2-80 chars)"
        string email UK "Normalized lowercase email"
        string role "Enum: 'customer' | 'admin'"
        string passwordHash "bcrypt hash (select: false)"
        string_array wishlist "Array of Product customIds"
        date createdAt "Timestamp"
        date updatedAt "Timestamp"
    }

    PRODUCT {
        string customId PK "Unique ID (prod-... | cloth-...)"
        string name "Product Name (min 2 chars)"
        string catalogType "Enum: 'main' | 'clothing'"
        string category "Department Index Key"
        string subcategory "Specific Classification"
        number price "Current Selling Price (INR)"
        number originalPrice "MSRP Price before discount"
        string discount "Discount percentage label"
        number rating "Rating score (0.0 to 5.0)"
        number reviewsCount "Total verified reviews"
        string badge "Visual pill: 'Bestseller' | 'New'"
        boolean inStock "Inventory availability flag"
        string image "Image URL (CDN or /uploads)"
        string description "Detailed product specification"
        string department "Apparel: Men | Women | Unisex"
        string clothingType "Apparel: Shirts | T-shirts | etc."
        string_array sizes "Apparel variants: ['S','M','L','XL']"
        string fit "Apparel: Regular | Slim | Relaxed"
        date createdAt "Timestamp"
        date updatedAt "Timestamp"
    }

    ORDER {
        string orderId PK "Unique ID (ord_...)"
        string userId FK "References User.customId"
        number subtotal "Sum of lineTotals (Server-calculated)"
        number shippingCharge "Option A fee: 0 or 150"
        number totalAmount "subtotal + shippingCharge"
        string orderStatus "placed | processing | shipped | delivered"
        string paymentStatus "awaiting_payment | paid"
        string paymentMethod "pay_on_delivery"
        string idempotencyKey UK "Sparse Unique UUID Key"
        date createdAt "Timestamp (Index: userId + createdAt)"
        date updatedAt "Timestamp"
    }

    ORDER_ITEM {
        string productId "References Product.customId"
        string productName "Snapshot of name at purchase"
        string image "Snapshot of image URL"
        string category "Snapshot of category"
        number unitPrice "Snapshot of authoritative price"
        number quantity "Positive integer count"
        string size "Selected variant size"
        number lineTotal "unitPrice * quantity"
    }

    SHIPPING_ADDRESS {
        string fullName "Recipient Name"
        string phone "Contact Phone (7-20 digits)"
        string addressLine1 "Street Address"
        string addressLine2 "Apartment / Suite"
        string city "City"
        string state "State / Province"
        string postalCode "Postal / ZIP Code"
        string country "Country (Default: India)"
    }
\`\`\`

### Referential vs. Embedded Data Design Strategy
- **Why Embed Order Items and Shipping Addresses?** In e-commerce, once an order is placed, it represents a legal and financial contract. If a merchant later edits a product's title, image, or price in the catalogue, past order history **must never change**. By embedding an immutable snapshot of \`orderItemSchema\` and \`shippingAddressSchema\` directly inside the \`Order\` document, TechMart guarantees historical data integrity and enables single-query order retrieval without slow multi-table joins.
- **Why Reference Wishlist Items?** Conversely, a user's wishlist represents an active intent to buy in the present. If a product goes on sale or changes, the user expects to see the current price and stock status. Storing product \`customId\` strings in \`user.wishlist\` allows \`wishlistService.js\` to dynamically resolve current product details via \`Product.find({ customId: { $in: user.wishlist } })\`.

---

# PART 4 — File-by-File Project Explanation

## 4.1 Root Configuration & Documentation Files

### 1. \`package.json\` (Root)
- **Role:** Central project manifest and script orchestrator.
- **Dependencies:** \`bcryptjs\` (^3.0.3), \`cookie-parser\` (^1.4.7), \`dotenv\` (^18.0.10), \`express\` (^5.3.0), \`jsonwebtoken\` (^9.0.3), \`mongoose\` (^9.12.3), \`multer\` (^2.5.0). DevDependency: \`eslint\` (^10.15.0).
- **Scripts:**
  - \`npm start\`: Boots production Express server on port 3000 (\`node backend/server.js\`).
  - \`npm test\`: Executes the complete 141-assertion automated test runner on isolated test port 4001 (\`node test/runAllTests.js\`).
  - \`npm run lint\`: Validates code quality across \`backend/\` and \`test/\` using ESLint flat configuration.
  - \`npm run seed:admin\`: CLI utility to seed or promote administrator accounts (\`node backend/utils/seedAdmin.js\`).

### 2. \`.env.example\`
- **Role:** Publicly versioned environment template.
- **Contents:** Documents all required configuration keys (\`PORT=3000\`, \`HOST=0.0.0.0\`, \`NODE_ENV=development\`, \`JWT_SECRET\`, \`COOKIE_NAME\`, \`ADMIN_EMAIL\`, etc.) without exposing live database URIs or private production credentials.

### 3. \`eslint.config.js\` & \`.eslintrc.json\`
- **Role:** Modern ESLint flat configuration enforcing ES2022 standards, Node.js global rules, and consistent code formatting across backend scripts. Ensures zero lint warnings.

### 4. \`techmart-api-tests.http\`
- **Role:** Standardized HTTP REST Client file compatible with the VS Code REST Client extension.
- **Contents:** Six executable requests covering backend health, product retrieval, admin login, session verification (\`/api/auth/me\`), wishlist retrieval, and order history. Allows examiners to test backend APIs without opening external tools.

---

## 4.2 Backend Directory Structure & Modules

### Server Core & Configuration
- **\`backend/server.js\`:** The master backend application entry point. Imports Express, creates the app, encapsulates it within Node's native \`http.createServer(app)\`, mounts the middleware stack, registers modular routes (\`/api/auth\`, \`/api\`, \`/api/wishlist\`, \`/api/orders\`, \`/api/demo\`), serves static frontend files, and sets up process lifecycle listeners for graceful shutdown (\`SIGINT\`, \`SIGTERM\`).
- **\`backend/config/environment.js\`:** Centralized configuration provider. Resolves absolute directory paths (\`root\`, \`backend\`, \`frontend\`, \`uploads\`, \`data\`), reads \`.env\` variables with safe fallback defaults, and structures JWT, cookie, database, and admin seed parameters.
- **\`backend/config/database.js\`:** Mongoose connection manager. Implements dynamic connection options, connection pooling, and lifecycle event monitoring (\`connected\`, \`error\`, \`disconnected\`). Includes an automatic **Windows local DNS fallback** that retries via public DNS resolvers (\`8.8.8.8\`, \`1.1.1.1\`) when local ISPs refuse SRV queries.

### Models Layer (Mongoose 9 ODM)
- **\`backend/models/User.js\`:** Defines the user schema with fields: \`customId\` (unique index), \`name\`, \`email\` (unique index, lowercase), \`role\` ('customer' | 'admin'), \`passwordHash\` (\`select: false\` for security), and \`wishlist\` (array of strings). Implements instance method \`verifyPassword(candidate)\` and virtual property \`id\` mapping to \`customId\`.
- **\`backend/models/Product.js\`:** Defines the polymorphic product schema. Unifies main catalogue items and clothing items in a single collection using \`catalogType: 'main' | 'clothing'\`. Configures compound indexes (\`category + price\`, \`catalogType + inStock\`) and a weighted full-text search index on \`name\` (weight 10), \`subcategory\` (weight 5), and \`description\` (weight 1).
- **\`backend/models/Order.js\`:** Defines the transaction snapshot schema. Contains embedded \`orderItemSchema\` and \`shippingAddressSchema\` subdocuments. Implements a compound index on \`userId + createdAt\` for reverse-chronological order history and a **sparse unique index on \`idempotencyKey\`** to guarantee zero duplicate charges.

### Controllers Layer
- **\`backend/controllers/authController.js\`:** Handles user registration (\`POST /api/auth/register\`), customer/admin login (\`POST /api/auth/login\`), session profile lookup (\`GET /api/auth/me\`), and logout (\`POST /api/auth/logout\`). Sets and clears HttpOnly JWT cookies.
- **\`backend/controllers/productController.js\`:** Handles product catalogue queries (\`GET /api/products\`, \`GET /api/clothing\`, \`GET /api/categories\`), product detail lookups (\`GET /api/products/:id\`), administrative CRUD operations (\`POST\`, \`PUT\`, \`PATCH\`, \`DELETE\`), and Multer image uploads (\`POST /api/products/:id/image\`).
- **\`backend/controllers/wishlistController.js\`:** Handles authenticated user wishlist retrieval (\`GET /api/wishlist\`), item addition (\`POST /api/wishlist\`), and item removal (\`DELETE /api/wishlist/:productId\`).
- **\`backend/controllers/orderController.js\`:** Handles order placement (\`POST /api/orders\`), customer order history (\`GET /api/orders\`), and individual order receipts (\`GET /api/orders/:id\`).

### Services Layer (Business Logic)
- **\`backend/services/authService.js\`:** User DAO. Handles 10-round bcrypt password hashing, credential comparison, stateless JWT generation with standard claims, token verification, in-memory token blocklisting for revoked tokens, and secure cookie attribute construction.
- **\`backend/services/productService.js\`:** Product DAO. Implements dynamic query generation, full-text regex search with injection defense (\`escapeRegex\`), category filtering, price range boundaries, multi-field sorting, and pagination envelopes (\`page\`, \`limit\`, \`total\`, \`totalPages\`).
- **\`backend/services/wishlistService.js\`:** Wishlist DAO. Executes atomic MongoDB operations: \`$addToSet\` to prevent duplicate wishlist entries and \`$pull\` to remove items. Performs application-level joins to return populated product objects.
- **\`backend/services/orderService.js\`:** Authoritative financial engine. Enforces the **Option A shipping policy** (₹150 below ₹3,000 subtotal; free at ₹3,000+), validates stock status, checks clothing size availability, recalculates all line totals server-side, deduplicates identical items, and manages idempotency keys.
- **\`backend/services/storageService.js\`:** File manager. Implements path traversal mitigation using \`path.basename()\` and \`path.resolve()\`, safely deletes files, and builds public \`/uploads/\` URLs.

### Middleware Layer
- **\`backend/middleware/authMiddleware.js\`:** JWT verification middleware. Extracts tokens from \`req.cookies.techmart_token\` or Authorization headers, validates signatures, checks blocklists, and attaches decoded claims to \`req.user\`. Includes an optional variant for public routes.
- **\`backend/middleware/roleMiddleware.js\`:** RBAC guard factory (\`authorizeRoles(...roles)\`). Inspects \`req.user.role\` and rejects unauthorized customers with a standardized 403 Forbidden payload.
- **\`backend/middleware/uploadMiddleware.js\`:** Multer disk storage configuration. Enforces a 5MB file size limit, generates safe unique filenames (\`prod-img-<timestamp>-<hash>.<ext>\`), and restricts file types to JPEG, PNG, WebP, and GIF.
- **\`backend/middleware/validationMiddleware.js\`:** Request sanitizer and schema validator. Trims whitespace, strips dangerous HTML tags to prevent XSS, and enforces regex format rules for registration, login, and product updates.
- **\`backend/middleware/loggingMiddleware.js\`:** Request execution timer. Records incoming HTTP method and path, hooks into \`res.on('finish')\`, and logs request duration in milliseconds.
- **\`backend/middleware/errorMiddleware.js\`:** Centralized 4-argument error handler \`(err, req, res, next)\`. Maps internal errors (SyntaxError, MulterError, ValidationError, MongoError 11000) to clean, uniform JSON error structures with appropriate status codes.

### Events & Utilities
- **\`backend/events/authEvents.js\` & \`productEvents.js\`:** Custom EventEmitters implementing the Observer pattern. Emits decoupled audit logs for logins, registrations, product mutations, and image uploads.
- **\`backend/scripts/migrateData.js\`:** Safe, idempotent data migration utility. Reads \`frontend/data/products.json\`, \`clothing.json\`, and \`backend/data/users.json\`, performs validation checks, and upserts records into MongoDB Atlas without data corruption.
- **\`backend/utils/seedAdmin.js\`:** Command-line administrative seed script. Creates or updates the default administrator account (\`admin@techmart.in\`) using bcrypt hashing.
- **\`backend/utils/fileUtils.js\`:** Demonstrates atomic file operations using temporary swap files (\`.tmp\`) and mutex concurrency queues.

---

## 4.3 React Frontend (\`client/\`) Modules & Components

### Build & Mounting Core
- **\`client/index.html\`:** HTML5 entry document for the SPA. Preconnects Google Fonts (Playfair Display, Inter) and defines the root mounting div (\`<div id="root"></div>\`).
- **\`client/vite.config.js\`:** Vite 6 configuration. Configures the React SWC/Babel plugin and sets up the **reverse proxy** routing \`/api\` and \`/uploads\` requests directly to the Express server on port 3000.
- **\`client/src/main.jsx\`:** Application entry point. Uses \`ReactDOM.createRoot\` to mount the root \`<App />\` component within \`React.StrictMode\`.
- **\`client/src/App.jsx\`:** Provider composition root. Wraps the application hierarchy in \`BrowserRouter\`, \`AuthProvider\`, \`CartProvider\`, and \`WishlistProvider\`.
- **\`client/src/index.css\`:** Master CSS stylesheet containing the editorial design system: typography tokens, responsive CSS grids, pill filters, modals, drawer animations, and mobile breakpoints.

### Contexts & Custom Hooks
- **\`client/src/context/AuthContext.jsx\` & \`hooks/useAuth.js\`:** Provides global authentication state (\`user\`, \`isAuthenticated\`, \`isLoading\`, \`error\`) and actions (\`login\`, \`logout\`, \`checkAuth\`). Automatically verifies active sessions on mount via \`GET /api/auth/me\` without storing tokens in \`localStorage\`.
- **\`client/src/context/CartContext.jsx\` & \`hooks/useCart.js\`:** Manages shopping cart state using a pure **\`useReducer\`** pipeline. Implements action types (\`ADD_TO_CART\`, \`REMOVE_FROM_CART\`, \`UPDATE_QUANTITY\`, \`CLEAR_CART\`). Automatically synchronizes state with \`localStorage\` (\`techmart_cart_react\`) and computes derived values (\`totalItems\`, \`totalPrice\`).
- **\`client/src/context/WishlistContext.jsx\` & \`hooks/useWishlist.js\`:** Manages user wishlist state. Synchronizes saved items with MongoDB via \`/api/wishlist\` and optimizes UI checks using a memoized JavaScript \`Set\` for $O(1)$ membership lookup.

### Page Components (\`client/src/pages/\`)
- **\`Home.jsx\`:** Storefront homepage. Displays the luxury hero banner, the 2x2 "Shop by Category" grid, category filter pills, sorting controls, and four curated showcase rows (Electronics, Clothing, Home & Kitchen, Personal Care).
- **\`CategoryCatalogue.jsx\`:** Dynamic catalogue view for non-apparel departments. Supports search query parameters, multi-criteria filtering, price sorting, and pagination.
- **\`ClothingCatalogue.jsx\`:** Specialized fashion catalogue supporting department filtering (Men, Women, Unisex) and clothing type categories (Shirts, T-shirts, Trousers, Dresses).
- **\`ProductDetails.jsx\`:** Individual product view (\`/products/:id\`). Displays high-resolution imagery, price comparison, rating badges, interactive clothing size selector, out-of-stock indicators, and direct add-to-bag triggers.
- **\`Wishlist.jsx\`:** Viewport-fitted saved items dashboard. Allows customers to review saved products, move items directly into their cart, or remove items.
- **\`Checkout.jsx\`:** Secure order placement page. Captures shipping details with client-side regex validation, displays authoritative subtotal and Option A shipping fees, and generates cryptographic UUID idempotency keys to defeat double-submissions.
- **\`OrderHistory.jsx\`:** Paginated historical order view. Lists past orders with delivery statuses, formatted timestamps, and total financial amounts.
- **\`OrderDetails.jsx\`:** Detailed order receipt view (\`/orders/:id\`). Renders immutable product snapshots, itemized line totals, shipping address, and payment status.
- **\`Profile.jsx\`:** Customer account dashboard displaying verified account information and recent order summaries.
- **\`AdminDashboard.jsx\`:** RBAC-protected management console displaying live MongoDB Atlas inventory metrics and security notices.
- **\`Login.jsx\` & \`Register.jsx\`:** Controlled authentication forms with live validation feedback, session recovery, and viewport-fitted styling.
- **\`NotFound.jsx\`:** 404 error page displayed when users navigate to non-existent routes (such as the removed \`/state-demo\`).

### Reusable Components & Layouts
- **\`client/src/layouts/MainLayout.jsx\`:** Structural layout component wrapping child pages in \`<Header />\`, \`<CartDrawer />\`, \`<Outlet />\`, and \`<Footer />\`. Automatically hides headers and footers on Login, Register, and Wishlist pages for a focused viewport presentation.
- **\`client/src/components/ProductCard.jsx\`:** Standardized product card featuring lazy image loading, error fallbacks, badge overlays, wishlist heart toggles, size badges, and "Add to Bag" animations.
- **\`client/src/components/CartDrawer.jsx\`:** Slide-out shopping bag drawer featuring an animated **free shipping threshold progress meter**, line item quantity steppers, item removal triggers, and direct checkout navigation.
- **\`client/src/components/ProtectedRoute.jsx\`:** Higher-order route wrapper that checks \`isAuthenticated\` and \`requiredRole\`, redirecting unauthenticated visitors to \`/login\` while preserving their target location in route state.
- **\`client/src/services/api.js\`:** Centralized Fetch abstraction configuring \`credentials: 'include'\`, handling HTTP errors, and parsing JSON responses.

---

## 4.4 Preserved Vanilla Frontend (\`frontend/\`)

The preserved vanilla storefront demonstrates how the application functioned during CE-1 and proves backwards compatibility with the Express backend:
- **HTML Pages:** \`index.html\`, \`clothing.html\`, \`electronics.html\`, \`home-kitchen.html\`, \`personal-beauty.html\`, \`login.html\`, \`register.html\`.
- **CSS Stylesheets:** \`frontend/css/style.css\`, \`clothing.css\`, \`auth.css\`.
- **Vanilla JavaScript Modules:** \`frontend/js/app.js\`, \`clothing.js\`, \`auth.js\`, \`category-catalogue.js\`, \`data.js\`.
- **Static Seed Data:** \`frontend/data/products.json\` (33 items) and \`frontend/data/clothing.json\` (16 items). These files served as the authoritative source for the MongoDB Atlas migration.

---

## 4.5 Testing, Postman & Scratch Verification Scripts

- **\`test/runAllTests.js\`:** Master test orchestrator executing 141 backend test assertions across 8 test suites. Runs on port 4001 using the isolated test database \`techmart_test\`.
- **\`test/helpers.js\`:** Test isolation utility that overrides environment variables (\`process.env.USERS_FILE\`, \`process.env.PRODUCTS_FILE\`) to prevent test suites from modifying production data.
- **\`test/auth.test.js\`:** 15 assertions testing registration, email normalization, password security, login, logout, and token invalidation.
- **\`test/rbac.test.js\`:** 5 assertions testing customer access denial (403 Forbidden) and admin CRUD permissions.
- **\`test/products.test.js\`:** 11 assertions testing product collection retrieval, customId lookups, filtering, sorting, and pagination.
- **\`test/upload.test.js\`:** 7 assertions testing Multer file validation, MIME type whitelisting, file creation, and static retrieval.
- **\`test/wishlist.test.js\`:** 8 assertions testing user wishlist isolation, atomic duplicate prevention, and deletion safety.
- **\`test/orders.test.js\`:** 25 assertions testing server price calculation, Option A shipping fee boundaries (₹2,999.99 vs ₹3,000.00 vs ₹3,000.01), idempotency deduplication, and customer order history pagination.
- **\`postman/TechMart_API.postman_collection.json\`:** Ready-to-import Postman collection containing pre-configured requests, environment variables, and automated response validation scripts.
`;
}

module.exports = { getPart02 };
