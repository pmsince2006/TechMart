# TechMart — Modern Luxury E-Commerce Platform

TechMart is an Amazon-style multi-category e-commerce storefront engineered with a minimalist aesthetic inspired by high-fashion editorial catalogs (reference: SABLE).

---

## 🌟 Architecture Overview

### 1. Landing Page (`index.html`)
- **Top Promotional Announcement Bar**: Centered free-shipping notice with currency (₹ INR) and language selectors.
- **Main Navigation**: Category links, centered editorial serif brand title, search input pill, wishlist counter, shopping bag counter, and account login destination.
- **Hero Section**: Two-column layout with high-impact typography, dual call-to-actions, trust metrics, and featured studio product showcase.
- **Featured Categories**: 6 departments with hover interactions. Clicking the **Fashion** category card or top navigation link takes you directly to the Clothing Catalogue.
- **Featured Products**: Dynamic catalog rendered via reusable ES6 JavaScript functions with rating stars, price in ₹ INR, badges, wishlist toggle, quick-view modal, and add-to-cart.
- **Restrained Promotional Banner**: Seasonal audio & workspace collection feature.
- **Store Benefits**: 4 core guarantees (Secure Checkout, Easy 30-Day Returns, Reliable Delivery, 24/7 Support).
- **Newsletter Section**: Minimalist subscription form with instant feedback.
- **Footer**: Pitch-black multi-column footer with company links, payment method badges, and copyright/legal rows.

### 2. Clothing Product Catalogue (`clothing.html` / `/clothing`)
- **Breadcrumb Navigation**: `Home / Clothing` with working back navigation to `index.html`.
- **Catalogue Heading**: Headline with subline and dynamic product count.
- **Live Search**: Case-insensitive instant search with a clear-search `✕` control.
- **Multi-Criteria Filter Engine**:
  - **Department**: Men, Women, Unisex
  - **Clothing Type**: T-shirts, Shirts, Jeans, Trousers, Dresses, Hoodies, Jackets
  - **Price Range**: Under ₹500, ₹500–₹999, ₹1,000–₹1,999, ₹2,000 and above
  - **Size**: XS, S, M, L, XL, XXL
  - **Minimum Rating**: 3★ and above, 4★ and above
- **Sorting Options**: Recommended, Price: Low to High, Price: High to Low, Name: A to Z, Rating: Highest First.
- **Active Filter Chips**: Interactive chip tags displaying active filters with individual remove buttons and a "Clear All" action.
- **Synchronized State**: Reads and updates shared shopping bag and wishlist in `localStorage`.
- **Responsive Layout**: Full desktop sidebar with quick filters, collapsing gracefully on mobile/tablet into an accessible slide-over filter drawer.

### 3. Authentication & User Management (`login.html` & `register.html`)
- **Dedicated Login Page (`login.html`)**:
  - Welcoming layout with "Welcome back" heading and editorial typography.
  - Password visibility toggle with accessible ARIA attributes and dynamic eye icons.
  - Dynamic inline alert banner for feedback (replaces invasive `alert()` popups).
  - Smooth navigation links to `register.html` and `index.html`.
  - Automatic success toast when arriving from registration (`?registered=true`).
- **Dedicated Registration Page (`register.html`)**:
  - Full Name, Email, Password, and Confirm Password fields.
  - Client-side validation: empty fields, email regex, 8+ character password, password matching.
  - Passwords hashed with `bcryptjs` (salt rounds: 10) on the server before persistence.
  - Immediate feedback on duplicate emails (409 Conflict) and input validation errors (400 Bad Request).
- **Session Management**:
  - Secure `HttpOnly; SameSite=Lax` cookie tokens stored in an in-memory session registry.
  - Session verification via `GET /api/auth/me`.
  - Secure sign-out via `POST /api/auth/logout`.

---

## 🛠 Web Development Syllabus Alignment

