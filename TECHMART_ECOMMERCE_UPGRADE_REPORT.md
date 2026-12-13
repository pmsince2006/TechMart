# TechMart — E-Commerce Platform Upgrade Implementation Report
## Razorpay Payments + Multi-Warehouse Inventory + Google Maps Delivery Estimation

> **Project:** TechMart (Sable) Full-Stack E-Commerce Platform  
> **Date:** December 5, 2026  
> **Architecture:** Node.js + Express 5 + MongoDB Atlas / Mongoose 9 + React 18 / Vite 6  
> **Database Safety:** Automated tests strictly target `techmart_test`; production `techmart` data preserved without destructive changes.

---

## 1. Features Implemented

### A. Razorpay Payment Gateway Integration (Test Mode)
- Official `razorpay` Node.js SDK (`^2.9.8`) integrated in backend `paymentService.js`.
- Dual payment options on React Checkout: **Online Payment (Razorpay Test Mode)** and preserved **Pay on Delivery (COD)**.
- Authoritative server-side amount calculation in INR converted to integer paise (`Math.round(totalAmount * 100)`), completely ignoring client-supplied totals.
- HMAC SHA256 signature verification (`crypto.createHmac('sha256', ...)`) using constant-time `crypto.timingSafeEqual`.
- Independent server-to-server webhook verification (`/api/payments/webhook`) validating `x-razorpay-signature` against the preserved raw request `Buffer` (`req.rawBody`), backed by `WebhookEvent` deduplication.
- Full payment recovery UX: failure logging, order retention, **Retry Payment** on existing local order without duplicates, and **Refresh Payment Status** polling.

### B. Multi-Warehouse Management & Stock Reservations
- Configurable `Warehouse` Mongoose model supporting three initial fulfillment hubs: **Delhi (`wh_delhi`)**, **Hyderabad (`wh_hyderabad`)**, and **Kolkata (`wh_kolkata`)** via an idempotent seed script (`backend/scripts/seedWarehouses.js`) using explicit address/coordinate placeholders without inventing unverified street addresses.
- Extended `Product` schema with `warehouseInventory: [{ warehouseId, available, reserved }]` and automatic derivation of `inStock`, preserving backwards compatibility for unconfigured legacy products and custom IDs.
- Dedicated `InventoryReservation` Mongoose model + MongoDB transactions (with atomic `$elemMatch` conditional updates `available >= qty`) preventing overselling and negative stock.
- Complete reservation lifecycle: temporary reservation on online checkout initialization, atomic commit on verified payment (or immediate commit for COD), atomic release on payment failure or TTL expiration, and restock on admin order cancellation.
- Single-warehouse complete-cart fulfillment enforcement: refuses split shipments and informs the customer clearly if no single active hub holds all requested quantities.

### C. Google Maps Platform Delivery Estimation
- Backend integration with **Google Geocoding API** (`maps.googleapis.com/maps/api/geocode/json`) and **Google Routes API Compute Route Matrix** (`routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix`).
- MongoDB TTL cache (`GeocodeCache`, 30-day expiry) preventing redundant Geocoding API quota consumption.
- Indian 6-digit PIN code validation and normalization (`/^[1-9][0-9]{5}$/`).
- Active warehouse route comparison excluding inactive hubs and understocked warehouses, selecting the fastest eligible hub by road duration (`durationSeconds`) without ever relying on straight-line distance.
- Configurable courier transit model (`deliveryService.js`) converting Google road driving duration + warehouse processing time + sorting & last-mile buffers + working days/holidays into realistic business-day delivery windows (clearly labeled **Indicative estimate** when courier transit modeling is unconfigured or fallback occurs).
- Graceful fallback when `GOOGLE_MAPS_API_KEY` is missing, quota is exceeded, or timeouts occur—never inventing fake distances or durations.

