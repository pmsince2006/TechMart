# TECHMART — Complete CE-1 to CE-2 Team Evaluation & Viva Preparation Guide

> **Target Audience:** TechMart Development Team, Co-presenters, Evaluation Committee  
> **Project Repository:** TechMart (Sable) E-Commerce Platform  
> **Stack:** React 18, Vite 6, Node.js, Express 5, MongoDB Atlas, Mongoose 9  
> **Evaluation Milestones Covered:** Continuous Evaluation 1 (CE-1) & Continuous Evaluation 2 (CE-2)  
> **Document Status:** Authoritative, Grounded in Actual Source Code  

---

## Table of Contents

- [Executive Overview & How to Use This Guide](#executive-overview--how-to-use-this-guide)
- [PART 1 — Source Code Inspection & Accuracy Guarantees](#part-1--source-code-inspection--accuracy-guarantees)
  - [1.1 Verification Methodology & Ground Truth](#11-verification-methodology--ground-truth)
  - [1.2 Reality vs. Legacy Documentation Audit](#12-reality-vs-legacy-documentation-audit)
  - [1.3 Zero-Secrets & Security Statement](#13-zero-secrets--security-statement)
- [PART 2 — Project Evolution: CE-1 to CE-2](#part-2--project-evolution-ce-1-to-ce-2)
  - [2.1 CE-1 Baseline Implementation (Historical Reconstruction)](#21-ce-1-baseline-implementation-historical-reconstruction)
  - [2.2 Detailed Comparison: CE-1 vs. CE-2](#22-detailed-comparison-ce-1-vs-ce-2)
  - [2.3 Chronological Project Milestones (Stage-by-Stage)](#23-chronological-project-milestones-stage-by-stage)
- [PART 3 — Complete Project Architecture](#part-3--complete-project-architecture)
  - [3.1 The 13 Architecture Layers Explained](#31-the-13-architecture-layers-explained)
  - [3.2 Diagram A: Complete System Architecture](#32-diagram-a-complete-system-architecture)
  - [3.3 Diagram B: Backend Layered Request Pipeline](#33-diagram-b-backend-layered-request-pipeline)
  - [3.4 Diagram C: React Frontend Component & State Architecture](#34-diagram-c-react-frontend-component--state-architecture)
  - [3.5 Diagram D: Database Schema & Entity Relationships](#35-diagram-d-database-schema--entity-relationships)
- [PART 4 — File-by-File Project Explanation](#part-4--file-by-file-project-explanation)
  - [4.1 Root Configuration & Documentation Files](#41-root-configuration--documentation-files)
  - [4.2 Backend Directory Structure & Modules](#42-backend-directory-structure--modules)
  - [4.3 React Frontend (`client/`) Modules & Components](#43-react-frontend-client-modules--components)
  - [4.4 Preserved Vanilla Frontend (`frontend/`)](#44-preserved-vanilla-frontend-frontend)
  - [4.5 Testing, Postman & Scratch Verification Scripts](#45-testing-postman--scratch-verification-scripts)
- [PART 5 — Module-Wise Implementation Deep Dive](#part-5--module-wise-implementation-deep-dive)
  - [5.1 Authentication, Registration & Session Recovery](#51-authentication-registration--session-recovery)
  - [5.2 User Profile & Current User Retrieval](#52-user-profile--current-user-retrieval)
  - [5.3 Product Catalogue & Polymorphic Inventory](#53-product-catalogue--polymorphic-inventory)
  - [5.4 Search, Filtering, Sorting & Pagination](#54-search-filtering-sorting--pagination)
  - [5.5 Product REST CRUD (Admin Boundary)](#55-product-rest-crud-admin-boundary)
  - [5.6 Product Image Uploads & Multer Storage](#56-product-image-uploads--multer-storage)
  - [5.7 User Wishlist (Atomic Operations & Isolation)](#57-user-wishlist-atomic-operations--isolation)
  - [5.8 Shopping Cart & useReducer State Transitions](#58-shopping-cart--usereducer-state-transitions)
  - [5.9 Checkout Process & Double-Submission Defense](#59-checkout-process--double-submission-defense)
  - [5.10 Server-Side Price Calculation & Option A Shipping](#510-server-side-price-calculation--option-a-shipping)
  - [5.11 Customer Order History & Immutable Snapshots](#511-customer-order-history--immutable-snapshots)
  - [5.12 Admin Console & Role-Based UI Boundaries](#512-admin-console--role-based-ui-boundaries)
  - [5.13 React Router & Protected Route Guards](#513-react-router--protected-route-guards)
  - [5.14 Database Connection Lifecycle & Windows DNS Resilience](#514-database-connection-lifecycle--windows-dns-resilience)
  - [5.15 Centralized Error Handling, Logging & EventEmitter Auditing](#515-centralized-error-handling-logging--eventemitter-auditing)
- [PART 6 — End-to-End Traced Workflows](#part-6--end-to-end-traced-workflows)
  - [Workflow 1: Application Boot & Reverse Proxy Handshake](#workflow-1-application-boot--reverse-proxy-handshake)
  - [Workflow 2: Customer Registration](#workflow-2-customer-registration)
  - [Workflow 3: Customer Login & HttpOnly Cookie Session](#workflow-3-customer-login--httponly-cookie-session)
  - [Workflow 4: Product Catalogue Retrieval & Rendering](#workflow-4-product-catalogue-retrieval--rendering)
  - [Workflow 5: Dynamic Search, Filtering & Sorting](#workflow-5-dynamic-search-filtering--sorting)
  - [Workflow 6: Wishlist Toggle & Server Sync](#workflow-6-wishlist-toggle--server-sync)
  - [Workflow 7: Cart Operations & LocalStorage Persistence](#workflow-7-cart-operations--localstorage-persistence)
  - [Workflow 8: Secure Checkout & Idempotent Order Creation](#workflow-8-secure-checkout--idempotent-order-creation)
  - [Workflow 9: Customer Order History & Receipt Lookup](#workflow-9-customer-order-history--receipt-lookup)
  - [Workflow 10: Admin Product Management & RBAC Protection](#workflow-10-admin-product-management--rbac-protection)
  - [Workflow 11: Multer Product Image Upload Pipeline](#workflow-11-multer-product-image-upload-pipeline)
- [PART 7 — Comprehensive API Documentation](#part-7--comprehensive-api-documentation)
- [PART 8 — Database Design & Mongoose Implementation](#part-8--database-design--mongoose-implementation)
- [PART 9 — Syllabus Topic Mapping (CE-1 & CE-2 Coverage)](#part-9--syllabus-topic-mapping-ce-1--ce-2-coverage)
- [PART 10 — How to Run & Demonstrate TechMart (Evaluation Day Guide)](#part-10--how-to-run--demonstrate-techmart-evaluation-day-guide)
- [PART 11 — Testing, Verification & Code Quality](#part-11--testing-verification--code-quality)
- [PART 12 — Master Technical Viva Preparation (84 Questions & Answers)](#part-12--master-technical-viva-preparation-84-questions--answers)
- [PART 13 — Quick Revision Sheets & Pitch Scripts](#part-13--quick-revision-sheets--pitch-scripts)
  - [13.1 One-Page Project Snapshot](#131-one-page-project-snapshot)
  - [13.2 File & Module Directory Cheat Sheet](#132-file--module-directory-cheat-sheet)
  - [13.3 Critical API Endpoints Cheat Sheet](#133-critical-api-endpoints-cheat-sheet)
  - [13.4 Database Schema Summary](#134-database-schema-summary)
  - [13.5 Authentication & Session Lifecycle Summary](#135-authentication--session-lifecycle-summary)
  - [13.6 Checkout & Shipping Rules Summary](#136-checkout--shipping-rules-summary)
  - [13.7 CE-1 vs. CE-2 Core Differentiators](#137-ce-1-vs-ce-2-core-differentiators)
  - [13.8 Critical CLI & Terminal Commands](#138-critical-cli--terminal-commands)
  - [13.9 Top 25 Rapid-Fire Viva Questions](#139-top-25-rapid-fire-viva-questions)
  - [13.10 Five-Minute Full Project Walkthrough Script](#1310-five-minute-full-project-walkthrough-script)
  - [13.11 Two-Minute Architecture Pitch Script](#1311-two-minute-architecture-pitch-script)
  - [13.12 Evaluation Day Live Demonstration Checklist](#1312-evaluation-day-live-demonstration-checklist)

---

## Executive Overview & How to Use This Guide

This guide is designed for **every member of the TechMart engineering team**. Whether you wrote code, designed UI, configured the database, or are preparing to present and defend the project before the examination committee, this document provides the exact technical answers, architecture diagrams, code traces, and theoretical justifications needed to excel in your Continuous Evaluation 2 (CE-2) viva.

### Why This Guide Exists
During CE-1, TechMart was presented as a functional static/vanilla web application backed by a prototype Node.js/Express server and flat JSON files. Between CE-1 and CE-2, the platform underwent an **enterprise full-stack transformation**:
1. Migrated persistence from flat JSON files to **MongoDB Atlas cloud database** via **Mongoose 9 ODM**, implementing compound indexing, text search, document polymorphism, and transactional snapshots.
2. Built a complete **React 18 Single-Page Application (SPA)** in `client/` powered by **Vite 6**, featuring **Context API**, **useReducer**, custom hooks, protected routes, and an editorial design system.
3. Hardened security with **HttpOnly cookie-based JWT sessions**, **10-round bcrypt password hashing**, **Role-Based Access Control (RBAC)**, **cryptographic idempotency keys**, and **server-authoritative pricing**.
4. Preserved the original vanilla storefront in `frontend/` in 100% working order on port 3000 to prove backwards compatibility and migration integrity.
5. Achieved **100% automated test pass rate** (141 backend assertions in `test/runAllTests.js`).

---

# PART 1 — Source Code Inspection & Accuracy Guarantees

## 1.1 Verification Methodology & Ground Truth
Every claim, line number, route, and code snippet in this guide has been cross-checked directly against the active repository codebase:
- **Backend source files:** `backend/server.js`, `backend/config/*`, `backend/controllers/*`, `backend/models/*`, `backend/routes/*`, `backend/services/*`, `backend/middleware/*`, `backend/utils/*`.
- **React frontend source files:** `client/src/App.jsx`, `client/src/main.jsx`, `client/src/routes/AppRoutes.jsx`, `client/src/context/*`, `client/src/hooks/*`, `client/src/pages/*`, `client/src/components/*`, `client/src/services/api.js`.
- **Database schemas:** Verified against live MongoDB Atlas cluster `ac-usdjbhd` (database: `techmart`).
- **Test runner:** Verified against `npm test` executing `test/runAllTests.js` on isolated test port `4001`.

## 1.2 Reality vs. Legacy Documentation Audit
In any evolving engineering project, early documentation can become outdated. To ensure you never state incorrect information during an evaluation, take note of these verified facts:

| Feature / Topic | What Older Docs Might Claim | Actual Implementation Reality |
|---|---|---|
| **Educational State Lab (`/state-demo`)** | Old docs mention a Stage 4B demonstration route at `/state-demo` and homepage banner. | **Completely Removed.** The banner in `Home.jsx`, the component `StateDemo.jsx`, and the route in `AppRoutes.jsx` have been cleaned up. Requests to `/state-demo` cleanly return the 404 Not Found page. |
| **Inventory / Stock Management** | Might be assumed that placing an order decrements an inventory counter. | **Inventory is boolean (`inStock`).** `orderService.js` validates that `product.inStock !== false`. It does not decrement a numeric stock counter because inventory quantity tracking was outside the syllabus scope. |
| **Admin Dashboard UI** | Might be assumed the React Admin Dashboard has a full GUI for creating and deleting products. | **UI is an RBAC Status & Metrics Console.** `AdminDashboard.jsx` displays live MongoDB counts and RBAC guards. Product creation, updates, deletions, and Multer uploads are implemented as **backend REST endpoints** (`POST /api/products`, `PUT`, `DELETE`, `POST /api/products/:id/image`) protected by `authorizeRoles('admin')`. |
| **Taxes & Shipping** | Might be assumed that GST or promotional discounts are calculated. | **Option A Shipping Only.** Under ₹3,000 subtotal charges flat ₹150; ₹3,000+ is free (₹0). Zero invented taxes or GST. Total strictly equals `subtotal + shippingCharge`. |
| **Client Assets Directory** | Might be assumed that images are stored in `client/src/assets/`. | **`client/src/assets/` contains only `.gitkeep`.** Hero and Category images are external Unsplash CDN URLs in JSX. Catalogue product images are stored as URLs in MongoDB and fetched dynamically via API. |
| **Admin Password** | Old docs might mention `AdminSecurePassword123!`. | **Current Password is `admin1234`.** In Stage 5, the administrator account (`admin@techmart.in`) password was securely reset using bcrypt with 10 salt rounds to `admin1234`. |

## 1.3 Zero-Secrets & Security Statement
This guide strictly complies with security best practices:
- **No private secrets:** Raw JWT secrets, database connection passwords, and private environment strings are omitted.
- **Generic references:** Secrets are documented using references to `.env.example` or safe placeholders (e.g. `<ADMIN_JWT>`, `mongodb+srv://<cluster-uri>/techmart`).

---

# PART 2 — Project Evolution: CE-1 to CE-2

## 2.1 CE-1 Baseline Implementation (Historical Reconstruction)
During Continuous Evaluation 1 (CE-1), TechMart was evaluated as a foundational web application. Git commit `1428246` (*"Initial commit: Baseline TechMart project before backend syllabus upgrade"*) documents the exact baseline:

1. **HTML & Page Structure:**
   - Standalone multi-page HTML documents in `frontend/`: `index.html` (homepage), `clothing.html` (clothing catalogue), `login.html`, and `register.html`.
   - Semantic markup: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`.
2. **CSS & Styling:**
   - Pure CSS stylesheets: `frontend/css/style.css`, `frontend/css/clothing.css`, `frontend/css/auth.css`.
   - Flexbox navigation, 4-column product grids, media queries for mobile responsiveness.
3. **Vanilla JavaScript & DOM Manipulation:**
   - `frontend/js/app.js` and `frontend/js/clothing.js`: Imperative DOM updates using `document.getElementById`, `document.querySelector`, `innerHTML` string templates, and `addEventListener`.
4. **Asynchronous JavaScript & Fetch API:**
   - Fetching static JSON files (`frontend/data/products.json`, `frontend/data/clothing.json`) using `fetch()` and `async/await`.
5. **Node.js & Initial Backend:**
   - Monolithic `backend/server.js` and `backend/routes/authRoutes.js`.
   - Basic Express server running on port 3000, serving static frontend files.
   - User persistence was backed by a flat JSON file: `backend/data/users.json`.
   - Passwords hashed using bcrypt; basic session token generation.

## 2.2 Detailed Comparison: CE-1 vs. CE-2

| Architectural Area | CE-1 Implementation (Baseline) | CE-2 Implementation (Current Release) | Why the Change Was Made | Primary Files Involved |
|---|---|---|---|---|
| **Data Persistence** | Flat JSON files (`users.json`, `products.json`) read/written with `fs.promises` | **MongoDB Atlas Cloud Database** managed via **Mongoose 9 ODM** | JSON files lack concurrency safety, indexing, ACID transactions, and query scalability. | `backend/config/database.js`, `backend/models/*` |
| **Data Models** | Unstructured JSON arrays without runtime schema enforcement | **Mongoose Schemas** with strict type validation, enums, required rules, and custom validators | Enforces domain integrity, eliminates corrupt records, and prevents injection attacks. | `backend/models/User.js`, `Product.js`, `Order.js` |
| **Database Indexing** | No indexing; manual JavaScript `.find()` and `.filter()` array scans ($O(N)$) | **B-Tree Compound, Text, and Sparse Unique Indexes** | Optimizes catalogue queries ($O(log N)$) and enforces unique constraints (emails, idempotency). | `backend/models/Product.js`, `backend/models/Order.js` |
| **Frontend Framework** | Multi-page vanilla HTML/JS with page reloads and manual DOM manipulation | **React 18 Single-Page Application (SPA)** with Vite 6 build system | Eliminates page reloads, enables declarative component reuse, and manages complex state cleanly. | `client/src/App.jsx`, `client/src/pages/*` |
| **Client Routing** | Browser-native HTML page navigation (`window.location.href`) | **React Router v6** declarative client-side routing with protected route boundaries | Enables instantaneous transitions, scroll preservation, and client-side authentication guards. | `client/src/routes/AppRoutes.jsx`, `ProtectedRoute.jsx` |
| **Global State Management** | Global `window` objects and ad-hoc `localStorage` strings | **React Context API** + **useReducer** (`AuthContext`, `CartContext`, `WishlistContext`) | Provides predictable, unidirectional state flow without prop-drilling or race conditions. | `client/src/context/*`, `client/src/hooks/*` |
| **Authentication Flow** | Client-accessible tokens or basic sessions | **Stateless JWTs stored in HttpOnly, SameSite=Lax Cookies** | Completely shields session tokens from JavaScript access, mitigating Cross-Site Scripting (XSS). | `backend/services/authService.js`, `AuthContext.jsx` |
| **Authorization (RBAC)** | Minimal role checks embedded in route handlers | **Modular RBAC Middleware Factory** (`authorizeRoles('admin')`) | Strictly decouples authorization logic from business logic; returns uniform 403 Forbidden. | `backend/middleware/roleMiddleware.js` |
| **Wishlist Architecture** | Client-only `localStorage` or static dummy lists | **Server-Synced Persistent Wishlist** in MongoDB via atomic `$addToSet` / `$pull` | Allows customers to access saved items across multiple devices; guarantees atomic concurrency. | `backend/services/wishlistService.js`, `WishlistContext.jsx` |
| **Shopping Cart** | Imperative DOM array operations in vanilla JS | Pure **`useReducer` Cart Pipeline** with validated `localStorage` hydration | Guarantees immutability, atomic quantity changes, and variant (size) discrimination. | `client/src/context/CartContext.jsx` |
| **Checkout & Pricing** | Client-calculated totals sent directly to server (insecure) | **Server-Authoritative Price Recalculation** from MongoDB; client prices ignored | Defeats parameter tampering, price manipulation, and inspect-element fraud. | `backend/services/orderService.js`, `Checkout.jsx` |
| **Shipping Policy** | Undefined or hardcoded arbitrary fee | **Option A Shipping Policy**: Flat ₹150 below ₹3,000 subtotal; free (₹0) at ₹3,000+ | Clear, server-enforced business rule reflected identically in Cart, Checkout, and Receipts. | `backend/services/orderService.js`, `CartDrawer.jsx` |
| **Double-Submission Defense** | Vulnerable to rapid repeated button clicks | **RFC4122 Cryptographic UUID Idempotency Keys** with MongoDB Sparse Unique Index | Prevents duplicate charges and multiple order creation on network retries. | `client/src/pages/Checkout.jsx`, `Order.js` |
| **Order History** | No order tracking or history capability | **Paginated Customer Order History & Immutable Snapshots** | Gives customers full audit trails of past orders; isolates orders strictly by authenticated `userId`. | `backend/services/orderService.js`, `OrderHistory.jsx` |
| **Backend Architecture** | Monolithic server script mixing HTTP, routes, and data logic | **Clean 3-Tier Layered Architecture** (Controllers -> Services -> Models/DAO) | Separates concerns, facilitates unit/integration testing, and follows enterprise patterns. | `backend/controllers/*`, `backend/services/*` |
| **File Uploads** | Basic placeholder upload directory | **Multer 2.5 Multipart Pipeline** with MIME whitelisting, 5MB limit, and static serving | Safe file validation, cryptographic filename hashing, and path traversal defense. | `backend/middleware/uploadMiddleware.js`, `storageService.js` |
| **Automated Testing** | 34 basic assertions in a single test script | **141 Automated Assertions** across 8 test suites with complete fixture/database isolation | Guarantees zero regression across auth, RBAC, CRUD, uploads, wishlist, and checkout. | `test/runAllTests.js`, `test/*` |

## 2.3 Chronological Project Milestones (Stage-by-Stage)

```
+----------------------------------------------------------------------------------------------------+
|                                    PROJECT EVOLUTION ROADMAP                                       |
+----------------------------------------------------------------------------------------------------+
| [Stage 1-2] CE-1 Baseline       -> Vanilla Storefront + Express/JSON Prototype (Port 3000)         |
| [Stage 3]   Backend Refactoring -> Layered Controllers/Services, JWT Cookies, RBAC, Multer, Tests   |
| [Stage 4A]  MongoDB Migration   -> Mongoose 9 Models, Atlas Cloud DB, Idempotent Data Migration    |
| [Stage 4B]  React 18 SPA Setup  -> Vite 6, React Router v6, AuthContext, CartContext (Port 5173)   |
| [Stage 4C]  React Storefront    -> Home, Category Catalogue, Clothing Catalogue, Product Details   |
| [Stage 4D.1] Cart & Wishlist    -> Slide-out Bag Drawer, MongoDB-Backed Wishlist, Heart Toggles    |
| [Stage 4D.2] Checkout & Orders  -> Option A Shipping, Server Pricing, Idempotency, Order History   |
| [Stage 5]   Refinements & Audit -> Clean Viewports, Dev Banner Cleanup, Admin Reset, 141 Tests     |
+----------------------------------------------------------------------------------------------------+
```

1. **Stage 1 & 2 — CE-1 Baseline & Monolithic Prototype:**
   - Delivered multi-page vanilla storefront in `frontend/` and prototype Express server.
   - Solved basic e-commerce browsing, static product listings, and prototype authentication.
   - Verified via manual browser testing.
2. **Stage 3 — Backend Refactoring & Syllabus Alignment:**
   - Migrated to 3-tier architecture: `controllers/`, `services/`, `middleware/`, `routes/`, `utils/`.
   - Introduced HttpOnly cookie JWT authentication, RBAC, Multer image upload pipeline, and Node.js core demo endpoints (streams, buffers, crypto, EventEmitter).
   - Verified via 70 automated test assertions in `test/`.
3. **Stage 4A — MongoDB Atlas & Mongoose ODM Migration:**
   - Connected cloud MongoDB Atlas cluster `ac-usdjbhd`.
   - Implemented schemas: `User.js`, `Product.js`, `Order.js`.
   - Created safe idempotent migration utility `backend/scripts/migrateData.js`.
   - Solved data volatility and concurrency risks of flat JSON files.
   - Verified via dry-run and execution audits.
4. **Stage 4B — React 18 & Vite SPA Foundation:**
   - Bootstrapped `client/` with Vite 6, React 18, and React Router v6.
   - Created `AuthContext.jsx`, `CartContext.jsx`, `WishlistContext.jsx`, and custom hooks.
   - Configured Vite reverse proxy to seamlessly route `/api` and `/uploads` to port 3000.
   - Verified via React component tests and route resolution tests.
5. **Stage 4C — Storefront Catalogue & Product Details:**
   - Built `Home.jsx`, `CategoryCatalogue.jsx`, `ClothingCatalogue.jsx`, and `ProductDetails.jsx`.
   - Implemented dynamic search filtering, category pills, price/rating sorting, and pagination.
   - Solved full-catalogue browsing in React with zero page reloads.
   - Verified via 52 automated browser/DOM assertions.
6. **Stage 4D.1 — Cart Drawer & Wishlist Integration:**
   - Implemented `CartDrawer.jsx` with free shipping progress meter and quantity steppers.
   - Implemented user-scoped wishlist persistence backed by MongoDB Atlas.
   - Verified via 37 automated product and wishlist assertions.
7. **Stage 4D.2 — Secure Checkout, Option A Shipping & Customer Dashboard:**
   - Built `Checkout.jsx`, `OrderHistory.jsx`, `OrderDetails.jsx`, `Profile.jsx`, and `AdminDashboard.jsx`.
   - Enforced server-authoritative pricing and Option A shipping policy (₹150 under ₹3,000; free at ₹3,000+).
   - Added cryptographic idempotency keys to defeat double-submission.
   - Verified via 36 automated checkout assertions and live browser verification.
8. **Stage 5 — Final UI Refinements & Quality Audit:**
   - Polished viewports for Wishlist, Login, and Register (removed extraneous header/footer).
   - Removed Development Mode / Educational State Lab banner and route (`/state-demo`).
   - Securely reset admin password to `admin1234`.
   - Executed full 141-assertion test suite with 100% pass rate.


---

# PART 3 — Complete Project Architecture

## 3.1 The 13 Architecture Layers Explained

The TechMart application is organized into 13 distinct architectural layers, ensuring loose coupling, separation of concerns, and enterprise-grade maintainability:

1. **Browser / Client Runtime Layer:** The user's web browser executing standard ECMAScript, rendering the DOM, managing cookies, handling user events, and storing local offline cart state in `localStorage`.
2. **React 18 Single-Page Application (SPA):** Located in `client/`. Built with Vite 6. Utilizes virtual DOM diffing, component-based view composition, and client-side routing. Runs in development on `http://localhost:5173`.
3. **Preserved Vanilla JavaScript Frontend:** Located in `frontend/`. Multi-page HTML/CSS/JS storefront served directly by Express on `http://localhost:3000`. Acts as the verified baseline demonstrating non-destructive backwards compatibility.
4. **Centralized API Client Service:** Encapsulated in `client/src/services/api.js`. An abstraction over the native Fetch API that automatically serializes JSON, attaches `credentials: 'include'` for HttpOnly cookies, and maps HTTP error status codes into typed `ApiError` objects.
5. **Node.js HTTP Server Core:** `backend/server.js` wraps the Express app in Node's native `http.createServer(app)`. Manages port binding, connection keep-alives, socket lifecycles, and graceful process teardown (`SIGINT`/`SIGTERM`).
6. **Express Application & Middleware Pipeline:** A sequential chain of request interceptors: request logging, CORS headers, JSON/URL-encoded body parsers (1MB limit), cookie parsing, static asset serving, and centralized 4-parameter error handling.
7. **Modular RESTful Routing Layer:** Sub-routers constructed with `express.Router()` in `backend/routes/*`. Enforces HTTP verbs (GET, POST, PUT, PATCH, DELETE) and maps URI paths to controller functions.
8. **Controller Layer:** Located in `backend/controllers/*`. Pure HTTP transport handlers that extract `req.body`, `req.params`, and `req.query`, invoke underlying service methods, and format uniform JSON responses with correct HTTP status codes.
9. **Domain Service Layer:** Located in `backend/services/*`. Contains all business logic, financial calculations, Option A shipping fee rules, password hashing, JWT signing, and data transformations. Completely independent of HTTP request/response objects.
10. **Data Access Object (DAO) / Mongoose Models:** Located in `backend/models/*`. Defines Mongoose schemas for `User`, `Product`, and `Order`. Enforces database validation, custom types, subdocuments, compound/text indexes, and safe JSON serialization.
11. **Persistence Layer (MongoDB Atlas Cloud):** Multi-tenant cloud NoSQL database cluster (`ac-usdjbhd`). Maintains the active `techmart` production database and the isolated `techmart_test` database for automated test suites.
12. **Static & File Upload Infrastructure:** `backend/uploads/` directory managed by Multer 2.5 for product images, combined with `backend/services/storageService.js` providing path traversal protection and static URL generation.
13. **Security, Auth & RBAC Layer:** Decoupled security subsystems: 10-round bcrypt password hashing, stateless signed JWTs, HttpOnly cookie lifecycle management, and `authorizeRoles('admin')` route guards.

---

## 3.2 Diagram A: Complete System Architecture

```mermaid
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
```

---

## 3.3 Diagram B: Backend Layered Request Pipeline

```mermaid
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
```

---

## 3.4 Diagram C: React Frontend Component & State Architecture

```mermaid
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
```

---

## 3.5 Diagram D: Database Schema & Entity Relationships

```mermaid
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
```

### Referential vs. Embedded Data Design Strategy
- **Why Embed Order Items and Shipping Addresses?** In e-commerce, once an order is placed, it represents a legal and financial contract. If a merchant later edits a product's title, image, or price in the catalogue, past order history **must never change**. By embedding an immutable snapshot of `orderItemSchema` and `shippingAddressSchema` directly inside the `Order` document, TechMart guarantees historical data integrity and enables single-query order retrieval without slow multi-table joins.
- **Why Reference Wishlist Items?** Conversely, a user's wishlist represents an active intent to buy in the present. If a product goes on sale or changes, the user expects to see the current price and stock status. Storing product `customId` strings in `user.wishlist` allows `wishlistService.js` to dynamically resolve current product details via `Product.find({ customId: { $in: user.wishlist } })`.

---

# PART 4 — File-by-File Project Explanation

## 4.1 Root Configuration & Documentation Files

### 1. `package.json` (Root)
- **Role:** Central project manifest and script orchestrator.
- **Dependencies:** `bcryptjs` (^3.0.3), `cookie-parser` (^1.4.7), `dotenv` (^18.0.10), `express` (^5.3.0), `jsonwebtoken` (^9.0.3), `mongoose` (^9.12.3), `multer` (^2.5.0). DevDependency: `eslint` (^10.15.0).
- **Scripts:**
  - `npm start`: Boots production Express server on port 3000 (`node backend/server.js`).
  - `npm test`: Executes the complete 141-assertion automated test runner on isolated test port 4001 (`node test/runAllTests.js`).
  - `npm run lint`: Validates code quality across `backend/` and `test/` using ESLint flat configuration.
  - `npm run seed:admin`: CLI utility to seed or promote administrator accounts (`node backend/utils/seedAdmin.js`).

### 2. `.env.example`
- **Role:** Publicly versioned environment template.
- **Contents:** Documents all required configuration keys (`PORT=3000`, `HOST=0.0.0.0`, `NODE_ENV=development`, `JWT_SECRET`, `COOKIE_NAME`, `ADMIN_EMAIL`, etc.) without exposing live database URIs or private production credentials.

### 3. `eslint.config.js` & `.eslintrc.json`
- **Role:** Modern ESLint flat configuration enforcing ES2022 standards, Node.js global rules, and consistent code formatting across backend scripts. Ensures zero lint warnings.

### 4. `techmart-api-tests.http`
- **Role:** Standardized HTTP REST Client file compatible with the VS Code REST Client extension.
- **Contents:** Six executable requests covering backend health, product retrieval, admin login, session verification (`/api/auth/me`), wishlist retrieval, and order history. Allows examiners to test backend APIs without opening external tools.

---

## 4.2 Backend Directory Structure & Modules

### Server Core & Configuration
- **`backend/server.js`:** The master backend application entry point. Imports Express, creates the app, encapsulates it within Node's native `http.createServer(app)`, mounts the middleware stack, registers modular routes (`/api/auth`, `/api`, `/api/wishlist`, `/api/orders`, `/api/demo`), serves static frontend files, and sets up process lifecycle listeners for graceful shutdown (`SIGINT`, `SIGTERM`).
- **`backend/config/environment.js`:** Centralized configuration provider. Resolves absolute directory paths (`root`, `backend`, `frontend`, `uploads`, `data`), reads `.env` variables with safe fallback defaults, and structures JWT, cookie, database, and admin seed parameters.
- **`backend/config/database.js`:** Mongoose connection manager. Implements dynamic connection options, connection pooling, and lifecycle event monitoring (`connected`, `error`, `disconnected`). Includes an automatic **Windows local DNS fallback** that retries via public DNS resolvers (`8.8.8.8`, `1.1.1.1`) when local ISPs refuse SRV queries.

### Models Layer (Mongoose 9 ODM)
- **`backend/models/User.js`:** Defines the user schema with fields: `customId` (unique index), `name`, `email` (unique index, lowercase), `role` ('customer' | 'admin'), `passwordHash` (`select: false` for security), and `wishlist` (array of strings). Implements instance method `verifyPassword(candidate)` and virtual property `id` mapping to `customId`.
- **`backend/models/Product.js`:** Defines the polymorphic product schema. Unifies main catalogue items and clothing items in a single collection using `catalogType: 'main' | 'clothing'`. Configures compound indexes (`category + price`, `catalogType + inStock`) and a weighted full-text search index on `name` (weight 10), `subcategory` (weight 5), and `description` (weight 1).
- **`backend/models/Order.js`:** Defines the transaction snapshot schema. Contains embedded `orderItemSchema` and `shippingAddressSchema` subdocuments. Implements a compound index on `userId + createdAt` for reverse-chronological order history and a **sparse unique index on `idempotencyKey`** to guarantee zero duplicate charges.

### Controllers Layer
- **`backend/controllers/authController.js`:** Handles user registration (`POST /api/auth/register`), customer/admin login (`POST /api/auth/login`), session profile lookup (`GET /api/auth/me`), and logout (`POST /api/auth/logout`). Sets and clears HttpOnly JWT cookies.
- **`backend/controllers/productController.js`:** Handles product catalogue queries (`GET /api/products`, `GET /api/clothing`, `GET /api/categories`), product detail lookups (`GET /api/products/:id`), administrative CRUD operations (`POST`, `PUT`, `PATCH`, `DELETE`), and Multer image uploads (`POST /api/products/:id/image`).
- **`backend/controllers/wishlistController.js`:** Handles authenticated user wishlist retrieval (`GET /api/wishlist`), item addition (`POST /api/wishlist`), and item removal (`DELETE /api/wishlist/:productId`).
- **`backend/controllers/orderController.js`:** Handles order placement (`POST /api/orders`), customer order history (`GET /api/orders`), and individual order receipts (`GET /api/orders/:id`).

### Services Layer (Business Logic)
- **`backend/services/authService.js`:** User DAO. Handles 10-round bcrypt password hashing, credential comparison, stateless JWT generation with standard claims, token verification, in-memory token blocklisting for revoked tokens, and secure cookie attribute construction.
- **`backend/services/productService.js`:** Product DAO. Implements dynamic query generation, full-text regex search with injection defense (`escapeRegex`), category filtering, price range boundaries, multi-field sorting, and pagination envelopes (`page`, `limit`, `total`, `totalPages`).
- **`backend/services/wishlistService.js`:** Wishlist DAO. Executes atomic MongoDB operations: `$addToSet` to prevent duplicate wishlist entries and `$pull` to remove items. Performs application-level joins to return populated product objects.
- **`backend/services/orderService.js`:** Authoritative financial engine. Enforces the **Option A shipping policy** (₹150 below ₹3,000 subtotal; free at ₹3,000+), validates stock status, checks clothing size availability, recalculates all line totals server-side, deduplicates identical items, and manages idempotency keys.
- **`backend/services/storageService.js`:** File manager. Implements path traversal mitigation using `path.basename()` and `path.resolve()`, safely deletes files, and builds public `/uploads/` URLs.

### Middleware Layer
- **`backend/middleware/authMiddleware.js`:** JWT verification middleware. Extracts tokens from `req.cookies.techmart_token` or Authorization headers, validates signatures, checks blocklists, and attaches decoded claims to `req.user`. Includes an optional variant for public routes.
- **`backend/middleware/roleMiddleware.js`:** RBAC guard factory (`authorizeRoles(...roles)`). Inspects `req.user.role` and rejects unauthorized customers with a standardized 403 Forbidden payload.
- **`backend/middleware/uploadMiddleware.js`:** Multer disk storage configuration. Enforces a 5MB file size limit, generates safe unique filenames (`prod-img-<timestamp>-<hash>.<ext>`), and restricts file types to JPEG, PNG, WebP, and GIF.
- **`backend/middleware/validationMiddleware.js`:** Request sanitizer and schema validator. Trims whitespace, strips dangerous HTML tags to prevent XSS, and enforces regex format rules for registration, login, and product updates.
- **`backend/middleware/loggingMiddleware.js`:** Request execution timer. Records incoming HTTP method and path, hooks into `res.on('finish')`, and logs request duration in milliseconds.
- **`backend/middleware/errorMiddleware.js`:** Centralized 4-argument error handler `(err, req, res, next)`. Maps internal errors (SyntaxError, MulterError, ValidationError, MongoError 11000) to clean, uniform JSON error structures with appropriate status codes.

### Events & Utilities
- **`backend/events/authEvents.js` & `productEvents.js`:** Custom EventEmitters implementing the Observer pattern. Emits decoupled audit logs for logins, registrations, product mutations, and image uploads.
- **`backend/scripts/migrateData.js`:** Safe, idempotent data migration utility. Reads `frontend/data/products.json`, `clothing.json`, and `backend/data/users.json`, performs validation checks, and upserts records into MongoDB Atlas without data corruption.
- **`backend/utils/seedAdmin.js`:** Command-line administrative seed script. Creates or updates the default administrator account (`admin@techmart.in`) using bcrypt hashing.
- **`backend/utils/fileUtils.js`:** Demonstrates atomic file operations using temporary swap files (`.tmp`) and mutex concurrency queues.

---

## 4.3 React Frontend (`client/`) Modules & Components

### Build & Mounting Core
- **`client/index.html`:** HTML5 entry document for the SPA. Preconnects Google Fonts (Playfair Display, Inter) and defines the root mounting div (`<div id="root"></div>`).
- **`client/vite.config.js`:** Vite 6 configuration. Configures the React SWC/Babel plugin and sets up the **reverse proxy** routing `/api` and `/uploads` requests directly to the Express server on port 3000.
- **`client/src/main.jsx`:** Application entry point. Uses `ReactDOM.createRoot` to mount the root `<App />` component within `React.StrictMode`.
- **`client/src/App.jsx`:** Provider composition root. Wraps the application hierarchy in `BrowserRouter`, `AuthProvider`, `CartProvider`, and `WishlistProvider`.
- **`client/src/index.css`:** Master CSS stylesheet containing the editorial design system: typography tokens, responsive CSS grids, pill filters, modals, drawer animations, and mobile breakpoints.

### Contexts & Custom Hooks
- **`client/src/context/AuthContext.jsx` & `hooks/useAuth.js`:** Provides global authentication state (`user`, `isAuthenticated`, `isLoading`, `error`) and actions (`login`, `logout`, `checkAuth`). Automatically verifies active sessions on mount via `GET /api/auth/me` without storing tokens in `localStorage`.
- **`client/src/context/CartContext.jsx` & `hooks/useCart.js`:** Manages shopping cart state using a pure **`useReducer`** pipeline. Implements action types (`ADD_TO_CART`, `REMOVE_FROM_CART`, `UPDATE_QUANTITY`, `CLEAR_CART`). Automatically synchronizes state with `localStorage` (`techmart_cart_react`) and computes derived values (`totalItems`, `totalPrice`).
- **`client/src/context/WishlistContext.jsx` & `hooks/useWishlist.js`:** Manages user wishlist state. Synchronizes saved items with MongoDB via `/api/wishlist` and optimizes UI checks using a memoized JavaScript `Set` for $O(1)$ membership lookup.

### Page Components (`client/src/pages/`)
- **`Home.jsx`:** Storefront homepage. Displays the luxury hero banner, the 2x2 "Shop by Category" grid, category filter pills, sorting controls, and four curated showcase rows (Electronics, Clothing, Home & Kitchen, Personal Care).
- **`CategoryCatalogue.jsx`:** Dynamic catalogue view for non-apparel departments. Supports search query parameters, multi-criteria filtering, price sorting, and pagination.
- **`ClothingCatalogue.jsx`:** Specialized fashion catalogue supporting department filtering (Men, Women, Unisex) and clothing type categories (Shirts, T-shirts, Trousers, Dresses).
- **`ProductDetails.jsx`:** Individual product view (`/products/:id`). Displays high-resolution imagery, price comparison, rating badges, interactive clothing size selector, out-of-stock indicators, and direct add-to-bag triggers.
- **`Wishlist.jsx`:** Viewport-fitted saved items dashboard. Allows customers to review saved products, move items directly into their cart, or remove items.
- **`Checkout.jsx`:** Secure order placement page. Captures shipping details with client-side regex validation, displays authoritative subtotal and Option A shipping fees, and generates cryptographic UUID idempotency keys to defeat double-submissions.
- **`OrderHistory.jsx`:** Paginated historical order view. Lists past orders with delivery statuses, formatted timestamps, and total financial amounts.
- **`OrderDetails.jsx`:** Detailed order receipt view (`/orders/:id`). Renders immutable product snapshots, itemized line totals, shipping address, and payment status.
- **`Profile.jsx`:** Customer account dashboard displaying verified account information and recent order summaries.
- **`AdminDashboard.jsx`:** RBAC-protected management console displaying live MongoDB Atlas inventory metrics and security notices.
- **`Login.jsx` & `Register.jsx`:** Controlled authentication forms with live validation feedback, session recovery, and viewport-fitted styling.
- **`NotFound.jsx`:** 404 error page displayed when users navigate to non-existent routes (such as the removed `/state-demo`).

### Reusable Components & Layouts
- **`client/src/layouts/MainLayout.jsx`:** Structural layout component wrapping child pages in `<Header />`, `<CartDrawer />`, `<Outlet />`, and `<Footer />`. Automatically hides headers and footers on Login, Register, and Wishlist pages for a focused viewport presentation.
- **`client/src/components/ProductCard.jsx`:** Standardized product card featuring lazy image loading, error fallbacks, badge overlays, wishlist heart toggles, size badges, and "Add to Bag" animations.
- **`client/src/components/CartDrawer.jsx`:** Slide-out shopping bag drawer featuring an animated **free shipping threshold progress meter**, line item quantity steppers, item removal triggers, and direct checkout navigation.
- **`client/src/components/ProtectedRoute.jsx`:** Higher-order route wrapper that checks `isAuthenticated` and `requiredRole`, redirecting unauthenticated visitors to `/login` while preserving their target location in route state.
- **`client/src/services/api.js`:** Centralized Fetch abstraction configuring `credentials: 'include'`, handling HTTP errors, and parsing JSON responses.

---

## 4.4 Preserved Vanilla Frontend (`frontend/`)

The preserved vanilla storefront demonstrates how the application functioned during CE-1 and proves backwards compatibility with the Express backend:
- **HTML Pages:** `index.html`, `clothing.html`, `electronics.html`, `home-kitchen.html`, `personal-beauty.html`, `login.html`, `register.html`.
- **CSS Stylesheets:** `frontend/css/style.css`, `clothing.css`, `auth.css`.
- **Vanilla JavaScript Modules:** `frontend/js/app.js`, `clothing.js`, `auth.js`, `category-catalogue.js`, `data.js`.
- **Static Seed Data:** `frontend/data/products.json` (33 items) and `frontend/data/clothing.json` (16 items). These files served as the authoritative source for the MongoDB Atlas migration.

---

## 4.5 Testing, Postman & Scratch Verification Scripts

- **`test/runAllTests.js`:** Master test orchestrator executing 141 backend test assertions across 8 test suites. Runs on port 4001 using the isolated test database `techmart_test`.
- **`test/helpers.js`:** Test isolation utility that overrides environment variables (`process.env.USERS_FILE`, `process.env.PRODUCTS_FILE`) to prevent test suites from modifying production data.
- **`test/auth.test.js`:** 15 assertions testing registration, email normalization, password security, login, logout, and token invalidation.
- **`test/rbac.test.js`:** 5 assertions testing customer access denial (403 Forbidden) and admin CRUD permissions.
- **`test/products.test.js`:** 11 assertions testing product collection retrieval, customId lookups, filtering, sorting, and pagination.
- **`test/upload.test.js`:** 7 assertions testing Multer file validation, MIME type whitelisting, file creation, and static retrieval.
- **`test/wishlist.test.js`:** 8 assertions testing user wishlist isolation, atomic duplicate prevention, and deletion safety.
- **`test/orders.test.js`:** 25 assertions testing server price calculation, Option A shipping fee boundaries (₹2,999.99 vs ₹3,000.00 vs ₹3,000.01), idempotency deduplication, and customer order history pagination.
- **`postman/TechMart_API.postman_collection.json`:** Ready-to-import Postman collection containing pre-configured requests, environment variables, and automated response validation scripts.


---

# PART 5 — Module-Wise Implementation Deep Dive

## 5.1 Authentication, Registration & Session Recovery
- **What It Does:** Enables new visitors to register as customers, existing users to log in securely, and existing sessions to automatically recover on page refresh without exposing JWT tokens in client storage.
- **Frontend Files:** `client/src/pages/Register.jsx`, `client/src/pages/Login.jsx`, `client/src/context/AuthContext.jsx`, `client/src/hooks/useAuth.js`.
- **Backend Files:** `backend/routes/authRoutes.js`, `backend/controllers/authController.js`, `backend/services/authService.js`, `backend/middleware/authMiddleware.js`.
- **Database Model:** `backend/models/User.js` (users collection).
- **API Endpoints:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- **Interaction & Workflow:** When a customer registers, input fields are validated using regular expressions. `api.post('/api/auth/register')` sends the payload to Express. `authService.registerUser()` verifies email uniqueness, hashes the password with 10 salt rounds of bcrypt, assigns the `customer` role, saves the document in MongoDB Atlas, and generates a signed JWT. The token is set in an `HttpOnly`, `SameSite=Lax` cookie named `techmart_token`. On application load, `AuthContext` calls `GET /api/auth/me`. The browser automatically transmits the cookie, the server verifies the JWT, and the user profile state is hydrated seamlessly.
- **Security & Concepts:** Salting defeats rainbow table attacks; HttpOnly flags prevent XSS token theft; SameSite=Lax mitigates CSRF attacks; `passwordHash` has `select: false` to prevent accidental serialization.

## 5.2 User Profile & Current User Retrieval
- **What It Does:** Renders verified account information, live statistics (total orders placed), and recent order activity for the authenticated customer.
- **Frontend Files:** `client/src/pages/Profile.jsx`, `client/src/components/Header.jsx`.
- **Backend Files:** `backend/routes/authRoutes.js`, `backend/routes/orderRoutes.js`, `backend/controllers/authController.js`, `backend/controllers/orderController.js`.
- **Database Models:** `User.js`, `Order.js`.
- **API Endpoints:** `GET /api/auth/me`, `GET /api/orders?page=1&limit=3`.
- **Interaction & Workflow:** Visiting `/profile` triggers an authenticated request. `authController.getMe` extracts the authenticated user customId from `req.user.id`, queries MongoDB, and returns the sanitized user object (with `_id`, `__v`, and `passwordHash` stripped). Simultaneously, `orderController.getOrders` retrieves the customer's recent orders to display lifetime order metrics.

## 5.3 Product Catalogue & Polymorphic Inventory
- **What It Does:** Unifies two distinct catalog types—general products and apparel with size variants—in a single, high-performance database collection.
- **Frontend Files:** `client/src/pages/Home.jsx`, `client/src/pages/CategoryCatalogue.jsx`, `client/src/pages/ClothingCatalogue.jsx`, `client/src/components/ProductCard.jsx`.
- **Backend Files:** `backend/routes/productRoutes.js`, `backend/controllers/productController.js`, `backend/services/productService.js`.
- **Database Model:** `backend/models/Product.js` (products collection).
- **API Endpoints:** `GET /api/products`, `GET /api/clothing`, `GET /api/products/:id`.
- **Interaction & Workflow:** Main catalogue requests query MongoDB using `{ catalogType: 'main' }`, whereas fashion routes query `{ catalogType: 'clothing' }`. Apparel documents include polymorphic fields (`department`, `clothingType`, `sizes`, `fit`). `ProductCard.jsx` detects whether a product contains sizes, rendering an interactive size selector badge when applicable.

## 5.4 Search, Filtering, Sorting & Pagination
- **What It Does:** Provides dynamic multi-criteria product discovery with zero server crashes or regex injection vulnerabilities.
- **Frontend Files:** `client/src/components/SearchBar.jsx`, `client/src/components/SortControl.jsx`, `client/src/components/Pagination.jsx`, `client/src/pages/CategoryCatalogue.jsx`.
- **Backend Files:** `backend/services/productService.js` (`getAllProducts`).
- **Database Model:** `Product.js`.
- **Interaction & Workflow:** `productService.js` extracts URL query parameters (`search`, `category`, `minPrice`, `maxPrice`, `sortBy`, `page`, `limit`). User search strings are sanitized via `escapeRegex(text)` before passing to a case-insensitive regex query. Sort modes (`price-asc`, `price-desc`, `rating-desc`, `name-asc`) are mapped to MongoDB sort definitions (`{ price: 1 }`, `{ price: -1 }`, `{ rating: -1 }`). Pagination calculates skip boundaries via `(page - 1) * limit` and returns an envelope with total records and pages.

## 5.5 Product REST CRUD (Admin Boundary)
- **What It Does:** Provides a complete RESTful interface for product management, strictly restricted to authenticated administrators.
- **Frontend Files:** Verified via Postman and REST Client; live metrics displayed in `client/src/pages/AdminDashboard.jsx`.
- **Backend Files:** `backend/routes/productRoutes.js`, `backend/controllers/productController.js`, `backend/middleware/roleMiddleware.js`.
- **Database Model:** `Product.js`.
- **API Endpoints:** `POST /api/products` (201 Created), `PUT /api/products/:id` (200 OK), `PATCH /api/products/:id` (200 OK), `DELETE /api/products/:id` (200 OK).
- **Security Check:** Every mutation route is guarded by `authenticateJWT` followed by `authorizeRoles('admin')`. If an unauthenticated user or customer submits a request, Express immediately halts execution and returns a 401 Unauthorized or 403 Forbidden JSON error.

## 5.6 Product Image Uploads & Multer Storage
- **What It Does:** Allows administrators to upload product photographs, storing binary files safely on disk and attaching public URLs to database records.
- **Backend Files:** `backend/middleware/uploadMiddleware.js`, `backend/services/storageService.js`, `backend/controllers/productController.js`.
- **Destination:** Filesystem storage in `backend/uploads/`.
- **API Endpoint:** `POST /api/products/:id/image`.
- **Interaction & Workflow:** Multer intercepts the `multipart/form-data` stream. The file filter verifies that the MIME type is in `image/jpeg`, `image/png`, `image/webp`, or `image/gif`. The disk storage engine generates a collision-resistant filename (`prod-img-<timestamp>-<randomHex>.<ext>`). `storageService.getPublicUrl()` constructs the public URL (`/uploads/filename`), which is saved to the product's `image` field in MongoDB.

## 5.7 User Wishlist (Atomic Operations & Isolation)
- **What It Does:** Enables logged-in customers to save items to an isolated wishlist that persists across devices and browser sessions.
- **Frontend Files:** `client/src/pages/Wishlist.jsx`, `client/src/context/WishlistContext.jsx`, `client/src/components/ProductCard.jsx`.
- **Backend Files:** `backend/routes/wishlistRoutes.js`, `backend/controllers/wishlistController.js`, `backend/services/wishlistService.js`.
- **Database Models:** `User.js` (`wishlist` array), `Product.js`.
- **API Endpoints:** `GET /api/wishlist`, `POST /api/wishlist`, `DELETE /api/wishlist/:productId`.
- **Interaction & Workflow:** Clicking the heart icon on any product calls `toggleWishlist()`. If unauthenticated, the user is redirected to `/login`. If authenticated, the frontend performs an optimistic UI update and issues a POST or DELETE request. The backend executes atomic MongoDB updates: `$addToSet: { wishlist: productId }` prevents duplicate entries, and `$pull: { wishlist: productId }` safely removes items without race conditions.

## 5.8 Shopping Cart & useReducer State Transitions
- **What It Does:** Manages in-memory shopping cart operations with immutability, quantity updates, variant discrimination, derived financial totals, and `localStorage` persistence.
- **Frontend Files:** `client/src/context/CartContext.jsx`, `client/src/hooks/useCart.js`, `client/src/components/CartDrawer.jsx`.
- **Key Concepts:** Pure reducer architecture (`cartReducer`), zero state duplication (derives `totalItems` and `totalPrice` via `useMemo`), out-of-stock validation guards, and automated persistence to `localStorage` key `techmart_cart_react`.

## 5.9 Checkout Process & Double-Submission Defense
- **What It Does:** Collects customer shipping addresses, enforces client and server validation, and prevents duplicate order creation during network lag or repeated button clicks.
- **Frontend Files:** `client/src/pages/Checkout.jsx`.
- **Backend Files:** `backend/routes/orderRoutes.js`, `backend/services/orderService.js`.
- **Key Concepts:** Generates an **RFC4122 cryptographic UUID idempotency key** (`idem_` + `crypto.randomUUID()`). Reuses the identical key if retrying the same checkout attempt, but resets the key if the cart contents change. Submits the key in the payload. The backend enforces a **MongoDB sparse unique index** on `idempotencyKey`, ensuring that duplicate submissions return the original order snapshot with zero duplicate charges.

## 5.10 Server-Side Price Calculation & Option A Shipping
- **What It Does:** Computes financial order totals entirely on the server, completely ignoring client-supplied prices to prevent fraud, and enforces TechMart's Option A shipping policy.
- **Backend Files:** `backend/services/orderService.js` (`createOrder`).
- **Policy Rules:**
  - If order subtotal $< ₹3,000 ightarrow$ charge flat ₹150 delivery fee.
  - If order subtotal $ge ₹3,000 ightarrow$ free delivery (₹0).
- **Security Guarantee:** `orderService.js` looks up every product directly in MongoDB Atlas to retrieve the true authoritative price. It calculates `lineTotal = unitPrice * quantity` and derives the true subtotal. Client-supplied subtotals, shipping charges, and totals are discarded.

## 5.11 Customer Order History & Immutable Snapshots
- **What It Does:** Allows customers to review past purchases, track order statuses, and view immutable receipts.
- **Frontend Files:** `client/src/pages/OrderHistory.jsx`, `client/src/pages/OrderDetails.jsx`.
- **Backend Files:** `backend/routes/orderRoutes.js`, `backend/controllers/orderController.js`, `backend/services/orderService.js`.
- **Database Model:** `backend/models/Order.js`.
- **Data Isolation:** `orderService.getUserOrders` queries `Order.find({ userId: authenticatedUserId })`. It is impossible for Customer A to view Customer B's order history. Accessing an order belonging to another customer returns a 404 Not Found error.

## 5.12 Admin Console & Role-Based UI Boundaries
- **What It Does:** Restricts administrative controls to users holding the `admin` role, displaying live MongoDB Atlas inventory metrics and security notices.
- **Frontend Files:** `client/src/pages/AdminDashboard.jsx`, `client/src/components/ProtectedRoute.jsx`.
- **Backend Files:** `backend/middleware/roleMiddleware.js`.
- **Technical Reality:** `ProtectedRoute requiredRole="admin"` checks `user.role === 'admin'`. If a customer navigates to `/admin`, they are redirected to `/`. The dashboard fetches live statistics from `/api/products` and `/api/clothing`.

## 5.13 React Router & Protected Route Guards
- **What It Does:** Manages declarative client-side navigation, URL parameter extraction, and route protection.
- **Frontend Files:** `client/src/routes/AppRoutes.jsx`, `client/src/components/ProtectedRoute.jsx`.
- **Key Concepts:** Nested routing inside `MainLayout`, dynamic route parameters (`/products/:id`, `/orders/:id`), catch-all 404 handling (`path="*"`), and higher-order route authentication guards.

## 5.14 Database Connection Lifecycle & Windows DNS Resilience
- **What It Does:** Connects the Express backend to MongoDB Atlas, manages connection pooling, and recovers from Windows local DNS SRV query failures.
- **Backend Files:** `backend/config/database.js`, `backend/config/environment.js`.
- **Key Concepts:** `mongoose.connect()` with connection state checking (0 = disconnected, 1 = connected, 2 = connecting). Catches `querySrv ECONNREFUSED` errors and automatically overrides DNS servers to Google and Cloudflare (`8.8.8.8`, `1.1.1.1`), establishing connection reliably on Windows development machines.

## 5.15 Centralized Error Handling, Logging & EventEmitter Auditing
- **What It Does:** Provides structured observability and graceful recovery from runtime exceptions.
- **Backend Files:** `backend/middleware/loggingMiddleware.js`, `backend/middleware/errorMiddleware.js`, `backend/events/*`.
- **Key Concepts:** High-resolution request timing via `res.on('finish')`, centralized 4-parameter error middleware mapping error types to standard HTTP status codes, and decoupled EventEmitter audit logging.

---

# PART 6 — End-to-End Traced Workflows

## Workflow 1: Application Boot & Reverse Proxy Handshake

```mermaid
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
```

---

## Workflow 2: Customer Registration

```mermaid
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
```

---

## Workflow 3: Customer Login & HttpOnly Cookie Session

```mermaid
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
```

---

## Workflow 4: Product Catalogue Retrieval & Rendering

```mermaid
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
```

---

## Workflow 5: Dynamic Search, Filtering & Sorting

```mermaid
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
```

---

## Workflow 6: Wishlist Toggle & Server Sync

```mermaid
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
```

---

## Workflow 7: Cart Operations & LocalStorage Persistence

```mermaid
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
```

---

## Workflow 8: Secure Checkout & Idempotent Order Creation

```mermaid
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
```

---

## Workflow 9: Customer Order History & Receipt Lookup

```mermaid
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
```

---

## Workflow 10: Admin Product Management & RBAC Protection

```mermaid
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
```

---

## Workflow 11: Multer Product Image Upload Pipeline

```mermaid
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
```


---

# PART 7 — Comprehensive API Documentation

## 7.1 Master API Route Table

| HTTP Verb | Endpoint Path | Module / Purpose | Authentication Required | Role Required | Request Body / Query Parameters | Success Status & Response |
|---|---|---|---|---|---|---|
| **GET** | `/api/health` | Backend service health check | No | Public | None | `200 OK` with service status and timestamp |
| **POST** | `/api/auth/register` | Register new customer account | No | Public | `{ name, email, password }` | `201 Created` + sets `techmart_token` cookie |
| **POST** | `/api/auth/login` | Authenticate user credentials | No | Public | `{ email, password }` | `200 OK` + sets `techmart_token` cookie |
| **GET** | `/api/auth/me` | Retrieve active session profile | Yes (JWT) | Any | None (Cookie transmitted automatically) | `200 OK` with user profile `{ id, name, email, role }` |
| **POST** | `/api/auth/logout` | Terminate session & clear cookie | Yes (JWT) | Any | None | `200 OK` + clears `techmart_token` cookie |
| **GET** | `/api/products` | Browse main product catalogue | No | Public | Query: `search`, `category`, `minPrice`, `maxPrice`, `sortBy`, `page`, `limit` | `200 OK` with products array or paginated envelope |
| **GET** | `/api/clothing` | Browse polymorphic clothing catalogue | No | Public | Query: `department`, `type`, `sortBy` | `200 OK` with clothing products array |
| **GET** | `/api/categories` | Retrieve available store departments | No | Public | None | `200 OK` with category summary objects |
| **GET** | `/api/products/:id` | Lookup single product details | No | Public | Param: `:id` (customId, e.g. `prod-1`) | `200 OK` with sanitized product object |
| **POST** | `/api/products` | Create new catalogue item | Yes (JWT) | **Admin** | `{ name, price, category, image, ... }` | `201 Created` with created product object |
| **PUT** | `/api/products/:id` | Full update of existing product | Yes (JWT) | **Admin** | Complete product fields | `200 OK` with updated product object |
| **PATCH** | `/api/products/:id` | Partial update of existing product | Yes (JWT) | **Admin** | Subset of product fields (e.g. `{ price }`) | `200 OK` with updated product object |
| **DELETE** | `/api/products/:id` | Remove product from catalogue | Yes (JWT) | **Admin** | Param: `:id` | `200 OK` with deletion confirmation |
| **POST** | `/api/products/:id/image` | Upload product image via Multer | Yes (JWT) | **Admin** | `multipart/form-data` (field: `image`) | `200 OK` with uploaded image public URL |
| **GET** | `/api/wishlist` | Fetch authenticated user wishlist | Yes (JWT) | Customer | None | `200 OK` with populated product objects array |
| **POST** | `/api/wishlist` | Add product to user wishlist | Yes (JWT) | Customer | `{ productId }` | `200 OK` with updated wishlist array |
| **DELETE** | `/api/wishlist/:productId` | Remove product from user wishlist | Yes (JWT) | Customer | Param: `:productId` | `200 OK` with updated wishlist array |
| **POST** | `/api/orders` | Authoritative order creation | Yes (JWT) | Customer | `{ items, shippingAddress, idempotencyKey }` | `201 Created` with created order snapshot |
| **GET** | `/api/orders` | Retrieve paginated order history | Yes (JWT) | Customer | Query: `page`, `limit` | `200 OK` with orders array, page, totalPages |
| **GET** | `/api/orders/:id` | Retrieve single order receipt | Yes (JWT) | Customer | Param: `:id` (orderId, e.g. `ord_xxx`) | `200 OK` with immutable order snapshot |
| **GET** | `/api/demo/stream-products` | Node.js stream demo | No | Public | None | `200 OK` with streamed JSON buffer chunks |
| **GET** | `/api/demo/buffer-demo` | Node.js buffer demo | No | Public | None | `200 OK` with byte length, hex, and base64 |
| **GET** | `/api/demo/crypto-demo` | Node.js crypto demo | No | Public | None | `200 OK` with random bytes, UUID, and SHA-256 |

---

## 7.2 Standard HTTP Status Codes & Error Format

The backend enforces standardized status codes:
- **`200 OK`**: Successful retrieval, update, or deletion.
- **`201 Created`**: New resource generated (Registration, Product Creation, Order Placement).
- **`204 No Content`**: Successful CORS preflight (`OPTIONS`).
- **`400 Bad Request`**: Validation failure, malformed JSON syntax, or unsupported file type.
- **`401 Unauthorized`**: Missing, invalid, or expired JWT session cookie.
- **`403 Forbidden`**: Authenticated user lacks required role (`customer` attempting admin action).
- **`404 Not Found`**: Target product, order, or route does not exist.
- **`409 Conflict`**: Uniqueness violation (Duplicate email or duplicate idempotency collision).
- **`413 Payload Too Large`**: Request body exceeds 1MB limit or upload exceeds 5MB.
- **`500 Internal Server Error`**: Unhandled server exception (stack trace suppressed in production).

### Uniform Error Response Structure
Every error returned by Express follows this uniform JSON signature:
```json
{
  "success": false,
  "message": "Human-readable description of the error.",
  "errors": [ "Detailed validation failure messages (if applicable)" ]
}
```

---

## 7.3 Realistic API Request & Response Examples

### Example 1: Customer Login
**Request:**
```http
POST /api/auth/login HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "email": "dev.patel@example.com",
  "password": "Password123!"
}
```

**Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Set-Cookie: techmart_token=eyJhbGciOiJIUzI1NiIsInR5cCI...; Path=/; HttpOnly; SameSite=Lax

{
  "success": true,
  "message": "Authentication successful.",
  "user": {
    "id": "usr_mww6t7d6_93flh",
    "name": "Dev Patel",
    "email": "dev.patel@example.com",
    "role": "customer",
    "wishlist": []
  }
}
```

---

### Example 2: Secure Order Placement (Option A Shipping Applied)
**Request:**
```http
POST /api/orders HTTP/1.1
Host: localhost:3000
Content-Type: application/json
Cookie: techmart_token=eyJhbGciOiJIUzI1NiIsInR5cCI...

{
  "items": [
    {
      "productId": "prod-1",
      "quantity": 1
    }
  ],
  "shippingAddress": {
    "fullName": "Dev Patel",
    "phone": "9876543210",
    "addressLine1": "Flat 402, Royal Palms Residency",
    "addressLine2": "Off Western Express Highway",
    "city": "Mumbai",
    "state": "Maharashtra",
    "postalCode": "400063",
    "country": "India"
  },
  "idempotencyKey": "idem_8f7b3c21-9e4a-4b6d-a123-5c8e7f123456"
}
```

**Response (Subtotal ₹14,999 $ge$ ₹3,000 $ightarrow$ Free Shipping):**
```http
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{
  "success": true,
  "message": "Order placed successfully.",
  "order": {
    "id": "ord_mww6tev2_st7ds",
    "userId": "usr_mww6t7d6_93flh",
    "items": [
      {
        "productId": "prod-1",
        "productName": "Acoustic Pro Wireless Headphones",
        "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
        "category": "Electronics",
        "unitPrice": 14999,
        "quantity": 1,
        "size": null,
        "lineTotal": 14999
      }
    ],
    "subtotal": 14999,
    "shippingCharge": 0,
    "totalAmount": 14999,
    "shippingAddress": {
      "fullName": "Dev Patel",
      "phone": "9876543210",
      "addressLine1": "Flat 402, Royal Palms Residency",
      "addressLine2": "Off Western Express Highway",
      "city": "Mumbai",
      "state": "Maharashtra",
      "postalCode": "400063",
      "country": "India"
    },
    "orderStatus": "placed",
    "paymentStatus": "awaiting_payment",
    "paymentMethod": "pay_on_delivery",
    "createdAt": "2026-11-25T13:56:52.263Z"
  }
}
```

---

# PART 8 — Database Design & Mongoose Implementation

## 8.1 MongoDB Atlas Architecture & Mongoose Connection
TechMart connects to a multi-tenant cloud replica set hosted on **MongoDB Atlas** (Cluster `ac-usdjbhd`).
- **Production Database Name:** `techmart`
- **Automated Test Database Name:** `techmart_test` (completely isolated)
- **Mongoose ODM Version:** `9.12.3`
- **Dynamic Connection Management:** `backend/config/database.js` initializes connection options dynamically. Connection listeners log connection events safely without leaking database connection URIs or Atlas user passwords.
- **Windows Local DNS Workaround:** Local Windows DNS resolvers frequently reject SRV lookups for `mongodb+srv://` URLs (`querySrv ECONNREFUSED`). `backend/config/database.js` intercepts this specific error and automatically overrides the Node process DNS servers to Google (`8.8.8.8`) and Cloudflare (`1.1.1.1`), guaranteeing connectivity in local Windows development.

---

## 8.2 Detailed Schema Specifications

### 1. User Schema (`backend/models/User.js`)
```javascript
const userSchema = new mongoose.Schema(
  {
    customId: {
      type: String,
      required: [true, 'Custom user ID is required'],
      unique: true,
      trim: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters']
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
      index: true
    },
    role: {
      type: String,
      enum: {
        values: ['customer', 'admin'],
        message: 'Role must be either "customer" or "admin"'
      },
      default: 'customer',
      index: true
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false // Never returned in default queries
    },
    wishlist: {
      type: [String], // Array of Product customIds
      default: []
    }
  },
  {
    id: false,
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret.customId;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      }
    }
  }
);
```

---

### 2. Product Schema (`backend/models/Product.js`)
```javascript
const productSchema = new mongoose.Schema(
  {
    customId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    name: { type: String, required: true, trim: true, minlength: 2 },
    catalogType: {
      type: String,
      enum: ['main', 'clothing'],
      default: 'main',
      index: true
    },
    category: { type: String, required: true, trim: true, index: true },
    subcategory: { type: String, default: 'General', trim: true, index: true },
    price: { type: Number, required: true, min: 0, index: true },
    originalPrice: { type: Number, min: 0, default: null },
    discount: { type: String, default: null, trim: true },
    rating: { type: Number, default: 5.0, min: 0, max: 5, index: true },
    reviewsCount: { type: Number, default: 0, min: 0 },
    badge: { type: String, default: null, trim: true },
    inStock: { type: Boolean, default: true, index: true },
    image: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },

    // Polymorphic Apparel Fields
    department: { type: String, enum: ['Men', 'Women', 'Unisex', null], default: null },
    clothingType: { type: String, default: null, trim: true },
    sizes: { type: [String], default: [] },
    fit: { type: String, default: null, trim: true }
  },
  {
    id: false,
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret.customId;
        if (ret.clothingType) ret.type = ret.clothingType;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);
```

---

### 3. Order Schema (`backend/models/Order.js`)
```javascript
const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, trim: true, index: true },
    userId: { type: String, required: true, trim: true, index: true },
    items: {
      type: [orderItemSchema], // Embedded subdocument array
      required: true,
      validate: [items => Array.isArray(items) && items.length > 0, 'Must have at least one item']
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    shippingAddress: { type: shippingAddressSchema, required: true }, // Embedded subdocument
    orderStatus: {
      type: String,
      enum: ['placed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'placed',
      index: true
    },
    paymentStatus: {
      type: String,
      enum: ['awaiting_payment', 'unpaid', 'paid', 'refunded'],
      default: 'awaiting_payment',
      index: true
    },
    paymentMethod: { type: String, default: 'pay_on_delivery', trim: true },
    idempotencyKey: { type: String, default: undefined, trim: true }
  },
  {
    id: false,
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret.orderId;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);
```

---

## 8.3 Indexing Strategy & Query Optimization

TechMart avoids unindexed table scans by aligning indexes with real application query patterns:

1. **Category Browse & Price Sorting Index (`Product.js`):**
   ```javascript
   productSchema.index({ category: 1, price: 1 });
   ```
   *Query Pattern:* Optimizes category browse pages sorted by price (`GET /api/products?category=Electronics&sortBy=price-asc`), allowing MongoDB to locate records and order results within the index B-tree.
2. **Catalogue Type & Stock Status Index (`Product.js`):**
   ```javascript
   productSchema.index({ catalogType: 1, inStock: 1 });
   ```
   *Query Pattern:* Optimizes storefront queries partitioning main products from apparel while checking stock status.
3. **Full-Text Weighted Search Index (`Product.js`):**
   ```javascript
   productSchema.index(
     { name: 'text', subcategory: 'text', description: 'text' },
     { weights: { name: 10, subcategory: 5, description: 1 }, name: 'ProductTextSearchIndex' }
   );
   ```
   *Query Pattern:* Enables keyword text search across names and descriptions, prioritizing product title matches over body text.
4. **Order History Reverse-Chronological Index (`Order.js`):**
   ```javascript
   orderSchema.index({ userId: 1, createdAt: -1 });
   ```
   *Query Pattern:* Allows instantaneous retrieval of a customer's orders sorted newest first without an expensive in-memory sort operation.
5. **Sparse Unique Idempotency Index (`Order.js`):**
   ```javascript
   orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
   ```
   *Query Pattern:* Guarantees uniqueness for orders containing an `idempotencyKey` while ignoring documents that do not have one, preventing duplicate charge records.

---

## 8.4 Safe Idempotent Data Migration (`backend/scripts/migrateData.js`)
To transition from CE-1 JSON files to MongoDB Atlas without risking data loss or creating duplicates, TechMart created `backend/scripts/migrateData.js`:
- **Verification First:** Reads `users.json`, `products.json`, and `clothing.json`, verifying exact baseline counts (3 users, 33 main products, 16 clothing products, total: 52 documents).
- **Dry-Run Mode:** Running `node backend/scripts/migrateData.js --dry-run` validates document schemas without performing write operations.
- **Idempotent Upsert:** Running with `--execute` performs `User.findOneAndUpdate({ customId: raw.id }, update, { upsert: true })` and `Product.findOneAndUpdate({ customId: raw.id }, update, { upsert: true })`. Re-running the script multiple times updates existing records without creating duplicates.


---

# PART 9 — Syllabus Topic Mapping (CE-1 & CE-2 Coverage)

## 9.1 CE-1 Syllabus Coverage Matrix

| Syllabus Topic / Objective | Implementation Status | Technical Explanation | Exact Source File Reference | Practical Live Demonstration |
|---|---|---|---|---|
| **Semantic HTML5** | **Fully Implemented** | Semantic structural tags (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) used across storefront and client index. | `frontend/index.html`, `client/index.html` | Inspect elements in browser DevTools to verify semantic tree. |
| **CSS3 & Responsive Layout** | **Fully Implemented** | CSS custom properties, Flexbox navigation, responsive CSS grids, and media query breakpoints (480px, 768px, 1024px). | `client/src/index.css`, `frontend/css/style.css` | Toggle mobile device toolbar in DevTools to demonstrate grid fluidity. |
| **DOM Manipulation** | **Fully Implemented** | Imperative DOM element selection, class toggles, dynamic element creation, and innerHTML templating in vanilla storefront. | `frontend/js/app.js`, `frontend/js/category-catalogue.js` | Browse vanilla storefront at `http://localhost:3000` to see dynamic DOM rendering. |
| **JavaScript Events** | **Fully Implemented** | Event listeners (`click`, `submit`, `input`, `change`) with `e.preventDefault()` and `e.stopPropagation()`. | `client/src/components/ProductCard.jsx`, `frontend/js/app.js` | Click wishlist heart button; observe event propagation stopped from navigating. |
| **ES6+ Features** | **Fully Implemented** | Arrow functions, template literals, destructuring, spread/rest operators, ES modules (`import`/`export`), and `Set` data structures. | `client/src/context/WishlistContext.jsx`, `client/src/services/api.js` | Review Set-backed membership check in `WishlistContext.jsx`. |
| **Async JavaScript & Promises** | **Fully Implemented** | Non-blocking execution using `async/await`, `Promise.all`, and `fetch()`. | `client/src/pages/Home.jsx` (lines 83-86), `client/src/services/api.js` | Observe simultaneous loading of `/api/products` and `/api/clothing`. |
| **Node.js Core: HTTP Module** | **Fully Implemented** | Server instantiation via `http.createServer(app)`, socket lifecycle, port binding, and graceful teardown (`SIGINT`/`SIGTERM`). | `backend/server.js` (lines 16, 175-195) | Run `npm start`; observe server binding and clean shutdown on Ctrl+C. |
| **Node.js Core: File System (`fs`)** | **Fully Implemented** | Non-blocking file I/O, asynchronous reads, and atomic file writes using `.tmp` swap files and mutex queues. | `backend/utils/fileUtils.js`, `backend/scripts/migrateData.js` | Review atomic file write utility in `fileUtils.js`. |
| **Node.js Core: Path Module** | **Fully Implemented** | Cross-platform directory normalization (`path.join`, `path.resolve`) and path traversal protection (`path.basename`). | `backend/config/environment.js`, `backend/services/storageService.js` | Attempt path traversal upload (`../../etc/passwd`); observe path resolution defense. |
| **Node.js Core: Streams** | **Fully Implemented** | Direct piping of file chunks to HTTP response via `fs.createReadStream().pipe(res)` avoiding memory buffering. | `backend/routes/coreDemoRoutes.js` (lines 18-45) | Open `http://localhost:3000/api/demo/stream-products` in browser. |
| **Node.js Core: Buffers** | **Fully Implemented** | Binary memory allocation via `Buffer.alloc(16)`, `Buffer.from()`, byte measurement, and Hex/Base64 encoding. | `backend/routes/coreDemoRoutes.js` (lines 47-70) | Open `http://localhost:3000/api/demo/buffer-demo` in browser. |
| **Node.js Core: Crypto** | **Fully Implemented** | Cryptographic random bytes (`crypto.randomBytes`), UUID generation, and SHA-256 message digests. | `backend/routes/coreDemoRoutes.js` (lines 72-95), `backend/middleware/uploadMiddleware.js` | Open `http://localhost:3000/api/demo/crypto-demo` in browser. |
| **Node.js Core: Events** | **Fully Implemented** | Custom EventEmitter classes emitting decoupled business audit events (`userRegistered`, `productCreated`, etc.). | `backend/events/authEvents.js`, `backend/events/productEvents.js` | Register a user; observe real-time decoupled event log in the terminal. |
| **Express Middleware Lifecycle** | **Fully Implemented** | Sequential middleware chain, request timing, and control delegation via `next()`. | `backend/middleware/loggingMiddleware.js` | Observe console output displaying method, route, and execution duration (ms). |
| **Express Centralized Error Handling** | **Fully Implemented** | 4-argument error middleware `(err, req, res, next)` handling JSON syntax, Multer limits, and Mongoose errors. | `backend/middleware/errorMiddleware.js` | Send invalid JSON to `POST /api/auth/login`; observe structured 400 response. |
| **Password Security with bcrypt** | **Fully Implemented** | 10 salt rounds with automatic salting, preventing dictionary and rainbow table attacks. | `backend/services/authService.js` (lines 65-95) | Inspect MongoDB User document; confirm raw password is never stored. |
| **JWT Authentication** | **Fully Implemented** | Cryptographically signed tokens with claims (`id`, `email`, `role`), token verification, and logout blocklisting. | `backend/services/authService.js`, `backend/middleware/authMiddleware.js` | Log in; inspect decoded JWT payload in jwt.io. |
| **HttpOnly Cookies** | **Fully Implemented** | JWT stored in `HttpOnly; SameSite=Lax; Path=/` cookie, inaccessible to JavaScript. | `backend/services/authService.js`, `client/src/services/api.js` | Check DevTools Application tab; confirm cookie has HttpOnly flag checked. |
| **Role-Based Access Control (RBAC)**| **Fully Implemented** | Role guard factory `authorizeRoles('admin')` rejecting unauthorized customers with 403 Forbidden. | `backend/middleware/roleMiddleware.js`, `backend/routes/productRoutes.js` | Attempt product deletion with customer token; observe 403 rejection. |
| **Multer File Uploads** | **Fully Implemented** | Multipart image uploads to `backend/uploads/` with 5MB size limit and MIME validation. | `backend/middleware/uploadMiddleware.js`, `backend/controllers/productController.js` | Upload image via `POST /api/products/:id/image`; verify file in `backend/uploads/`. |
| **Input Sanitization & XSS Defense** | **Fully Implemented** | HTML tag stripping and whitespace trimming on incoming request bodies. | `backend/middleware/validationMiddleware.js` | Submit payload containing `<script>alert(1)</script>`; verify tags stripped. |

---

## 9.2 CE-2 Syllabus Coverage Matrix

| Syllabus Topic / Objective | Implementation Status | Technical Explanation | Exact Source File Reference | Practical Live Demonstration |
|---|---|---|---|---|
| **MongoDB Atlas Connection** | **Fully Implemented** | Cloud-hosted database cluster connection with connection pooling and Windows DNS resilience. | `backend/config/database.js`, `backend/config/environment.js` | Boot server; observe connection confirmation to Atlas host and database. |
| **Mongoose Schemas & Types** | **Fully Implemented** | Schemas with type definitions, required messages, enums, defaults, and custom regex validators. | `backend/models/User.js`, `Product.js`, `Order.js` | Review `Order.js` schema structure and subdocument arrays. |
| **Database Indexing** | **Fully Implemented** | Compound indexes (`category + price`, `userId + createdAt`), text indexes, and sparse unique indexes. | `backend/models/Product.js`, `backend/models/Order.js` | Inspect Atlas collection indexes via Compass or explain plans. |
| **Atomic Database Mutations** | **Fully Implemented** | Safe concurrent array updates using MongoDB atomic operators `$addToSet` and `$pull`. | `backend/services/wishlistService.js` | Add duplicate product to wishlist; confirm array length does not duplicate. |
| **Document Polymorphism** | **Fully Implemented** | Single-collection catalogue supporting both general products and apparel variants via `catalogType`. | `backend/models/Product.js`, `backend/services/productService.js` | Browse `/electronics` and `/clothing`; observe polymorphic data schemas. |
| **Mongoose Safe Serialization** | **Fully Implemented** | `toJSON` and `toObject` transform hooks stripping internal `_id`, `__v`, and `passwordHash`. | `backend/models/User.js`, `Order.js` | Inspect API responses; observe clean `id` fields without `_id` or `__v`. |
| **React 18 & Vite SPA** | **Fully Implemented** | Fast Rollup-based bundling, Hot Module Replacement (HMR), and declarative component architecture. | `client/vite.config.js`, `client/src/App.jsx` | Run `npm --prefix client run build`; observe clean bundle in under 3 seconds. |
| **React Router v6** | **Fully Implemented** | Client-side routing, route parameters (`:id`), nested layout wrapping, and catch-all 404 pages. | `client/src/routes/AppRoutes.jsx` | Navigate to non-existent route; observe styled 404 page. |
| **React Context API** | **Fully Implemented** | Global state distribution for Authentication, Shopping Cart, and Wishlist without prop drilling. | `client/src/context/*` | Add item to cart on Home; observe bag badge increment in Header. |
| **useReducer Architecture** | **Fully Implemented** | Pure state machine handling multi-action transitions (`ADD_TO_CART`, `UPDATE_QUANTITY`, etc.). | `client/src/context/CartContext.jsx` | Open Cart Drawer; increment and decrement quantities cleanly. |
| **Custom React Hooks** | **Fully Implemented** | Encapsulated domain hooks (`useAuth`, `useCart`, `useWishlist`) exposing consumer state and actions. | `client/src/hooks/*` | Inspect components consuming `useAuth()` and `useCart()`. |
| **Controlled Forms & Validation** | **Fully Implemented** | Controlled input state with live client-side validation and server error display. | `client/src/pages/Checkout.jsx`, `Login.jsx`, `Register.jsx` | Submit empty checkout form; observe instant field validation feedback. |
| **Vite Reverse Proxy** | **Fully Implemented** | Forwarding client `/api` and `/uploads` traffic to Express on port 3000, eliminating CORS issues. | `client/vite.config.js` | Inspect Network tab; confirm API calls target port 5173 without CORS errors. |
| **Server-Authoritative Pricing** | **Fully Implemented** | Server recalculates order line totals and subtotals directly from MongoDB, defeating tampering. | `backend/services/orderService.js` | Place order; confirm database price is enforced regardless of client payload. |
| **Option A Shipping Policy** | **Fully Implemented** | Flat ₹150 delivery fee under ₹3,000 subtotal; free delivery (₹0) at ₹3,000+. | `backend/services/orderService.js`, `CartDrawer.jsx`, `Checkout.jsx` | Test cart with subtotal ₹2,500 vs ₹3,500; observe shipping fee change. |
| **Idempotent Order Creation** | **Fully Implemented** | Cryptographic UUID idempotency keys preventing double-submissions and duplicate charges. | `client/src/pages/Checkout.jsx`, `backend/models/Order.js` | Double-click checkout button; verify only one order record created in Atlas. |
| **Customer Order History** | **Fully Implemented** | User-isolated historical order retrieval with immutable line item snapshots and pagination. | `backend/services/orderService.js`, `OrderHistory.jsx`, `OrderDetails.jsx` | Place order, navigate to `/orders`, and open detailed receipt. |
| **Automated Testing & Isolation** | **Fully Implemented** | 141 automated test assertions across 8 test suites running on isolated port 4001 (`techmart_test`). | `test/runAllTests.js`, `test/*` | Run `npm test`; observe 100% pass rate across all 141 assertions. |

---

# PART 10 — How to Run & Demonstrate TechMart (Evaluation Day Guide)

## 10.1 System Prerequisites
Ensure the evaluation machine has:
1. **Node.js:** Version `18.x` or higher (Project verified on Node.js `v24.13.0`).
2. **npm:** Version `9.x` or higher.
3. **Web Browser:** Google Chrome, Microsoft Edge, or Mozilla Firefox.
4. **Internet Connection:** Active internet access required to connect to MongoDB Atlas cloud database.

---

## 10.2 Installation & Setup (Terminal Commands)

Open a terminal (PowerShell or Bash) in the project root (`d:/SEM5/BT/Sable`):

### Step 1: Install Backend Dependencies
```powershell
npm install
```

### Step 2: Install React Frontend Dependencies
```powershell
npm --prefix client install
```

### Step 3: Verify Environment Configuration
Verify that `.env` exists in the project root. If not, copy it from the template:
```powershell
Copy-Item .env.example .env
```
*(Ensure `.env` contains your active MongoDB Atlas connection URI in `MONGODB_URI`)*.

---

## 10.3 Starting the Full-Stack Application

You will need **two terminal windows**:

### Terminal 1: Start Express Backend (Port 3000)
```powershell
npm start
```
*Expected Console Output:*
```text
[MongoDB] Successfully connected to host: ac-usdjbhd-shard-00-01..., database: techmart
[Server] TechMart Express Backend listening on http://0.0.0.0:3000
```

### Terminal 2: Start React Development Server (Port 5173)
```powershell
npm --prefix client run dev
```
*Expected Console Output:*
```text
  VITE v6.0.1  ready in 280 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
  ➜  press h + enter to show help
```

---

## 10.4 Live Demonstration Script for Examiners

Follow this step-by-step sequence during your presentation:

1. **Verify Backend Health & Architecture:**
   - Open browser to `http://localhost:3000/api/health`.
   - Show examiners the JSON health response demonstrating Express running on Node.js HTTP server.
2. **Open Modern React Storefront:**
   - Navigate to `http://localhost:5173/`.
   - Highlight the luxury editorial aesthetic: serif wordmark, hero lifestyle visual, 2x2 category grid, and 4 showcase rows.
3. **Demonstrate Product Search & Filtering:**
   - Type `keyboard` into the search bar or click the `Electronics` filter pill.
   - Show instantaneous catalogue filtering without full-page reloads.
4. **Demonstrate Customer Registration & JWT Cookies:**
   - Click `Register` in the header.
   - Register a new account (e.g. `test.student@example.com` / `Password123!`).
   - Open browser DevTools (`F12` $ightarrow$ **Application** tab $ightarrow$ **Cookies** $ightarrow$ `http://localhost:5173`).
   - Show the examiner that `techmart_token` has **HttpOnly** checked, explaining XSS token defense.
5. **Demonstrate Wishlist & MongoDB Persistence:**
   - Click the heart icon on any product.
   - Show that the icon turns red (`♥`).
   - Refresh the page (`F5`); show that the item remains saved in the wishlist because it was persisted to MongoDB via `/api/wishlist`.
6. **Demonstrate Shopping Cart, Size Variants & Shipping Meter:**
   - Click a clothing item (e.g. *Classic Oxford Cotton Shirt*).
   - Select size `M` and click `Add to Bag`.
   - Observe the slide-out Cart Drawer opening.
   - Point out the **Free Shipping Progress Meter** showing how much more is needed to reach ₹3,000.
7. **Demonstrate Secure Checkout & Option A Shipping:**
   - Click `Proceed to Checkout`.
   - Fill in the delivery address.
   - Point out that because the subtotal is under ₹3,000, flat ₹150 delivery is charged.
   - Click `Complete Order`.
   - Show the generated **Order Confirmation Receipt** with immutable line items and stable `orderId`.
8. **Demonstrate Order History & Receipts:**
   - Navigate to `http://localhost:5173/orders`.
   - Show the paginated order history list. Click `View Receipt` to inspect the immutable purchase snapshot.
9. **Demonstrate RBAC & Admin Console:**
   - Log out and sign in as Administrator:
     - **Email:** `admin@techmart.in`
     - **Password:** `admin1234`
   - Navigate to `http://localhost:5173/admin`.
   - Show the RBAC-protected Administration Console displaying live MongoDB Atlas inventory metrics.
10. **Demonstrate Node.js Core Modules:**
    - Open `http://localhost:3000/api/demo/stream-products` (Node.js Streams).
    - Open `http://localhost:3000/api/demo/buffer-demo` (Node.js Buffers).
    - Open `http://localhost:3000/api/demo/crypto-demo` (Node.js Crypto).

---

## 10.5 Troubleshooting Common Evaluation Issues

### Issue 1: MongoDB DNS SRV Failure (`querySrv ECONNREFUSED`)
- **Cause:** Local Windows router or ISP DNS refuses SRV queries for MongoDB Atlas clusters.
- **Resolution:** Built-in automatic fallback in `backend/config/database.js` handles this by retrying with Google (`8.8.8.8`) and Cloudflare (`1.1.1.1`). If it persists, manually set Windows IPv4 DNS to `8.8.8.8`.

### Issue 2: Port 3000 or Port 5173 Already in Use
- **Cause:** A previously terminated Node process is still holding the port in the background.
- **Resolution:**
  ```powershell
  # Find PID holding port 3000
  Get-NetTCPConnection -LocalPort 3000 | Select-Object OwningProcess
  # Terminate process by PID
  Stop-Process -Id <PID> -Force
  ```

### Issue 3: Vite Proxy Error (`ECONNREFUSED`)
- **Cause:** The React frontend was started before the Express backend was running.
- **Resolution:** Ensure Terminal 1 (`npm start`) is running and shows `Backend listening on http://0.0.0.0:3000` before making API calls from the React frontend.

---

# PART 11 — Testing, Verification & Code Quality

## 11.1 Master Automated Test Suite (`npm test`)
TechMart features a comprehensive, non-destructive automated test suite that validates all syllabus requirements:

```powershell
npm test
```

### Key Architecture Guarantees:
1. **Isolated Port (4001):** The test runner boots an independent Express server on port 4001, avoiding port conflicts with the running application.
2. **Database Isolation (`techmart_test`):** Tests execute strictly against the isolated test database `techmart_test`. Production records in `techmart` are never modified or deleted.
3. **Fixture Isolation:** In-memory test fixtures (`test/fixtures/users.test.json`, `products.test.json`) prevent disk corruption.

### Test Suite Breakdown (141 Assertions):

| Test Suite File | Assertions | Core Requirements Verified |
|---|:---:|---|
| `test/auth.test.js` | 15 | Input validation, password length, email normalization, bcrypt hashing, JWT cookie creation, `/api/auth/me` verification, session logout, token revocation. |
| `test/rbac.test.js` | 5 | Customer 403 Forbidden denial, admin 201 Created permission, product deletion authorization. |
| `test/products.test.js` | 11 | REST CRUD operations, customId lookup, filtering, price bounds, sorting, pagination metadata. |
| `test/upload.test.js` | 7 | Multer 5MB file limit, MIME type whitelist (JPEG/PNG/WebP), unique filename creation, static serving. |
| `test/wishlist.test.js` | 8 | Customer wishlist isolation, atomic duplicate prevention (`$addToSet`), safe item deletion (`$pull`). |
| `test/orders.test.js` | 25 | Authoritative price recalculation, out-of-stock rejection, Option A boundary fee rules (₹2,999.99 vs ₹3,000.00 vs ₹3,000.01), idempotency deduplication, customer order history pagination. |
| `test/staticAndCore.test.js` | 70 | Node.js Streams, Buffers, Crypto, EventEmitter audit events, and static file serving. |
| **Total Test Suite** | **141** | **100% Pass Rate Across All Suites** |

---

## 11.2 Code Quality & Production Build Verification

### ESLint Code Standards:
```powershell
npm run lint
```
*Result:* 0 errors, 0 warnings. Enforces ES2022 standards across backend and test files.

### Vite Production Build:
```powershell
npm --prefix client run build
```
*Result:* Bundles 59 modules in ~2.3 seconds into `client/dist/`, verifying clean JSX syntax and zero broken imports.


---

# PART 12 — Master Technical Viva Preparation (84 Questions & Answers)

This section contains **84 comprehensive technical questions and answers** organized into 14 topics (6 per topic), plus practical code-tracing questions and common pitfalls to avoid during your viva.

---

### Topic 1: HTML, CSS & JavaScript Fundamentals

#### Q1.1: Why are semantic HTML5 elements superior to generic `<div>` containers?
- **Answer:** Semantic elements like `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, and `<footer>` clearly describe their meaning to both the browser and developers. They provide built-in accessibility landmarks for screen readers, improve SEO indexability, and establish a natural structural hierarchy.
- **TechMart Reference:** Used throughout `frontend/index.html` and React components like `client/src/components/ProductCard.jsx` (which uses `<article className="product-card">`).
- **Follow-up / Pitfall:** Don't say semantic elements are just for styling; styling is handled by CSS, while semantics define document structure and accessibility.

#### Q1.2: What is the difference between CSS Flexbox and CSS Grid, and where is each used in TechMart?
- **Answer:** **Flexbox** is one-dimensional (content-driven, distributing space along either a row or a column), ideal for alignment in navigation bars, card footers, and toolbars. **CSS Grid** is two-dimensional (layout-driven, simultaneously organizing items into rows and columns), ideal for structured product galleries and multi-column dashboard layouts.
- **TechMart Reference:** `client/src/index.css` uses Flexbox for `.site-header` and `.hero-actions`, and CSS Grid for `.product-grid-4col` and `.category-grid-2x2`.

#### Q1.3: How does Event Delegation work in JavaScript, and why is it beneficial?
- **Answer:** Event delegation leverages **event bubbling**, where events triggered on child elements propagate up through parent ancestors in the DOM tree. Instead of attaching separate event listeners to dozens of individual elements, a single listener is attached to a common parent.
- **TechMart Reference:** `frontend/js/app.js` uses event delegation on product grid containers to handle card click navigation efficiently.

#### Q1.4: What is the difference between `let`, `const`, and `var` in modern JavaScript?
- **Answer:** `var` is function-scoped and hoisted with an initial value of `undefined`, leading to subtle bugs. `let` and `const` are block-scoped and exist in a **Temporal Dead Zone (TDZ)** from block entry until declaration. `const` prevents variable reassignment, though object properties can still be mutated unless frozen.
- **TechMart Reference:** Modern ES6 `const` and `let` are used exclusively across both `backend/` and `client/`. Zero occurrences of `var`.

#### Q1.5: How does JavaScript handle asynchronous execution if it is single-threaded?
- **Answer:** JavaScript executes on a single main thread via the **Call Stack**, but offloads asynchronous I/O (timers, network requests, file access) to browser Web APIs or Node's C++ **libuv thread pool**. When an asynchronous operation completes, its callback is placed in the **Callback Queue** (or **Microtask Queue** for Promises). The **Event Loop** continually monitors the Call Stack and pushes queued callbacks onto the stack once it becomes empty.

#### Q1.6: What is the difference between `==` and `===` in JavaScript?
- **Answer:** `==` performs **loose equality** with implicit type coercion (e.g. `'5' == 5` is true). `===` performs **strict equality** without type coercion, checking both value and type (e.g. `'5' === 5` is false). Strict equality is universally preferred in production code to prevent coercion bugs.

---

### Topic 2: Node.js Fundamentals

#### Q2.1: What is Node.js, and how does it differ from browser-based JavaScript?
- **Answer:** Node.js is an open-source, cross-platform JavaScript runtime built on Chrome's **V8 JavaScript engine**. Unlike the browser, Node.js has no DOM, `window`, or UI rendering engine. Instead, it provides native operating system bindings through C++ and the **libuv** library for filesystem access, networking, binary buffers, and process control.

#### Q2.2: What is the role of `package.json` and `package-lock.json`?
- **Answer:** `package.json` defines project metadata, npm scripts, and semver dependency ranges (e.g. `^5.3.0`). `package-lock.json` records the exact, deterministic dependency tree (exact version, resolved download URL, and cryptographic SHA-512 integrity hash), guaranteeing identical installations across all machines.

#### Q2.3: What is the difference between CommonJS and ES Modules in Node.js?
- **Answer:** **CommonJS (CJS)** uses synchronous `require()` and `module.exports`, evaluated at runtime. **ES Modules (ESM)** use `import` and `export`, parsed and statically analyzed at compile time before execution.
- **TechMart Reference:** TechMart demonstrates **both**: the backend uses CommonJS (`backend/`), while the modern React client uses native ES Modules (`client/package.json` specifies `"type": "module"`).

#### Q2.4: What is the libuv library in Node.js?
- **Answer:** libuv is a multi-platform C library that powers Node's event loop and asynchronous I/O. It provides an abstraction over OS event mechanisms (epoll on Linux, kqueue on macOS, IOCP on Windows) and manages a default thread pool of 4 worker threads for CPU-intensive tasks like crypto and filesystem I/O.

#### Q2.5: What are process environment variables in Node.js and how are they accessed?
- **Answer:** Environment variables are key-value pairs provided by the operating system to configure running processes without hardcoding secrets in source code. In Node.js, they are exposed globally on the `process.env` object and populated from `.env` files using the `dotenv` package.
- **TechMart Reference:** Centralized in `backend/config/environment.js`.

#### Q2.6: What is the purpose of npm scripts in `package.json`?
- **Answer:** npm scripts provide standardized, cross-platform aliases for common terminal workflows. They allow developers to execute complex CLI commands without memorizing long paths.
- **TechMart Reference:** `npm start` runs `node backend/server.js`, `npm test` runs `node test/runAllTests.js`, and `npm run seed:admin` runs `node backend/utils/seedAdmin.js`.

---

### Topic 3: Node.js Core Modules

#### Q3.1: How does TechMart demonstrate the Node.js native `http` module?
- **Answer:** While Express provides application routing, `backend/server.js` uses Node's native `http` module to instantiate the server: `const server = http.createServer(app)`. This demonstrates raw server lifecycle control, socket connection keep-alives, and graceful shutdown handling.

#### Q3.2: Why use Node.js Streams instead of `fs.readFile()` for large files?
- **Answer:** `fs.readFile()` loads an entire file into RAM at once, which can quickly exhaust server memory and block the event loop for large datasets. **Streams** process data sequentially in small chunks (buffers), piping data directly from source to destination via `.pipe()`.
- **TechMart Reference:** `backend/routes/coreDemoRoutes.js` exposes `GET /api/demo/stream-products`, streaming catalogue data directly to the HTTP response via `fs.createReadStream().pipe(res)`.

#### Q3.3: What is a Node.js Buffer, and why is it necessary?
- **Answer:** JavaScript was originally designed only for strings, not binary data. Node.js introduced the global `Buffer` class to represent fixed-size raw memory allocations outside the V8 heap. Buffers are essential for reading binary files, processing TCP network streams, and handling image uploads.
- **TechMart Reference:** Demonstrated at `GET /api/demo/buffer-demo` using `Buffer.alloc()` and `Buffer.from()`.

#### Q3.4: How does TechMart demonstrate the Node.js `crypto` module?
- **Answer:** TechMart uses `crypto` for cryptographically secure random bytes (`crypto.randomBytes(16)`), collision-resistant Multer image filenames, SHA-256 message digests, and RFC4122 cryptographic UUID generation.
- **TechMart Reference:** Demonstrated at `GET /api/demo/crypto-demo` and in `backend/middleware/uploadMiddleware.js`.

#### Q3.5: What is the EventEmitter class, and how does it implement the Observer pattern?
- **Answer:** `EventEmitter` is a core Node.js class that facilitates decoupled, event-driven communication. An object emits named events via `.emit(eventName, data)`, and interested functions listen via `.on(eventName, callback)`.
- **TechMart Reference:** `backend/events/authEvents.js` and `productEvents.js` emit audit events (`userRegistered`, `productCreated`) that log audit trails without coupling logging code to route controllers.

#### Q3.6: How does TechMart prevent Path Traversal attacks when handling files?
- **Answer:** When reading or deleting files, attackers might supply malicious paths like `../../etc/passwd`. `backend/services/storageService.js` uses `path.basename()` to strip path prefixes, resolves the path using `path.resolve()`, and verifies that the resolved path strictly starts with the allowed directory using `resolvedPath.startsWith(allowedDir)`.

---

### Topic 4: Express.js & Middleware

#### Q4.1: What is Express.js, and why is it called a "routing and middleware web framework"?
- **Answer:** Express is a minimal, unopinionated framework that sits on top of Node's `http` module. It organizes request handling into a sequential pipeline of **middleware functions** that inspect, transform, or reject requests before delegating to modular **routers** matching HTTP verbs and paths.

#### Q4.2: What are the three parameters of standard Express middleware, and what does `next()` do?
- **Answer:** `(req, res, next)`. `req` represents the HTTP request, `res` represents the HTTP response, and `next` is a callback that passes control to the next middleware in the pipeline. If a middleware does not call `next()` and does not end the response, the client hangs indefinitely.

#### Q4.3: How does Express distinguish error-handling middleware from regular middleware?
- **Answer:** Express identifies error-handling middleware strictly by its **4-argument function signature**: `(err, req, res, next)`. If an argument is omitted, Express treats it as regular middleware. When an error is passed to `next(err)`, Express skips all remaining regular middleware and directly executes the error handler.
- **TechMart Reference:** Implemented in `backend/middleware/errorMiddleware.js`.

#### Q4.4: What is the purpose of `express.json({ limit: '1mb' })`?
- **Answer:** It parses incoming request streams containing JSON payloads and populates `req.body` as a JavaScript object. The `limit: '1mb'` option protects against Denial of Service (DoS) attacks by rejecting excessively large payloads with `413 Payload Too Large`.

#### Q4.5: What is CORS, and how does TechMart configure it?
- **Answer:** Cross-Origin Resource Sharing (CORS) is a browser security mechanism that restricts web pages from making cross-origin HTTP requests. In `backend/server.js`, TechMart dynamically reflects the trusted `origin` header and sets `Access-Control-Allow-Credentials: true`. Wildcard `*` is strictly avoided because browsers reject credentials (cookies) when `*` is used.

#### Q4.6: How does Express modular routing work via `express.Router()`?
- **Answer:** `express.Router()` creates isolated mini-applications capable of performing middleware and routing functions. Routers are mounted at specific base paths in `server.js` (e.g. `app.use('/api/auth', authRoutes)`), creating clean, maintainable route boundaries.

---

### Topic 5: REST APIs & CRUD Operations

#### Q5.1: What are the core architectural constraints of a RESTful API?
- **Answer:**
  1. **Statelessness:** Each request must contain all information necessary to process it; no server-side session state is required to understand the request.
  2. **Client-Server Separation:** UI concerns are separated from data storage concerns.
  3. **Uniform Interface:** Standard HTTP verbs (GET, POST, PUT, PATCH, DELETE) operate on clear resource URIs (e.g. `/api/products`).
  4. **Layered System:** The client cannot tell whether it is connected directly to the end server or an intermediate proxy.

#### Q5.2: What is the difference between `PUT` and `PATCH` in REST API design?
- **Answer:** **`PUT`** represents a complete replacement of the target resource; any field omitted in the request body is typically reset to null or its default. **`PATCH`** represents a partial mutation; only the fields explicitly supplied in the payload are updated, leaving other fields intact.
- **TechMart Reference:** Both are implemented in `backend/controllers/productController.js`.

#### Q5.3: What is the difference between Route Parameters and Query Parameters?
- **Answer:** **Route parameters** (`/api/products/:id`) identify a specific resource by its unique identifier. **Query parameters** (`/api/products?category=Electronics&sortBy=price-asc`) are optional key-value pairs used for filtering, sorting, searching, or paginating a resource collection.

#### Q5.4: What is the purpose of an HTTP `201 Created` response versus `200 OK`?
- **Answer:** `200 OK` indicates general success for operations like retrieval or updates. `201 Created` specifically confirms that a new persistent resource was successfully generated as a result of the request (e.g. User Registration, Product Creation, Order Placement).

#### Q5.5: How does the TechMart API structure paginated responses?
- **Answer:** Instead of returning raw arrays that could transfer megabytes of data, paginated endpoints return a structured envelope:
  ```json
  {
    "products": [ ... ],
    "page": 1,
    "limit": 10,
    "total": 33,
    "totalPages": 4
  }
  ```

#### Q5.6: Why should API responses never expose internal database identifiers like `_id` and `__v`?
- **Answer:** Exposing database-specific internals leaks backend implementation details, increases payload size unnecessarily, and tightly couples frontend consumers to a specific database engine. TechMart uses Mongoose `toJSON` transformation hooks to map internal `customId` to `id` and completely delete `_id` and `__v`.

---

### Topic 6: Authentication, JWT, bcrypt & RBAC

#### Q6.1: What is the structure of a JSON Web Token (JWT)?
- **Answer:** A JWT consists of three Base64URL-encoded strings separated by dots:
  1. **Header:** Algorithm and token type (e.g. `{ "alg": "HS256", "typ": "JWT" }`).
  2. **Payload:** Claims containing user identity and metadata (e.g. `{ "id": "usr_xxx", "role": "customer" }`).
  3. **Signature:** Cryptographic hash generated by signing `Base64(Header) + "." + Base64(Payload)` using the secret key (`JWT_SECRET`).

#### Q6.2: Why does TechMart store JWTs in an `HttpOnly` cookie instead of browser `localStorage`?
- **Answer:** Any data stored in `localStorage` can be read by any JavaScript running on the page (`localStorage.getItem()`). If the application suffers an XSS vulnerability (e.g. a compromised third-party script), the attacker can steal the JWT. An **`HttpOnly` cookie** is physically inaccessible to JavaScript, completely neutralizing XSS token theft.

#### Q6.3: How does `bcrypt` work, and why is it superior to SHA-256 for passwords?
- **Answer:** SHA-256 is an ultra-fast hashing algorithm; specialized GPUs can test billions of SHA-256 hashes per second. **bcrypt** is an adaptive, slow hashing algorithm that incorporates an automatic cryptographic **salt** (defeating rainbow tables) and a **work factor (cost parameter)** (e.g. 10 rounds = $2^{10} = 1,024$ iterations), introducing deliberate computational cost that makes brute-force attacks infeasible.

#### Q6.4: What is the difference between Authentication and Authorization?
- **Answer:** **Authentication (401 Unauthorized)** verifies *who you are* (verifying credentials or token validity). **Authorization (403 Forbidden)** determines *what you are allowed to do* (verifying whether an authenticated user has the required role, like `admin`).

#### Q6.5: How does TechMart implement Role-Based Access Control (RBAC)?
- **Answer:** `backend/middleware/roleMiddleware.js` provides a higher-order middleware factory: `authorizeRoles(...allowedRoles)`. It inspects `req.user.role`. If the user's role is not included in the allowed list, execution is halted immediately and a `403 Forbidden` JSON response is returned.

#### Q6.6: How does session logout work with stateless JWTs in TechMart?
- **Answer:** When `POST /api/auth/logout` is invoked:
  1. The server issues a `Set-Cookie` header that expires and clears `techmart_token`.
  2. `authService.js` adds the token to an in-memory revocation blocklist (`revokedTokens` Set), ensuring that even if an attacker copied the token string, it is rejected upon subsequent requests.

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
  3. **Range:** Fields filtered with range operators (`$gt`, `$lt`) last.
- **TechMart Reference:** `productSchema.index({ category: 1, price: 1 })` matches category browsing sorted by price.

#### Q7.4: What is a Sparse Index, and how does TechMart use it for idempotency?
- **Answer:** A standard unique index creates index entries for every document, treating missing fields as `null` (and thus allowing only one document with a missing field). A **Sparse Index** only indexes documents that actually contain the indexed field.
- **TechMart Reference:** `orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true })` enforces uniqueness for orders with an idempotency key while ignoring documents that do not have one.

#### Q7.5: What are Mongoose Virtual Properties?
- **Answer:** Virtuals are document attributes that can be read and set but are **not persisted** to MongoDB storage.
- **TechMart Reference:** `User.js` defines a virtual `id` getter that returns `this.customId`. When serialized with `toJSON: { virtuals: true }`, API responses include `id` while internal `customId` is hidden.

#### Q7.6: When should data be Embedded versus Referenced in MongoDB?
- **Answer:** **Embed** when data is strictly bounded, queried together, and requires transactional snapshotting (e.g. `order.items` and `shippingAddress`). **Reference** when data is unbounded, updated independently, or queried in multiple contexts (e.g. `user.wishlist` storing product IDs).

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

#### Q8.5: Why must React list items have a unique `key` prop?
- **Answer:** Keys give elements a stable identity across renders. During reconciliation, React uses the `key` to match elements in the old tree with elements in the new tree. Using stable IDs (like `product.id`) allows React to insert, move, or delete items efficiently without re-rendering the entire list.

#### Q8.6: What is the purpose of React 18 `StrictMode`?
- **Answer:** `StrictMode` is a development-only tool that highlights potential side-effect issues. In React 18, it intentionally mounts, unmounts, and re-mounts components a second time to ensure that cleanup functions (in `useEffect`) are properly implemented and resilient to concurrent rendering.

---

### Topic 9: Context API, useReducer & Custom Hooks

#### Q9.1: What is "Prop Drilling", and how does the React Context API solve it?
- **Answer:** Prop drilling occurs when data must be passed through multiple intermediate components that do not need the data themselves, merely to reach a deeply nested child. The **Context API** provides a way to share values across the entire component tree, allowing any component to consume data directly via `useContext()`.

#### Q9.2: When should `useReducer` be chosen over `useState`?
- **Answer:** `useReducer` is preferred when:
  1. State logic is complex and involves multiple sub-values.
  2. The next state depends heavily on the previous state.
  3. Multiple actions can trigger different modifications of the same state shape.
  4. Business logic needs to be extracted into a pure, testable function outside the component.
- **TechMart Reference:** `client/src/context/CartContext.jsx` uses `cartReducer`.

#### Q9.3: What is a Pure Function, and why must React reducers be pure?
- **Answer:** A pure function is a function that:
  1. Given the same inputs, always returns the exact same output.
  2. Has **zero side effects** (does not mutate arguments, make network calls, or write to external storage).
  React reducers must be pure so that state transitions are predictable, time-travel debugging works, and concurrent rendering does not produce inconsistencies.

#### Q9.4: What is the purpose of `useMemo` and `useCallback`?
- **Answer:**
  - **`useMemo`**: Caches the result of an expensive calculation between renders: `const val = useMemo(() => compute(), [deps])`.
  - **`useCallback`**: Caches a function definition between renders to prevent unnecessary re-renders of child components that depend on reference equality: `const fn = useCallback(() => {}, [deps])`.

#### Q9.5: How does TechMart demonstrate a Custom Hook?
- **Answer:** Custom hooks are JavaScript functions whose names start with `use` and that call other hooks. They encapsulate reusable stateful logic.
- **TechMart Reference:** `useAuth.js`, `useCart.js`, and `useWishlist.js` consume their respective contexts, enforce that they are used within their provider, and expose state and action dispatchers cleanly.

#### Q9.6: How does `WishlistContext` achieve $O(1)$ membership lookup?
- **Answer:** Checking whether a product is in a wishlist array using `wishlist.some(item => item.id === id)` takes $O(N)$ linear time. `WishlistContext.jsx` uses `useMemo` to convert the wishlist into a JavaScript `Set` of IDs: `new Set(wishlist.map(i => i.id))`. Checking `wishlistIds.has(productId)` runs in $O(1)$ constant time.

---

### Topic 10: Full-Stack Integration

#### Q10.1: How does the React development server communicate with Express on port 3000 without CORS issues?
- **Answer:** `client/vite.config.js` configures a **reverse proxy**. When the React app sends requests to `/api` or `/uploads`, the browser connects to port 5173 (same origin). The Vite development server intercepts these requests and proxies them behind the scenes to `http://localhost:3000`. Because the browser only communicates with port 5173, same-origin policy is satisfied.

#### Q10.2: Why is `credentials: 'include'` critical in `client/src/services/api.js`?
- **Answer:** By default, the browser Fetch API does not send or store cookies for cross-origin or proxied requests. Setting `credentials: 'include'` instructs the browser to always transmit HttpOnly session cookies (`techmart_token`) and store incoming `Set-Cookie` headers.

#### Q10.3: How does TechMart handle asynchronous loading and error states in React?
- **Answer:** Components maintain three complementary state variables: `data`, `loading`, and `error`. When an API call begins, `setLoading(true)` renders a spinner. If the call succeeds, `setData()` renders the content. If the call fails, `setError(err.message)` renders an error alert with a retry button.

#### Q10.4: What is an Optimistic UI Update, and where does TechMart demonstrate it?
- **Answer:** An optimistic UI update immediately updates the client interface before the server responds, assuming the network request will succeed.
- **TechMart Reference:** When toggling a wishlist heart, `WishlistContext` immediately updates the heart icon to red. If the backend POST request fails, the context catches the error and rolls back the state to an outline heart.

#### Q10.5: How does the application prevent memory leaks when components unmount during an active fetch request?
- **Answer:** In `useEffect` hooks, a boolean flag (`let isMounted = true`) is established. When the async promise resolves, state setters are only executed if `isMounted` is true. The cleanup function sets `isMounted = false` upon unmount, preventing React state update warnings on unmounted components.

#### Q10.6: How are protected routes structured in React Router?
- **Answer:** `client/src/components/ProtectedRoute.jsx` acts as a wrapper element around protected page components. It checks `useAuth()`. If `isLoading`, it renders a loading indicator. If `!isAuthenticated`, it returns `<Navigate to="/login" state={{ from: location }} replace />`. If a `requiredRole` is specified and the user's role does not match, it redirects to `/`.

---

### Topic 11: Wishlist, Cart & Checkout Integrity

#### Q11.1: Why does TechMart ignore client-supplied prices during checkout?
- **Answer:** In client-server architectures, any code running in the browser can be manipulated via browser DevTools, proxy scripts (Burp Suite), or modified HTTP payloads. If the backend trusted a client-supplied `totalAmount`, an attacker could buy a ₹14,999 item for ₹1. TechMart's backend fetches the authoritative price directly from MongoDB and recalculates all line totals independently.

#### Q11.2: What is TechMart's Option A shipping policy?
- **Answer:**
  1. If order subtotal $< ₹3,000 ightarrow$ charge a flat delivery fee of ₹150.
  2. If order subtotal $ge ₹3,000 ightarrow$ delivery is completely free (₹0).
  3. The threshold is determined using the server-calculated product subtotal before shipping is added.

#### Q11.3: What is an Idempotency Key, and how does it prevent double-charging?
- **Answer:** An idempotency key is a unique token generated by the client for a specific transaction attempt. If network lag causes a user to click "Place Order" twice, or if a network timeout causes a retry, both requests carry the same key. The server detects the key in the database and returns the already-created order snapshot without charging the customer or creating a duplicate record.

#### Q11.4: How does TechMart implement idempotency keys?
- **Answer:**
  1. `client/src/pages/Checkout.jsx` generates `idem_` + `crypto.randomUUID()`.
  2. It reuses the same key across logical retries of the same form.
  3. It resets the key if cart items change.
  4. `backend/models/Order.js` enforces a **sparse unique index** on `idempotencyKey`.
  5. If duplicate error 11000 occurs, `orderService.js` catches it and returns the existing order snapshot.

#### Q11.5: How does the Cart Drawer visually reinforce the shipping policy?
- **Answer:** `CartDrawer.jsx` calculates `remainingForFreeShipping = Math.max(0, 3000 - totalPrice)`. It displays a live animated progress bar (`meter-fill`). If the subtotal is under ₹3,000, it encourages upselling: *"Add ₹X more for FREE Delivery"*. Once ₹3,000 is reached, it displays: *"Congratulations! Your order qualifies for FREE Delivery"*.

#### Q11.6: Does placing an order decrement an inventory stock counter in TechMart?
- **Answer:** **No.** In TechMart, stock availability is governed by a boolean flag (`inStock`). `orderService.js` validates that `product.inStock !== false`. It does not decrement numeric quantities because stock quantity tracking was not in the scope of this project.

---

### Topic 12: Security, Validation & Error Handling

#### Q12.1: What is Cross-Site Scripting (XSS), and how does TechMart defend against it?
- **Answer:** XSS occurs when malicious scripts are injected into trusted websites. TechMart defends against XSS in two ways:
  1. **Stored XSS:** `backend/middleware/validationMiddleware.js` sanitizes all incoming strings, stripping HTML tags and escaping special characters.
  2. **Token Theft:** JWTs are stored in **HttpOnly cookies**, preventing malicious JavaScript from reading the session token.

#### Q12.2: What is Cross-Site Request Forgery (CSRF), and how does TechMart mitigate it?
- **Answer:** CSRF occurs when an unauthorized command is transmitted from a user that the web application trusts. TechMart sets `SameSite=Lax` on authentication cookies, instructing browsers not to send the cookie on cross-site subrequests (such as malicious image embeds or form posts from external domains).

#### Q12.3: How does TechMart prevent NoSQL Injection attacks?
- **Answer:** NoSQL injection occurs when unvalidated user objects containing MongoDB operators (like `{ "$gt": "" }`) are passed directly into database queries. TechMart prevents this by strictly parsing and validating input types (ensuring strings are strings and numbers are numbers) and utilizing Mongoose schemas that cast inputs strictly to their defined types.

#### Q12.4: How does TechMart prevent Regex Injection (ReDoS)?
- **Answer:** When building dynamic regular expressions for search queries, an attacker could supply catastrophic backtracking patterns (e.g. `(a+)+$`). `backend/services/productService.js` runs all user search queries through `escapeRegex(text)`, escaping special regex characters before passing them to MongoDB.

#### Q12.5: What happens when an unhandled syntax error occurs (e.g. malformed JSON in a request)?
- **Answer:** `express.json()` throws a `SyntaxError`. Express skips all normal route handlers and passes the error to `backend/middleware/errorMiddleware.js`. The centralized error handler intercepts the `SyntaxError`, formats a clean JSON payload (`{ "success": false, "message": "Malformed JSON in request body." }`), and returns HTTP `400 Bad Request` without crashing the server.

#### Q12.6: Why should stack traces never be returned to clients in production?
- **Answer:** Stack traces reveal internal directory structures, filenames, database libraries, and line numbers. Attackers use this information to identify vulnerabilities and library versions. TechMart's centralized error handler checks `config.isProduction` and completely suppresses internal stack traces in production responses.

---

### Topic 13: Testing & Debugging

#### Q13.1: How does the TechMart test suite guarantee that production database records are never deleted?
- **Answer:** `test/helpers.js` overrides environment variables during test startup. Tests run on a dedicated port (`4001`) and connect strictly to the **`techmart_test`** database on MongoDB Atlas. Furthermore, file-based tests override file paths to `test/fixtures/users.test.json` and `products.test.json`. Production `techmart` records are physically untouched.

#### Q13.2: What is the difference between Unit Testing and Integration Testing?
- **Answer:** **Unit testing** tests individual functions or classes in complete isolation from external systems. **Integration testing** tests how multiple modules work together across network boundaries, database connections, and HTTP pipelines. TechMart's 141-assertion test suite is primarily an **end-to-end integration test suite**.

#### Q13.3: How do we test boundary conditions in TechMart's shipping policy?
- **Answer:** `test/orders.test.js` tests three precise boundary values:
  1. **₹2,999.99 (Boundary Below):** Asserts that shipping fee is exactly ₹150 and total is ₹3,149.99.
  2. **₹3,000.00 (Boundary Exact):** Asserts that shipping fee is exactly ₹0 and total is ₹3,000.00.
  3. **₹3,000.01 (Boundary Above):** Asserts that shipping fee is exactly ₹0 and total is ₹3,000.01.

#### Q13.4: How does ESLint improve code quality in TechMart?
- **Answer:** ESLint performs static code analysis to detect syntax errors, undeclared variables, unused imports, and anti-patterns before runtime. Running `npm run lint` validates the entire backend against ES2022 standards with zero warnings.

#### Q13.5: What tools are available to test TechMart's REST APIs?
- **Answer:**
  1. The automated test suite: `npm test`.
  2. The VS Code REST Client file: `techmart-api-tests.http`.
  3. The pre-configured Postman collection: `postman/TechMart_API.postman_collection.json`.

#### Q13.6: How do you debug an `ECONNREFUSED` error in the React client?
- **Answer:** `ECONNREFUSED` means the client attempted to connect to a port where no server is listening. In TechMart, this occurs if the Vite dev server (port 5173) is running, but the Express backend (port 3000) was not started. Start the backend with `npm start` in a separate terminal.

---

### Topic 14: Project Architecture & Design Decisions

#### Q14.1: Why did the team choose a 3-tier architecture (Controllers $ightarrow$ Services $ightarrow$ Models) for the backend?
- **Answer:**
  - **Controllers** handle HTTP-specific concerns (reading headers, extracting parameters, setting status codes).
  - **Services** contain pure business logic (financial calculations, shipping rules, password hashing) and can be tested or reused independently of Express.
  - **Models** encapsulate database schemas, validation rules, and indexing.
  This separation ensures that if the framework or database changes, business logic remains unaffected.

#### Q14.2: Why did we maintain the older vanilla storefront on port 3000 alongside the React app on port 5173?
- **Answer:** Preserving the vanilla storefront in `frontend/` proves that the backend refactoring was **100% backwards-compatible**. It allows examiners to directly contrast the CE-1 implementation with the CE-2 React implementation on the same machine.

#### Q14.3: Why was MongoDB chosen over a relational SQL database like PostgreSQL or MySQL?
- **Answer:**
  1. **Polymorphic Catalogue:** TechMart sells both standard electronics and apparel with size variants (`['S', 'M', 'L']`). Document databases store polymorphic structures naturally without complex polymorphic SQL join tables.
  2. **Immutable Transaction Snapshots:** Storing nested order items and delivery addresses as embedded subdocuments inside an Order matches e-commerce access patterns perfectly.
  3. **Rapid Iteration:** JSON-like BSON documents allowed seamless migration from initial JSON files.

#### Q14.4: What is the purpose of the `idempotencyKey` in e-commerce?
- **Answer:** On mobile or poor internet connections, requests can drop after the server processed them but before the client receives the response. Without idempotency, a user retrying would be charged twice. The idempotency key ensures that repeated requests with the same key return the existing transaction.

#### Q14.5: How does the application handle responsive typography and layout?
- **Answer:** TechMart uses a mobile-first responsive strategy in `client/src/index.css`:
  - Fluid grid layouts using `repeat(auto-fit, minmax(280px, 1fr))`.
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
1. **User Action:** Customer enters `dev.patel@example.com` / `Password123!` in `client/src/pages/Login.jsx` and submits the form.
2. **Client Dispatch:** `Login.jsx` calls `login({ email, password })` exposed by `useAuth()`.
3. **API Client:** `client/src/services/api.js` issues `POST /api/auth/login` with JSON payload and `credentials: 'include'`.
4. **Proxy:** Vite proxy on port 5173 intercepts `/api` and forwards the request to `http://localhost:3000/api/auth/login`.
5. **Express Routing:** `backend/server.js` dispatches to `backend/routes/authRoutes.js`, which invokes `authController.login`.
6. **Domain Service:** `backend/services/authService.js` queries `User.findOne({ email }).select('+passwordHash')`.
7. **Password Verification:** `authService.js` invokes `bcrypt.compare(candidatePassword, user.passwordHash)`.
8. **Token Generation:** Upon match, `authService.js` creates a signed JWT containing `{ id, email, name, role }` signed with `JWT_SECRET`.
9. **Cookie Setting:** `authController.js` sets cookie `techmart_token` with flags `HttpOnly`, `SameSite=Lax`, `Path=/`.
10. **Client Hydration:** `AuthContext.jsx` receives the user profile and updates `setUser(user)`. React Router redirects to the target page.

### Code Trace 2: How does the backend prevent a user from buying a ₹14,999 item for ₹1?
1. **Attacker Action:** A malicious user opens DevTools and edits the cart payload in JavaScript to `{ productId: "prod-1", price: 1 }`.
2. **Payload Submission:** `client/src/services/api.js` transmits the altered payload to `POST /api/orders`.
3. **Controller Delegation:** `orderController.js` forwards `req.body.items` to `orderService.createOrder`.
4. **Authoritative Lookup:** In `orderService.js` (lines 135-160), the service extracts `item.productId` and executes `Product.findOne({ customId: item.productId })` directly against MongoDB Atlas.
5. **Price Overwrite:** The service reads `const unitPrice = Number(product.price)` directly from the database record (₹14,999).
6. **Total Recalculation:** The service computes `lineTotal = unitPrice * item.quantity` and accumulates the true subtotal. The client-supplied `price: 1` is discarded and never used.

---

## Common Mistakes & Pitfalls to Avoid in the Viva

1. **DON'T say passwords are encrypted.**
   - *Correction:* Passwords are **one-way hashed** using bcrypt with 10 salt rounds. Encryption is reversible with a key; hashing is irreversible.
2. **DON'T say JWT tokens are stored in `localStorage`.**
   - *Correction:* JWT tokens are stored exclusively in **HttpOnly cookies** to prevent XSS theft. `localStorage` is only used for the non-sensitive cart items.
3. **DON'T say the database decrements inventory counts on purchase.**
   - *Correction:* Inventory availability in TechMart is governed by a boolean flag (`inStock`). The application validates stock availability before placing an order but does not decrement a numeric counter.
4. **DON'T say the Admin Dashboard has full visual CRUD forms.**
   - *Correction:* The React Admin Dashboard is an **RBAC monitoring and metrics console**. Product mutations and Multer image uploads are implemented as **backend REST API endpoints** protected by `authorizeRoles('admin')`.
5. **DON'T say taxes or GST are calculated.**
   - *Correction:* TechMart strictly implements the **Option A shipping policy** (₹150 under ₹3,000; free at ₹3,000+). Zero invented taxes or GST are calculated.

---

# PART 13 — Quick Revision Sheets & Pitch Scripts

## 13.1 One-Page Project Snapshot
- **Project Name:** TechMart (Sable)
- **Architecture:** 3-Tier Enterprise Full-Stack Web Application (Dual Storefront)
- **Frontend Stack:** React 18.3, Vite 6.0, React Router 6.28, Context API, useReducer
- **Backend Stack:** Node.js 24.13, Express 5.3, Multer 2.5, bcryptjs 3.0, jsonwebtoken 9.0
- **Database:** MongoDB Atlas (Cloud Cluster `ac-usdjbhd`, Mongoose 9.12)
- **Active Ports:** `3000` (Express Backend & Vanilla Storefront), `5173` (React Vite Dev Server)
- **Test Suite:** 141 Automated Assertions, Isolated Port `4001`, Database `techmart_test` (100% Pass)
- **Administrator:** `admin@techmart.in` / `admin1234`

## 13.2 File & Module Directory Cheat Sheet
- **Entry Points:** `backend/server.js` (Backend), `client/src/main.jsx` (React)
- **Configuration:** `backend/config/environment.js`, `backend/config/database.js`, `client/vite.config.js`
- **Database Models:** `backend/models/User.js`, `Product.js`, `Order.js`
- **Core Services:** `backend/services/authService.js`, `productService.js`, `orderService.js`, `wishlistService.js`
- **State Contexts:** `client/src/context/AuthContext.jsx`, `CartContext.jsx`, `WishlistContext.jsx`
- **Master CSS:** `client/src/index.css`

## 13.3 Critical API Endpoints Cheat Sheet
- `POST /api/auth/register` $ightarrow$ Register customer (201 Created)
- `POST /api/auth/login` $ightarrow$ Login & set HttpOnly cookie (200 OK)
- `GET /api/auth/me` $ightarrow$ Verify active session (200 OK)
- `GET /api/products` $ightarrow$ Search, filter, and paginate products (200 OK)
- `GET /api/clothing` $ightarrow$ Browse polymorphic fashion catalogue (200 OK)
- `POST /api/wishlist` $ightarrow$ Atomic add to user wishlist (200 OK)
- `POST /api/orders` $ightarrow$ Authoritative checkout & Option A shipping (201 Created)
- `GET /api/orders` $ightarrow$ Paginated customer order history (200 OK)
- `POST /api/products` $ightarrow$ Admin create product (201 Created, RBAC)
- `POST /api/products/:id/image` $ightarrow$ Admin Multer upload (200 OK, RBAC)

## 13.4 Database Schema Summary
- **User:** `customId`, `name`, `email` (unique), `role` ('customer'|'admin'), `passwordHash` (hidden), `wishlist` (array of IDs).
- **Product:** `customId`, `name`, `catalogType` ('main'|'clothing'), `category`, `price`, `inStock`, `image`, apparel fields (`department`, `sizes`).
- **Order:** `orderId`, `userId`, `items` (embedded snapshot subdocuments), `subtotal`, `shippingCharge`, `totalAmount`, `shippingAddress` (embedded), `idempotencyKey` (sparse unique).

## 13.5 Authentication & Session Lifecycle Summary
1. User submits credentials via controlled form in `Login.jsx`.
2. Server verifies password using 10-round `bcrypt.compare()`.
3. Server issues stateless JWT signed with `JWT_SECRET`.
4. JWT stored in `HttpOnly; SameSite=Lax` cookie named `techmart_token`.
5. On refresh, `AuthContext` calls `GET /api/auth/me`; cookie is transmitted automatically.
6. Logout clears cookie and adds token to server-side revocation Set.

## 13.6 Checkout & Shipping Rules Summary
- **Option A Policy:**
  - Subtotal $< ₹3,000 ightarrow$ ₹150 flat shipping fee.
  - Subtotal $ge ₹3,000 ightarrow$ Free delivery (₹0).
- **Integrity Rule:** All prices recalculated server-side from MongoDB. Client prices discarded.
- **Deduplication:** RFC4122 cryptographic UUID idempotency key defeats double-submissions.

## 13.7 CE-1 vs. CE-2 Core Differentiators
- **CE-1:** Flat JSON files, multi-page vanilla HTML/JS, DOM injection, 34 basic tests, port 3000.
- **CE-2:** MongoDB Atlas cloud database, Mongoose schemas, compound indexes, React 18 SPA, Vite 6, Context API, useReducer, HttpOnly JWT cookies, RBAC, Option A shipping, 141 automated tests.

## 13.8 Critical CLI & Terminal Commands
```powershell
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
```

## 13.9 Top 25 Rapid-Fire Viva Questions
1. **What port does the backend run on?** Port 3000.
2. **What port does the React Vite app run on?** Port 5173.
3. **What database is used?** MongoDB Atlas cloud cluster (database: `techmart`).
4. **How are passwords stored?** Salted and hashed using bcrypt with 10 cost rounds.
5. **Where is the JWT stored?** In an `HttpOnly`, `SameSite=Lax` cookie (`techmart_token`).
6. **Why not localStorage for JWT?** To prevent token theft via Cross-Site Scripting (XSS).
7. **What is the shipping policy?** Option A: Flat ₹150 under ₹3,000 subtotal; free (₹0) at ₹3,000+.
8. **How does checkout prevent price tampering?** The server looks up prices in MongoDB and recalculates totals authoritatively.
9. **How are duplicate orders prevented?** Cryptographic UUID idempotency keys with a MongoDB sparse unique index.
10. **How is the shopping cart managed?** `useReducer` state pipeline persisted to `localStorage`.
11. **How is the wishlist persisted?** Saved to MongoDB via atomic `$addToSet` and `$pull` operators.
12. **How does the client communicate without CORS issues?** Vite reverse proxy forwards `/api` to port 3000.
13. **How is file upload handled?** Multer 2.5 with 5MB limit, MIME whitelisting, and disk storage in `backend/uploads/`.
14. **How are Node.js Streams demonstrated?** `GET /api/demo/stream-products` pipes JSON using `fs.createReadStream().pipe(res)`.
15. **How are Node.js Buffers demonstrated?** `GET /api/demo/buffer-demo` allocates binary memory and converts Hex/Base64.
16. **How does RBAC work?** `authorizeRoles('admin')` middleware rejects unauthorized customers with 403 Forbidden.
17. **How many test assertions exist?** 141 automated assertions with 100% pass rate.
18. **What database is used during tests?** `techmart_test` on isolated port 4001.
19. **What are the admin credentials?** `admin@techmart.in` with password `admin1234`.
20. **Is inventory quantity decremented on purchase?** No; stock is verified as boolean `inStock !== false`.
21. **What is the role of `MainLayout.jsx`?** Wraps pages with Header, CartDrawer, Outlet, and Footer.
22. **Why embed order items in Order documents?** To preserve an immutable transaction snapshot even if catalogue items change later.
23. **What is the purpose of `escapeRegex`?** To prevent Regular Expression Denial of Service (ReDoS) injection in search.
24. **How does Windows handle MongoDB SRV failures?** `database.js` automatically retries with public DNS resolvers (`8.8.8.8`).
25. **What happened to the State Lab?** It was completely removed in Stage 5; `/state-demo` now returns a clean 404 page.

---

## 13.10 Five-Minute Full Project Walkthrough Script

> *"Good morning, esteemed members of the evaluation committee. Today, our team is proud to present **TechMart**, an enterprise-grade luxury minimalist e-commerce platform built on React 18, Vite 6, Express 5, and MongoDB Atlas.*
> 
> *During CE-1, TechMart existed as a multi-page vanilla HTML/CSS prototype backed by flat JSON files. For CE-2, we undertook a complete architectural transformation:
> First, we migrated our data tier from volatile JSON files to **MongoDB Atlas cloud database** managed by **Mongoose 9 ODM**. We established polymorphic inventory schemas, compound indexing, full-text weighted search, and transactional snapshotting.
> 
> Second, we built a modern **React 18 Single-Page Application** in `client/` powered by **Vite 6**. We implemented declarative routing via React Router v6, global state distribution via the **Context API**, and an immutable **useReducer** shopping cart pipeline.
> 
> Third, we hardened security across the entire stack. Authentication uses **stateless JSON Web Tokens stored in HttpOnly cookies**, completely eliminating XSS token theft. Passwords use **10-round bcrypt hashing**, administrative routes enforce **Role-Based Access Control**, and checkout enforces **server-authoritative pricing** with an **Option A shipping policy**—flat ₹150 under ₹3,000 subtotal, and completely free at or above ₹3,000.
> 
> Finally, our application maintains 100% backwards compatibility, serving our preserved vanilla storefront on port 3000, while our automated test suite executes **141 assertions across 8 suites** with a 100% pass rate on an isolated test database.
> 
> We are excited to demonstrate our live storefront, customer workflows, and architectural code."*

---

## 13.11 Two-Minute Architecture Pitch Script

> *"At an architectural level, TechMart follows a clean **3-tier decoupled system**:
> At the presentation tier, we have a **React 18 SPA** running on Vite. It communicates with the backend through a centralized `api.js` client that transparently attaches credentials. In development, Vite's reverse proxy forwards `/api` traffic to port 3000, completely eliminating cross-origin CORS complexity.
> 
> At the application tier, our backend is structured on a strict **Controllers-Services-Models pattern**. `backend/server.js` encapsulates Express within Node's native `http.createServer(app)`. Incoming requests flow through a unified middleware pipeline: high-resolution execution logging, CORS headers, body parsing with payload limits, and cookie parsing. Protected routes pass through our `authenticateJWT` and `authorizeRoles('admin')` middleware guards before reaching domain services.
> 
> At the data tier, our domain services communicate with **MongoDB Atlas** through Mongoose 9 models. We designed compound indexes for category price sorting and order history, weighted text indexes for keyword search, and sparse unique indexes for cryptographic UUID idempotency keys to defeat double-charging.
> 
> Centralized 4-argument error middleware captures runtime exceptions, ensuring predictable JSON error responses across all endpoints."*

---

## 13.12 Evaluation Day Live Demonstration Checklist

- [ ] **Step 1:** Verify internet connectivity (required for MongoDB Atlas).
- [ ] **Step 2:** Open Terminal 1: Run `npm start`. Confirm `[MongoDB] Successfully connected` and `listening on http://0.0.0.0:3000`.
- [ ] **Step 3:** Open Terminal 2: Run `npm --prefix client run dev`. Confirm Vite ready at `http://localhost:5173/`.
- [ ] **Step 4:** Open Chrome to `http://localhost:5173/`. Show Homepage layout, 2x2 categories, and showcase rows.
- [ ] **Step 5:** Search for `keyboard` or filter by `Electronics`. Show instant client filtering.
- [ ] **Step 6:** Click `Register`. Create new account. Open DevTools Application tab; show `HttpOnly` flag on `techmart_token` cookie.
- [ ] **Step 7:** Click heart icon on a product. Refresh page; show item remains saved via MongoDB `/api/wishlist`.
- [ ] **Step 8:** Add clothing item with size `M` to bag. Open Cart Drawer; highlight the Free Shipping Meter.
- [ ] **Step 9:** Proceed to Checkout. Submit order with subtotal under ₹3,000; show flat ₹150 delivery fee applied.
- [ ] **Step 10:** Show Order Confirmation Receipt. Navigate to `/orders` and inspect order receipt snapshot.
- [ ] **Step 11:** Log out and log in as Admin (`admin@techmart.in` / `admin1234`). Navigate to `/admin`. Show live inventory counts.
- [ ] **Step 12:** Open Terminal: Run `npm test`. Show all 141 backend test assertions passing at 100%.
- [ ] **Step 13:** Demonstrate Node.js core modules at `/api/demo/stream-products`, `/api/demo/buffer-demo`, `/api/demo/crypto-demo`.