This project is structured specifically to learn and demonstrate core full-stack web concepts:

| Syllabus Area | How It Is Implemented | Source File |
| :--- | :--- | :--- |
| **HTTP Module** | Zero-framework server using built-in `http.createServer()`. Handles routing, status codes (200, 201, 400, 401, 404, 405, 500), CORS headers, and cookie handling. | [`backend/server.js`](file:///d:/Sable/backend/server.js) |
| **Streams & Buffers** | Request bodies are gathered asynchronously using `req.on('data', chunk)` into an array of chunks, concatenated with `Buffer.concat()`, and decoded as UTF-8. Static assets are streamed via `fs.createReadStream().pipe(res)`. | [`backend/server.js`](file:///d:/Sable/backend/server.js) |
| **File System (`fs`)** | Atomic asynchronous file operations (`fs.promises`). Persists accounts in `users.json` by writing to `.tmp` first, then atomically renaming to guard against partial writes. Protected by a serialized concurrency queue. | [`backend/routes/authRoutes.js`](file:///d:/Sable/backend/routes/authRoutes.js) |
| **Events (`EventEmitter`)** | Custom event bus extending `EventEmitter`. Emits `userRegistered` and `userLoggedIn` events with audit logs that omit passwords and security tokens. | [`backend/events/authEvents.js`](file:///d:/Sable/backend/events/authEvents.js) |
| **Password Security** | Industry-standard password hashing using `bcryptjs`. Plaintext passwords are never stored in `users.json` or logged. | [`backend/routes/authRoutes.js`](file:///d:/Sable/backend/routes/authRoutes.js) |
| **Async JavaScript** | Pure ES6 `async`/`await`, Promises, `fetch()`, and `try/catch/finally` for non-blocking client-server communication. | [`frontend/js/auth.js`](file:///d:/Sable/frontend/js/auth.js) |
| **DOM & UI Feedback** | Real-time DOM manipulation: live password toggling, accessible alert messages (`role="alert"`), disabled loading buttons with CSS spinners. | [`frontend/js/auth.js`](file:///d:/Sable/frontend/js/auth.js) |

---

## 📡 REST API Reference

All requests and responses use `application/json; charset=utf-8`.

### 1. Register a New User
- **Method / URL**: `POST /api/auth/register`
- **Request Body**:
  ```json
  {
    "name": "Priya Sharma",
    "email": "priya@example.com",
    "password": "Password123!",
    "confirmPassword": "Password123!"
  }
  ```
- **Responses**:
  - `201 Created`: User created successfully. Returns `{ "success": true, "user": { "id", "name", "email", "createdAt" } }`.
  - `400 Bad Request`: Validation failure (empty field, invalid email, password < 8 chars, passwords mismatch).
  - `409 Conflict`: An account with this email address already exists (case-insensitive).
  - `405 Method Not Allowed`: Invalid HTTP method (e.g. GET).

### 2. User Sign In
- **Method / URL**: `POST /api/auth/login`
- **Request Body**:
  ```json
  {
    "email": "priya@example.com",
    "password": "Password123!"
  }
  ```
- **Responses**:
  - `200 OK`: Authentication succeeded. Sets `Set-Cookie: techmart_session=...; HttpOnly; SameSite=Lax; Max-Age=86400`. Returns `{ "success": true, "user": { "id", "name", "email" } }`.
  - `401 Unauthorized`: Generic error message (`Invalid email address or password.`) to prevent account enumeration.
  - `400 Bad Request`: Missing email or password.
  - `405 Method Not Allowed`: Invalid HTTP method.

### 3. Check Current Session
- **Method / URL**: `GET /api/auth/me`
- **Headers**: Includes session cookie automatically or via `Cookie: techmart_session=...`.
- **Responses**:
  - `200 OK`: Valid active session. Returns `{ "success": true, "authenticated": true, "user": { ... } }`.
  - `401 Unauthorized`: Missing, expired, or invalid session.

### 4. Sign Out
- **Method / URL**: `POST /api/auth/logout`
- **Responses**:
  - `200 OK`: Clears cookie via `Set-Cookie: techmart_session=; Max-Age=0` and invalidates session token.

### 5. Catalog & Health Endpoints
- `GET /api/clothing`: Returns list of clothing catalog products.
- `GET /api/products`: Returns all store products (supports `?category=Electronics`).
- `GET /api/categories`: Returns list of store departments.
- `GET /api/health`: Server health and timestamp.

---

## 🚀 How to Run and Test

### 1. Launch the Server
From the project root:
```bash
npm start
```
or
```bash
node backend/server.js
```
The server will start on `http://localhost:3000`.

### 2. Available Routes
- **Landing Page**: [http://localhost:3000/](http://localhost:3000/)
- **Clothing Catalogue**: [http://localhost:3000/clothing](http://localhost:3000/clothing)
- **Sign In**: [http://localhost:3000/login](http://localhost:3000/login)
- **Create Account**: [http://localhost:3000/register](http://localhost:3000/register)

### 3. Run Automated Integration Test Suite
To verify all 34 tests covering authentication, session cookies, status codes, hashing, catalogue layout assets, and static serving:
```bash
npm test
```
or
```bash
node scratch/test_auth_api.js
```

### 4. Inspecting in Browser Developer Tools
1. **Network Tab**:
   - Filter by `Fetch/XHR`. Submit the Login or Register form.
   - Observe the `POST` request, JSON payload in **Payload**, and formatted response in **Response**.
   - Check the status code: `201` for registration, `200` for login, `409` for duplicate emails, `401` for bad passwords.
2. **Application / Storage Tab**:
   - Under **Cookies**, select `http://localhost:3000`.
   - After signing in, notice the `techmart_session` cookie marked as `HttpOnly` and `SameSite=Lax`.
3. **Console**:
   - Server terminal logs event emitter actions (`[Event: userRegistered]` and `[Event: userLoggedIn]`).

---

## 📂 Project Structure
```
d:\Sable\
├── backend\
│   ├── server.js               # Core Node.js HTTP server & static streaming
│   ├── routes\
│   │   └── authRoutes.js       # Auth controllers (register, login, me, logout)
│   ├── events\
│   │   └── authEvents.js       # EventEmitter audit logger
│   ├── utils\
│   │   └── validation.js       # Input validation utilities
│   └── data\
│       └── users.json          # Persistent user database (bcrypt hashes)
├── frontend\
│   ├── index.html              # Semantic HTML5 Landing Page (100% Preserved)
│   ├── clothing.html           # Dedicated Clothing Product Catalogue Page
│   ├── login.html              # Dedicated Sign In Page
│   ├── register.html           # Dedicated Create Account Page
│   ├── css\
│   │   ├── style.css           # Global responsive design system & shared styles
│   │   ├── clothing.css        # Clothing catalogue layout & filter drawer styles
│   │   └── auth.css            # Authentication form & alert styling
│   ├── js\
│   │   ├── auth.js             # Client-side validation, password toggles, Fetch API
│   │   ├── header-auth.js      # Global header authentication sync & account menu controller
│   │   ├── app.js              # Landing page application controller
│   │   ├── data.js             # Landing page catalog demo dataset
│   │   ├── clothing.js         # Clothing catalogue multi-filter & cart controller
│   │   └── clothing-data.js    # Clothing demo dataset (fallback)
│   └── data\
│       ├── products.json       # General products REST dataset
│       └── clothing.json       # Clothing catalogue REST dataset (16 items)
├── scratch\
│   └── test_auth_api.js        # 34-step automated integration test script
├── .gitignore                  # Git exclusions (node_modules, tmp files)
├── package.json                # Project configuration, scripts, and bcryptjs dependency
└── README.md                   # Comprehensive academic documentation
```