### D. Admin Warehouse, Inventory & Order Management
- RBAC-protected (`authenticateJWT` + `authorizeRoles('admin')`) backend APIs and tabbed React Admin Dashboard panels (`AdminWarehousesTab.jsx`, `AdminOrdersTab.jsx`).
- Manage warehouses (edit address, PIN, coordinates, processing time, activate/deactivate), update per-warehouse product stock, monitor low-stock/out-of-stock alerts, inspect active/committed/released reservations, filter global orders, execute validated order status transitions (`pending_payment` / `placed` → `processing` → `shipped` → `delivered` / `cancelled`), and initiate Razorpay refunds (marking `refunded` only once Razorpay confirms `status === 'processed'`).

---

## 2. Files Created and Modified

### Created Files
| File Path | Purpose |
|---|---|
| `backend/models/Warehouse.js` | Warehouse Mongoose schema, coordinates validation, virtuals & sanitization |
| `backend/models/InventoryReservation.js` | Expirable reservation tracking (`active`, `committed`, `released`, `expired`) |
| `backend/models/WebhookEvent.js` | Processed Razorpay webhook event deduplication collection |
| `backend/models/GeocodeCache.js` | MongoDB 30-day TTL cache for geocoded delivery destinations |
| `backend/services/paymentService.js` | Razorpay Test Mode SDK integration, HMAC SHA256 verification, webhook & refund logic |
| `backend/services/warehouseService.js` | Warehouse CRUD, stock updates, single-warehouse matching, atomic reservations |
| `backend/services/googleMapsService.js` | Google Geocoding API + Routes API Compute Route Matrix + MongoDB cache |
| `backend/services/deliveryService.js` | Configurable courier delivery window algorithm & fallback handling |
| `backend/controllers/paymentController.js` | HTTP handlers for `/api/payments/*` |
| `backend/controllers/warehouseController.js` | HTTP handlers for `/api/warehouses/*` |
| `backend/controllers/deliveryController.js` | HTTP handler for `/api/delivery/estimate` |
| `backend/routes/paymentRoutes.js` | Payment API router (webhook, customer endpoints, admin refund) |
| `backend/routes/warehouseRoutes.js` | Admin RBAC-protected warehouse & inventory router |
| `backend/routes/deliveryRoutes.js` | Authenticated delivery estimation router |
| `backend/scripts/seedWarehouses.js` | Idempotent seed script for Delhi, Hyderabad & Kolkata warehouse placeholders |
| `backend/scripts/seedWarehouseInventory.js` | Safe config-driven backfill utility for initial warehouse stock |
| `client/src/components/admin/AdminWarehousesTab.jsx` | Admin UI for warehouses, stock matrix, low-stock alerts & reservations |
| `client/src/components/admin/AdminOrdersTab.jsx` | Admin UI for paginated/filtered orders, status transitions & refunds |
| `test/payments.test.js` | Dedicated Razorpay payment, signature, webhook & failure tests |
| `test/warehouses.test.js` | Dedicated multi-warehouse, concurrency & reservation expiration tests |
| `test/delivery.test.js` | Dedicated Google Maps routing, cache, fallback & error-handling tests |
| `test/integrationUpgrade.test.js` | End-to-end integration tests across payment, inventory & admin order flows |

