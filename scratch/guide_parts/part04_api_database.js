/**
 * Guide Part 4:
 * Section 7: Comprehensive API Documentation (Master Table, Status Codes, Request/Response Examples)
 * Section 8: Database Design & Mongoose Implementation (Schemas, Indexes, Referencing vs Embedding)
 */

function getPart04() {
  return `---

# PART 7 — Comprehensive API Documentation

## 7.1 Master API Route Table

| HTTP Verb | Endpoint Path | Module / Purpose | Authentication Required | Role Required | Request Body / Query Parameters | Success Status & Response |
|---|---|---|---|---|---|---|
| **GET** | \`/api/health\` | Backend service health check | No | Public | None | \`200 OK\` with service status and timestamp |
| **POST** | \`/api/auth/register\` | Register new customer account | No | Public | \`{ name, email, password }\` | \`201 Created\` + sets \`techmart_token\` cookie |
| **POST** | \`/api/auth/login\` | Authenticate user credentials | No | Public | \`{ email, password }\` | \`200 OK\` + sets \`techmart_token\` cookie |
| **GET** | \`/api/auth/me\` | Retrieve active session profile | Yes (JWT) | Any | None (Cookie transmitted automatically) | \`200 OK\` with user profile \`{ id, name, email, role }\` |
| **POST** | \`/api/auth/logout\` | Terminate session & clear cookie | Yes (JWT) | Any | None | \`200 OK\` + clears \`techmart_token\` cookie |
| **GET** | \`/api/products\` | Browse main product catalogue | No | Public | Query: \`search\`, \`category\`, \`minPrice\`, \`maxPrice\`, \`sortBy\`, \`page\`, \`limit\` | \`200 OK\` with products array or paginated envelope |
| **GET** | \`/api/clothing\` | Browse polymorphic clothing catalogue | No | Public | Query: \`department\`, \`type\`, \`sortBy\` | \`200 OK\` with clothing products array |
| **GET** | \`/api/categories\` | Retrieve available store departments | No | Public | None | \`200 OK\` with category summary objects |
| **GET** | \`/api/products/:id\` | Lookup single product details | No | Public | Param: \`:id\` (customId, e.g. \`prod-1\`) | \`200 OK\` with sanitized product object |
| **POST** | \`/api/products\` | Create new catalogue item | Yes (JWT) | **Admin** | \`{ name, price, category, image, ... }\` | \`201 Created\` with created product object |
| **PUT** | \`/api/products/:id\` | Full update of existing product | Yes (JWT) | **Admin** | Complete product fields | \`200 OK\` with updated product object |
| **PATCH** | \`/api/products/:id\` | Partial update of existing product | Yes (JWT) | **Admin** | Subset of product fields (e.g. \`{ price }\`) | \`200 OK\` with updated product object |
| **DELETE** | \`/api/products/:id\` | Remove product from catalogue | Yes (JWT) | **Admin** | Param: \`:id\` | \`200 OK\` with deletion confirmation |
| **POST** | \`/api/products/:id/image\` | Upload product image via Multer | Yes (JWT) | **Admin** | \`multipart/form-data\` (field: \`image\`) | \`200 OK\` with uploaded image public URL |
| **GET** | \`/api/wishlist\` | Fetch authenticated user wishlist | Yes (JWT) | Customer | None | \`200 OK\` with populated product objects array |
| **POST** | \`/api/wishlist\` | Add product to user wishlist | Yes (JWT) | Customer | \`{ productId }\` | \`200 OK\` with updated wishlist array |
| **DELETE** | \`/api/wishlist/:productId\` | Remove product from user wishlist | Yes (JWT) | Customer | Param: \`:productId\` | \`200 OK\` with updated wishlist array |
| **POST** | \`/api/orders\` | Authoritative order creation | Yes (JWT) | Customer | \`{ items, shippingAddress, idempotencyKey }\` | \`201 Created\` with created order snapshot |
| **GET** | \`/api/orders\` | Retrieve paginated order history | Yes (JWT) | Customer | Query: \`page\`, \`limit\` | \`200 OK\` with orders array, page, totalPages |
| **GET** | \`/api/orders/:id\` | Retrieve single order receipt | Yes (JWT) | Customer | Param: \`:id\` (orderId, e.g. \`ord_xxx\`) | \`200 OK\` with immutable order snapshot |
| **GET** | \`/api/demo/stream-products\` | Node.js stream demo | No | Public | None | \`200 OK\` with streamed JSON buffer chunks |
| **GET** | \`/api/demo/buffer-demo\` | Node.js buffer demo | No | Public | None | \`200 OK\` with byte length, hex, and base64 |
| **GET** | \`/api/demo/crypto-demo\` | Node.js crypto demo | No | Public | None | \`200 OK\` with random bytes, UUID, and SHA-256 |

---

## 7.2 Standard HTTP Status Codes & Error Format

The backend enforces standardized status codes:
- **\`200 OK\`**: Successful retrieval, update, or deletion.
- **\`201 Created\`**: New resource generated (Registration, Product Creation, Order Placement).
- **\`204 No Content\`**: Successful CORS preflight (\`OPTIONS\`).
- **\`400 Bad Request\`**: Validation failure, malformed JSON syntax, or unsupported file type.
- **\`401 Unauthorized\`**: Missing, invalid, or expired JWT session cookie.
- **\`403 Forbidden\`**: Authenticated user lacks required role (\`customer\` attempting admin action).
- **\`404 Not Found\`**: Target product, order, or route does not exist.
- **\`409 Conflict\`**: Uniqueness violation (Duplicate email or duplicate idempotency collision).
- **\`413 Payload Too Large\`**: Request body exceeds 1MB limit or upload exceeds 5MB.
- **\`500 Internal Server Error\`**: Unhandled server exception (stack trace suppressed in production).

### Uniform Error Response Structure
Every error returned by Express follows this uniform JSON signature:
\`\`\`json
{
  "success": false,
  "message": "Human-readable description of the error.",
  "errors": [ "Detailed validation failure messages (if applicable)" ]
}
\`\`\`

---

## 7.3 Realistic API Request & Response Examples

### Example 1: Customer Login
**Request:**
\`\`\`http
POST /api/auth/login HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "email": "dev.patel@example.com",
  "password": "Password123!"
}
\`\`\`

**Response:**
\`\`\`http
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
\`\`\`

---

### Example 2: Secure Order Placement (Option A Shipping Applied)
**Request:**
\`\`\`http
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
\`\`\`

**Response (Subtotal ₹14,999 $\ge$ ₹3,000 $\rightarrow$ Free Shipping):**
\`\`\`http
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
\`\`\`

---

# PART 8 — Database Design & Mongoose Implementation

## 8.1 MongoDB Atlas Architecture & Mongoose Connection
TechMart connects to a multi-tenant cloud replica set hosted on **MongoDB Atlas** (Cluster \`ac-usdjbhd\`).
- **Production Database Name:** \`techmart\`
- **Automated Test Database Name:** \`techmart_test\` (completely isolated)
- **Mongoose ODM Version:** \`9.12.3\`
- **Dynamic Connection Management:** \`backend/config/database.js\` initializes connection options dynamically. Connection listeners log connection events safely without leaking database connection URIs or Atlas user passwords.
- **Windows Local DNS Workaround:** Local Windows DNS resolvers frequently reject SRV lookups for \`mongodb+srv://\` URLs (\`querySrv ECONNREFUSED\`). \`backend/config/database.js\` intercepts this specific error and automatically overrides the Node process DNS servers to Google (\`8.8.8.8\`) and Cloudflare (\`1.1.1.1\`), guaranteeing connectivity in local Windows development.

---

## 8.2 Detailed Schema Specifications

### 1. User Schema (\`backend/models/User.js\`)
\`\`\`javascript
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
\`\`\`

---

### 2. Product Schema (\`backend/models/Product.js\`)
\`\`\`javascript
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
\`\`\`

---

### 3. Order Schema (\`backend/models/Order.js\`)
\`\`\`javascript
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
\`\`\`

---

## 8.3 Indexing Strategy & Query Optimization

TechMart avoids unindexed table scans by aligning indexes with real application query patterns:

1. **Category Browse & Price Sorting Index (\`Product.js\`):**
   \`\`\`javascript
   productSchema.index({ category: 1, price: 1 });
   \`\`\`
   *Query Pattern:* Optimizes category browse pages sorted by price (\`GET /api/products?category=Electronics&sortBy=price-asc\`), allowing MongoDB to locate records and order results within the index B-tree.
2. **Catalogue Type & Stock Status Index (\`Product.js\`):**
   \`\`\`javascript
   productSchema.index({ catalogType: 1, inStock: 1 });
   \`\`\`
   *Query Pattern:* Optimizes storefront queries partitioning main products from apparel while checking stock status.
3. **Full-Text Weighted Search Index (\`Product.js\`):**
   \`\`\`javascript
   productSchema.index(
     { name: 'text', subcategory: 'text', description: 'text' },
     { weights: { name: 10, subcategory: 5, description: 1 }, name: 'ProductTextSearchIndex' }
   );
   \`\`\`
   *Query Pattern:* Enables keyword text search across names and descriptions, prioritizing product title matches over body text.
4. **Order History Reverse-Chronological Index (\`Order.js\`):**
   \`\`\`javascript
   orderSchema.index({ userId: 1, createdAt: -1 });
   \`\`\`
   *Query Pattern:* Allows instantaneous retrieval of a customer's orders sorted newest first without an expensive in-memory sort operation.
5. **Sparse Unique Idempotency Index (\`Order.js\`):**
   \`\`\`javascript
   orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
   \`\`\`
   *Query Pattern:* Guarantees uniqueness for orders containing an \`idempotencyKey\` while ignoring documents that do not have one, preventing duplicate charge records.

---

## 8.4 Safe Idempotent Data Migration (\`backend/scripts/migrateData.js\`)
To transition from CE-1 JSON files to MongoDB Atlas without risking data loss or creating duplicates, TechMart created \`backend/scripts/migrateData.js\`:
- **Verification First:** Reads \`users.json\`, \`products.json\`, and \`clothing.json\`, verifying exact baseline counts (3 users, 33 main products, 16 clothing products, total: 52 documents).
- **Dry-Run Mode:** Running \`node backend/scripts/migrateData.js --dry-run\` validates document schemas without performing write operations.
- **Idempotent Upsert:** Running with \`--execute\` performs \`User.findOneAndUpdate({ customId: raw.id }, update, { upsert: true })\` and \`Product.findOneAndUpdate({ customId: raw.id }, update, { upsert: true })\`. Re-running the script multiple times updates existing records without creating duplicates.
`;
}

module.exports = { getPart04 };