### Modified Files
| File Path | Summary of Changes |
|---|---|
| `package.json` | Added official `razorpay` (`^2.9.8`) dependency |
| `.env.example` | Added placeholders for `RAZORPAY_*`, `GOOGLE_MAPS_API_KEY`, and delivery config |
| `eslint.config.js` | Added Node 22+ `fetch`, `AbortController`, `URL`, `URLSearchParams` globals |
| `backend/config/environment.js` | Added `razorpay`, `googleMaps`, and `delivery` configuration getters |
| `backend/models/Product.js` | Added `warehouseInventory` subdocument array, pre-save `inStock` derivation & index |
| `backend/models/Order.js` | Added payment provider/gateway fields, sparse unique indexes & `warehouseAllocation` |
| `backend/services/productService.js` | Added `warehouseInventory` support to product create/update preserving `reserved` |
| `backend/services/orderService.js` | Added `createPendingOnlineOrder`, reservation/delivery integration, PIN check, admin status transitions & filters |
| `backend/controllers/orderController.js` | Added admin order filter params & `updateOrderStatus` handler |
| `backend/routes/orderRoutes.js` | Added `PATCH /api/orders/:id/status` with `authorizeRoles('admin')` |
| `backend/middleware/validationMiddleware.js` | Added `warehouseInventory` array validation on product create/update |
| `backend/server.js` | Captured `req.rawBody` in `express.json({ verify })` and mounted payment/warehouse/delivery routers |
| `client/src/pages/Checkout.jsx` | Integrated explicit delivery estimate check, Razorpay Checkout modal, recovery UI & COD preservation |
| `client/src/pages/OrderHistory.jsx` | Displayed payment provider, payment status badge, warehouse city & delivery window |
| `client/src/pages/OrderDetails.jsx` | Added warehouse/delivery card, payment reference, Retry Payment & Refresh Payment Status actions |
| `client/src/pages/AdminDashboard.jsx` | Added tabbed Admin Console housing Overview, Warehouses/Stock & Orders/Payments |
| `test/helpers.js` | Updated `techmart_test` cleanup to clear new collections safely |
| `test/runAllTests.js` | Registered suites 8–11 (`payments`, `warehouses`, `delivery`, `integrationUpgrade`) |

---

## 3. Razorpay Payment Architecture

1. **Test Mode by Default:** Server reads `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` strictly from environment variables via `backend/config/environment.js`. No secrets are ever returned by APIs or placed in React `VITE_*` variables.
2. **Public Config Discovery:** Checkout calls `GET /api/payments/config` to inspect `{ razorpayEnabled, mode, keyId, codEnabled }`. If Razorpay credentials are absent, online payment disables cleanly while **Pay on Delivery (COD)** remains fully usable.
3. **Server-Authoritative Amount Conversion:** `paymentService.createPaymentOrder` relies on `orderService.createPendingOnlineOrder` to compute `subtotal + shippingCharge` directly from MongoDB prices and Option A shipping rules, converting INR to paise via `Math.round(totalAmount * 100)`.

---

## 4. Payment Verification & Webhook Workflow

1. **Order Initialization (`POST /api/payments/create-order`):**
   - Validates authenticated customer, calculates authoritative totals, reserves stock from the fastest eligible warehouse, creates an Order (`orderStatus: 'pending_payment'`, `paymentStatus: 'pending'`), calls `razorpay.orders.create()`, and stores `razorpayOrderId`.
   - If `orderId` is passed for retry on an existing failed/pending order, reuses the same local order ID and ensures an active stock reservation without duplicating orders.
2. **Checkout Callback Verification (`POST /api/payments/verify`):**
   - Verifies user ownership, matches `razorpayOrderId`, ensures `razorpayPaymentId` is not bound to another order, computes `HMAC_SHA256(razorpay_order_id + '|' + razorpay_payment_id, RAZORPAY_KEY_SECRET)`, and compares using `crypto.timingSafeEqual`.
   - On success: atomically commits the stock reservation, sets `paymentStatus: 'paid'`, `orderStatus: 'placed'`, records `razorpayPaymentId` & `paymentVerifiedAt`. Duplicate callbacks return `200 OK` idempotently without decrementing inventory again.
   - On signature failure: marks `paymentStatus: 'failed'`, retains the order for retry, and releases the active stock reservation.
3. **Webhook Confirmation (`POST /api/payments/webhook`):**
   - Preserves `req.rawBody` via `express.json({ verify })` in `backend/server.js`.
   - Verifies `x-razorpay-signature` with `RAZORPAY_WEBHOOK_SECRET` + `timingSafeEqual`.
   - Deduplicates events using `WebhookEvent` (`eventId` unique index). Handles `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed`, verifying currency (`INR`) and exact paise amount before confirming payment.

---

## 5. Warehouse Architecture

- Three initial regional hubs are defined in `backend/scripts/seedWarehouses.js`:
  - `wh_delhi` — TechMart Delhi Fulfillment Hub
  - `wh_hyderabad` — TechMart Hyderabad Fulfillment Hub
  - `wh_kolkata` — TechMart Kolkata Fulfillment Hub
- Addresses, PIN codes, and `latitude` / `longitude` coordinates use configurable placeholders (`WAREHOUSE_*` env vars or Admin Console updates) and are **never invented**.
- `Warehouse.toJSON()` exposes `coordinatesConfigured: Boolean` so Google Maps routing cleanly distinguishes verified hubs from placeholder hubs.
- All warehouse mutation and inventory routes under `/api/warehouses` strictly enforce `authenticateJWT` + `authorizeRoles('admin')`.

---

## 6. Inventory Reservation Logic

To prevent overselling under concurrent checkouts:
- Each product's `warehouseInventory` entry tracks `{ warehouseId, available, reserved }`.
- `warehouseService.reserveInventoryForOrder` executes inside a MongoDB session transaction (with automatic atomic fallback if non-replica-set):
  - Conditional update: `Product.findOneAndUpdate({ customId, warehouseInventory: { $elemMatch: { warehouseId, available: { $gte: qty } } } }, { $inc: { 'warehouseInventory.$.available': -qty, 'warehouseInventory.$.reserved': qty } })` (or directly `$inc: { available: -qty }` for COD `commitImmediately: true`).
  - Rejects with `409 Conflict` / `400` if any item lacks sufficient units in that single warehouse.
  - Inserts an `InventoryReservation` record with a 15-minute `expiresAt` timestamp.
- **State Machine Guard:** Transitioning `InventoryReservation.status` from `'active'` to `'committed'`, `'released'`, or `'expired'` uses atomic `findOneAndUpdate({ reservationId, status: 'active' }, ...)`, guaranteeing that duplicate payment callbacks or duplicate webhooks can **never** decrement or release inventory twice.

---

## 7. Google Maps API Integration

- Implemented in `backend/services/googleMapsService.js`:
  - **Geocoding API:** `GET https://maps.googleapis.com/maps/api/geocode/json` with Indian component filter `country:IN|postal_code:<PIN>` and `AbortController` timeout.
  - **Caching:** Verified coordinates are stored in MongoDB `GeocodeCache` (`expiresAt` 30-day TTL index) keyed by normalized address + PIN.
  - **Routes API Compute Route Matrix:** `POST https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix` with `X-Goog-Api-Key`, `X-Goog-FieldMask: originIndex,destinationIndex,status,condition,distanceMeters,duration`, and `travelMode: 'DRIVE'`.
  - Excludes inactive or understocked warehouses before matrix comparison and selects the fastest eligible `ROUTE_EXISTS` hub by road duration (`durationSeconds`).

---

## 8. Delivery Estimation Algorithm

Implemented in `backend/services/deliveryService.js`:
1. Validates required shipping address fields, normalizes Indian PIN codes (`/^[1-9][0-9]{5}$/`), and evaluates optional PIN serviceability prefix rules (`DELIVERY_UNSERVICEABLE_PIN_PREFIXES`).
2. Queries active warehouses capable of fulfilling the complete cart from a single hub.
3. Obtains destination coordinates (via `GeocodeCache` / Geocoding API) and road duration/distance (via Routes API).
4. Computes operational days without treating Google driving time as parcel arrival time:
   - `linehaulDays = (roadDurationSeconds / 3600) / maxDrivingHoursPerDay` (default 8h/day)
   - `handlingDays = (processingTimeHours + sortingBufferHours + lastMileBufferHours) / 24`
   - Advances `addBusinessDays` skipping Sundays (non-working) and configured `DELIVERY_HOLIDAYS`.
5. Returns structured window string (labeled `"Indicative estimate: X–Y business days"` unless `COURIER_TRANSIT_MODEL_CONFIGURED=true`).
6. If `GOOGLE_MAPS_API_KEY` is missing, quota is exceeded, or warehouse coordinates are pending configuration, returns a safe fallback (`fallbackUsed: true`, `distanceKm: null`, `roadDurationMinutes: null`) without inventing route numbers.

---

## 9. API Endpoint Documentation

| Method | Endpoint | Auth / Role | Purpose |
|---|---|---|---|
| `GET` | `/api/payments/config` | Public | Safe gateway availability (`razorpayEnabled`, `mode`, `keyId`, `codEnabled`) |
| `POST` | `/api/payments/create-order` | Authenticated | Create pending order + stock reservation + Razorpay order (or retry failed order) |
| `POST` | `/api/payments/verify` | Authenticated | Verify HMAC SHA256 signature, commit reservation & mark order `paid` |
| `POST` | `/api/payments/failure` | Authenticated | Record gateway failure/dismissal & release active reservation |
| `POST` | `/api/payments/webhook` | Webhook HMAC | Idempotent handler for `payment.captured`, `order.paid`, `payment.failed`, `refund.processed` |
| `GET` | `/api/payments/:orderId/status` | Owner / Admin | Refresh & inspect payment status for an order |
| `POST` | `/api/payments/:orderId/refund` | Admin | Initiate Razorpay refund; marks `refunded` only once confirmed processed |
| `POST` | `/api/delivery/estimate` | Authenticated | Check PIN serviceability, fastest stocked warehouse & delivery window |
| `GET` | `/api/warehouses` | Admin | List all regional warehouses |
| `GET` | `/api/warehouses/:warehouseId` | Admin | View warehouse details and stocked items |
| `PUT` | `/api/warehouses/:warehouseId` | Admin | Update warehouse address, PIN, coordinates, processing time |
| `PATCH` | `/api/warehouses/:warehouseId/status` | Admin | Activate or deactivate a warehouse |
| `GET` | `/api/warehouses/inventory` | Admin | View multi-warehouse product stock matrix + low/out-of-stock summaries |
| `PUT` | `/api/warehouses/inventory/:productId` | Admin | Update per-warehouse available stock (preserves active reserved units) |
| `GET` | `/api/warehouses/reservations` | Admin | Inspect active, committed, released & expired stock reservations |
| `GET` | `/api/orders?all=true` | Admin | Paginated global orders filterable by `orderStatus`, `paymentStatus`, `warehouseId` |
| `PATCH` | `/api/orders/:id/status` | Admin | Validated order status state transitions (`placed -> processing -> shipped -> delivered`) |

*(All previously existing routes—`/api/auth/*`, `/api/products/*`, `/api/clothing`, `/api/categories`, `/api/wishlist/*`, `POST /api/orders`, `GET /api/orders/:id`, `/api/demo/*`—remain intact.)*

---

## 10. MongoDB Schema Changes

1. **`Warehouse` (new collection `warehouses`):** `warehouseId` (unique), `warehouseName`, `city`, `state`, `country`, `fullAddress`, `postalCode`, `latitude`, `longitude`, `isActive`, `processingTimeHours`, timestamps.
2. **`InventoryReservation` (new collection `inventoryreservations`):** `reservationId` (unique), `orderId`, `userId`, `warehouseId`, `items`, `status`, `expiresAt`, `committedAt`, `releasedAt`, `releaseReason`.
3. **`WebhookEvent` (new collection `webhookevents`):** `eventId` (unique), `eventType`, `provider`, `razorpayOrderId`, `razorpayPaymentId`, `processedAt`.
4. **`GeocodeCache` (new collection `geocodecaches`):** `cacheKey` (unique), `formattedAddress`, `latitude`, `longitude`, `expiresAt` (TTL index).
5. **`Product` (extended):** Added `warehouseInventory: [{ warehouseId, available, reserved }]`, index on `warehouseInventory.warehouseId`, pre-save hook deriving `inStock` when warehouse stock is configured.
6. **`Order` (extended):** Added `paymentProvider`, `razorpayOrderId` (sparse unique index), `razorpayPaymentId` (sparse unique index), `paymentVerifiedAt`, `paymentFailureReason`, `refundId`, `refundedAt`, `reservationId`, `warehouseAllocation` snapshot subdocument, plus `pending_payment` / `pending` / `failed` enum values while preserving `'awaiting_payment'` for COD & historical records.

---

## 11. Security Considerations

- **No Frontend Secrets:** `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `GOOGLE_MAPS_API_KEY` exist solely on the Express backend and are never leaked in responses, logs, or React bundles.
- **Timing-Safe Verification:** Signature validation uses `crypto.timingSafeEqual` on equal-length buffers to defeat timing side-channel attacks.
- **Cross-Order Replay Prevention:** Sparse unique indexes on `razorpayOrderId` and `razorpayPaymentId` + explicit ownership queries prevent payment token reuse across unrelated orders.
- **Server-Side Recalculation:** Subtotals, Option A shipping charges (`₹150` below `₹3,000`, `₹0` at `₹3,000+`), warehouse allocation, and paise amounts are always calculated server-side.
- **Backend RBAC:** Every warehouse, inventory, admin order transition, and refund endpoint enforces `authenticateJWT` + `authorizeRoles('admin')`.

---

## 12. Environment Variable Setup Instructions

1. Copy `.env.example` to `.env` if not already configured:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Configure your MongoDB Atlas URI and JWT settings in `.env`:
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `MONGODB_DB_NAME=techmart`
   - `JWT_SECRET=<your-secret>`
3. Populate Razorpay Test Mode & Google Maps variables (leave blank if running COD + fallback mode):
   - `RAZORPAY_KEY_ID=rzp_test_...`
   - `RAZORPAY_KEY_SECRET=...`
   - `RAZORPAY_WEBHOOK_SECRET=...`
   - `GOOGLE_MAPS_API_KEY=...`
4. Optional delivery tuning:
   - `COURIER_TRANSIT_MODEL_CONFIGURED=false` (set `true` once courier SLAs are calibrated)
   - `COURIER_SORTING_BUFFER_HOURS=12`
   - `COURIER_LAST_MILE_BUFFER_HOURS=12`
   - `COURIER_MAX_DRIVING_HOURS_PER_DAY=8`
   - `DELIVERY_HOLIDAYS=` (comma-separated `YYYY-MM-DD`)

---

## 13. Google Cloud Configuration Instructions

1. **Create a Google Cloud Project:** Open Google Cloud Console → Select/Create a project (e.g. `TechMart-Delivery`).
2. **Enable Billing & Budget Alerts:** Link a billing account under *Billing* and create a budget alert (e.g. monthly threshold alerts at 50%, 80%, 100%) since Geocoding & Routes APIs are usage-billed beyond free tier credits.
3. **Enable Required APIs:** Under *APIs & Services → Library*, enable:
   - **Geocoding API**
   - **Routes API** (supports `Compute Route Matrix`)
4. **Create & Restrict API Key:** Under *APIs & Services → Credentials → Create Credentials → API Key*:
   - Application restriction: **IP addresses** (restrict to your backend server IP) — **do not** use HTTP referrer restrictions because calls are made server-to-server from Node.js.
   - API restriction: Restrict key strictly to **Geocoding API** and **Routes API**.
5. **Configure Daily Quotas:** Under *APIs & Services → Enabled APIs → Quotas*, set per-day request caps to protect against unexpected traffic spikes. Set `GOOGLE_MAPS_API_KEY` in backend `.env`.

---

## 14. Razorpay Test Mode Setup Instructions

1. Log in to the [Razorpay Dashboard](https://dashboard.razorpay.com/) and switch the top toggle to **Test Mode**.
2. Go to **Account & Settings → API Keys → Generate Test Key** to obtain `RAZORPAY_KEY_ID` (`rzp_test_...`) and `RAZORPAY_KEY_SECRET`.
3. Add both values to your backend `.env`.
4. (Optional for Webhooks) Under **Developers → Webhooks → Add New Webhook**:
   - Webhook URL: `<public-backend-tunnel-url>/api/payments/webhook`
   - Secret: set your secret and store it in `RAZORPAY_WEBHOOK_SECRET` in `.env`
   - Active Events: `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`.
5. Never use Live Mode keys (`rzp_live_...`) during academic evaluation or local testing.

---

## 15. Test Results

All checks execute strictly against the isolated `techmart_test` database on port `4001` without touching production `techmart` records:

| Verification Command | Scope | Result | Details |
|---|---|---|---|
| `npm run lint` | Backend & Test suites (`backend/`, `test/`) | **PASSED** | 0 ESLint errors or warnings |
| `npm --prefix client run build` | React 18 Vite Production Bundle | **PASSED** | 61 modules transformed in 3.62s |
| `npm test` | Master Test Suite (11 test modules) | **198 / 198 PASSED (100.0%)** | Auth (15), RBAC (5), Products CRUD (11), Multer Upload (7), Static & Core (70), Wishlist (8), COD Orders & Boundaries (25), Razorpay Payments, Multi-Warehouse & Reservations, Google Maps Delivery & Routing, Full-Stack Integration & Admin Orders |

---

## 16. Known Limitations

1. **Warehouse Address Placeholders:** Initial warehouses (`Delhi`, `Hyderabad`, `Kolkata`) ship with explicit address/coordinate placeholders; an admin must configure verified street addresses and coordinates via `backend/scripts/seedWarehouses.js` (env vars) or the Admin Console before live Google road routing activates for those hubs.
2. **Legacy Unconfigured Product Stock:** Existing products migrated prior to this upgrade do not have `warehouseInventory` populated until configured by an admin or `seedWarehouseInventory.js`; they continue working via the legacy `inStock` flag so existing catalogue & COD flows remain backwards-compatible.
3. **Single-Warehouse Cart Fulfillment:** By design for this milestone, a single active warehouse must hold sufficient stock for every item in the cart.
4. **Indicative Delivery Estimates:** Unless `COURIER_TRANSIT_MODEL_CONFIGURED=true` is enabled with calibrated courier SLAs, delivery estimates explicitly state they are indicative rather than guaranteed dates.
5. **Admin Refunds Without Live Keys:** Refund API calls require live/test Razorpay credentials configured in `.env`; without keys, `POST /api/payments/:orderId/refund` returns `503` cleanly without altering order payment status.

---

## 17. Future Improvements

1. **Multi-Warehouse Split Shipments:** Automatically split unfulfillable carts across two hubs with consolidated shipping tracking.
2. **Scheduled Background Reservation Reaper:** Run a periodic cron/worker job alongside lazy cleanup to release abandoned checkout reservations even during idle periods.
3. **Interactive Customer Map UI:** Render the allocated dispatch warehouse and route polyline visually on Checkout/OrderDetails using Google Maps JS SDK (while keeping route calculations backend-authoritative).
4. **Automated Courier Webhook Sync:** Integrate courier AWB tracking numbers and real-time shipment webhooks (Delhivery / Shiprocket) to drive automatic `shipped` → `delivered` transitions.
5. **Bulk CSV Stock Import:** Allow administrators to upload CSV inventory sheets directly in the Admin Warehouses dashboard.
