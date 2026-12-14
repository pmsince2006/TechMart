/**
 * TechMart — Order Processing Service (MongoDB / Mongoose Powered)
 * Demonstrates: Financial Recalculation, Line Item Snapshotting, Delivery Tier Enforcement,
 * Idempotency, Reservation Lifecycle Hooks, and Strict Business Rule Validation
 */

const Order = require('../models/Order');
const Product = require('../models/Product');

const FREE_SHIPPING_THRESHOLD = 3000;
const FLAT_SHIPPING_FEE = 150;

// Allowed Admin Order State Transitions
const ALLOWED_ORDER_TRANSITIONS = {
  pending_payment: ['cancelled'],
  placed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

/**
 * Validates shipping address payload (including Indian PIN code normalization when country is India)
 * @param {object} address
 */
function validateShippingAddress(address) {
  if (!address || typeof address !== 'object') {
    const err = new Error('Shipping address is required.');
    err.status = 400;
    throw err;
  }

  const requiredFields = [
    { key: 'fullName', label: 'Full name' },
    { key: 'phone', label: 'Phone number' },
    { key: 'addressLine1', label: 'Address line 1' },
    { key: 'city', label: 'City' },
    { key: 'state', label: 'State' },
    { key: 'postalCode', label: 'Postal code' }
  ];

  for (const field of requiredFields) {
    const val = address[field.key];
    if (!val || typeof val !== 'string' || !val.trim()) {
      const err = new Error(`${field.label} is required.`);
      err.status = 400;
      throw err;
    }
  }

  const phone = address.phone.trim();
  if (phone.length < 7 || phone.length > 20) {
    const err = new Error('Please enter a valid phone number (between 7 and 20 digits).');
    err.status = 400;
    throw err;
  }

  const country = (address.country || 'India').trim();
  const postalCode = address.postalCode.replace(/\s+/g, '').trim();
  if (country.toLowerCase() === 'india') {
    if (!/^[1-9][0-9]{5}$/.test(postalCode)) {
      const err = new Error('Please enter a valid 6-digit Indian PIN code (e.g. 400001).');
      err.status = 400;
      throw err;
    }
  } else if (postalCode.length < 3 || postalCode.length > 20) {
    const err = new Error('Please enter a valid postal code.');
    err.status = 400;
    throw err;
  }
}

/**
 * Consolidates items and builds authoritative product snapshots & Option A totals from MongoDB
 */
async function buildAuthoritativeOrderCalculation(items) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Order must contain at least one item. Your cart is empty.');
    err.status = 400;
    throw err;
  }

  const consolidatedMap = new Map();
  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== 'object') {
      const err = new Error('Invalid item payload structure.');
      err.status = 400;
      throw err;
    }

    const productId = rawItem.productId || rawItem.id;
    if (!productId || typeof productId !== 'string' || !productId.trim()) {
      const err = new Error('Product ID is required for each cart item.');
      err.status = 400;
      throw err;
    }

    const cleanProductId = productId.trim();
    const cleanSize = rawItem.size ? String(rawItem.size).trim() : null;
    const rawQty = rawItem.quantity !== undefined ? rawItem.quantity : 1;
    const qty = parseInt(rawQty, 10);

    if (isNaN(qty) || qty <= 0) {
      const err = new Error(`Quantity for product '${cleanProductId}' must be a positive integer.`);
      err.status = 400;
      throw err;
    }

    const compoundKey = `${cleanProductId}::${cleanSize || 'none'}`;
    if (consolidatedMap.has(compoundKey)) {
      const existing = consolidatedMap.get(compoundKey);
      existing.quantity += qty;
    } else {
      consolidatedMap.set(compoundKey, {
        productId: cleanProductId,
        quantity: qty,
        size: cleanSize
      });
    }
  }

  const validatedItems = [];
  const productDocs = [];
  let subtotal = 0;

  for (const item of consolidatedMap.values()) {
    const product = await Product.findOne({ customId: item.productId });

    if (!product) {
      const err = new Error(`Product with ID '${item.productId}' does not exist.`);
      err.status = 404;
      throw err;
    }

    if (product.inStock === false) {
      const err = new Error(`Product '${product.name}' is currently out of stock and cannot be purchased.`);
      err.status = 400;
      throw err;
    }

    if (typeof product.stockQuantity === 'number') {
      // Aggregate quantity across all sizes for the same product
      const totalRequestedForProduct = Array.from(consolidatedMap.values())
        .filter((entry) => entry.productId === item.productId)
        .reduce((sum, entry) => sum + entry.quantity, 0);

      if (totalRequestedForProduct > product.stockQuantity) {
        const err = new Error(
          `Insufficient stock for '${product.name}'. Available: ${product.stockQuantity}, Requested: ${totalRequestedForProduct}.`
        );
        err.status = 400;
        throw err;
      }
    }

    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
      if (item.size && !product.sizes.includes(item.size)) {
        const err = new Error(`Size '${item.size}' is not available for product '${product.name}'. Available sizes: ${product.sizes.join(', ')}.`);
        err.status = 400;
        throw err;
      }
    }

    const unitPrice = Number(product.price);
    if (isNaN(unitPrice) || unitPrice < 0) {
      const err = new Error(`Invalid catalog price for product '${product.name}'.`);
      err.status = 500;
      throw err;
    }

    const lineTotal = Math.round(unitPrice * item.quantity * 100) / 100;
    subtotal = Math.round((subtotal + lineTotal) * 100) / 100;

    validatedItems.push({
      productId: product.customId,
      productName: product.name,
      image: product.image || '',
      category: product.category || 'General',
      unitPrice,
      quantity: item.quantity,
      size: item.size || null,
      lineTotal
    });

    productDocs.push({ product, quantity: item.quantity, size: item.size || null });
  }

  const shippingCharge = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const totalAmount = Math.round((subtotal + shippingCharge) * 100) / 100;

  return {
    validatedItems,
    productDocs,
    subtotal,
    shippingCharge,
    totalAmount
  };
}

function normalizeShippingAddressPayload(shippingAddress) {
  const country = (shippingAddress.country || 'India').trim();
  const rawPostal = shippingAddress.postalCode.trim();
  const normalizedPostal = country.toLowerCase() === 'india'
    ? rawPostal.replace(/\s+/g, '')
    : rawPostal;

  return {
    fullName: shippingAddress.fullName.trim(),
    phone: shippingAddress.phone.trim(),
    addressLine1: shippingAddress.addressLine1.trim(),
    addressLine2: (shippingAddress.addressLine2 || '').trim(),
    city: shippingAddress.city.trim(),
    state: shippingAddress.state.trim(),
    postalCode: normalizedPostal,
    country
  };
}

/**
 * Aggregates item quantities by productId for atomic global stock updates
 */
function aggregateQuantitiesByProduct(items = []) {
  const totals = new Map();
  for (const item of items) {
    if (!item || !item.productId) continue;
    const pid = String(item.productId).trim();
    const qty = parseInt(item.quantity, 10) || 0;
    if (qty > 0) {
      totals.set(pid, (totals.get(pid) || 0) + qty);
    }
  }
  return Array.from(totals.entries()).map(([productId, quantity]) => ({ productId, quantity }));
}

/**
 * Atomically deducts global stockQuantity for items configured with numeric stock.
 * Rolls back any already-deducted items if any item fails stock validation.
 * Legacy products with stockQuantity: null still require inStock === true.
 */
async function deductGlobalStockForItems(items = []) {
  const aggregated = aggregateQuantitiesByProduct(items);
  const deducted = [];

  try {
    for (const entry of aggregated) {
      const { productId, quantity } = entry;
      const updated = await Product.findOneAndUpdate(
        {
          customId: productId,
          inStock: true,
          stockQuantity: { $type: 'number', $gte: quantity }
        },
        { $inc: { stockQuantity: -quantity } },
        { returnDocument: 'after' }
      );

      if (updated) {
        deducted.push(entry);
        if (updated.stockQuantity <= 0) {
          await Product.updateOne(
            { customId: productId, stockQuantity: { $lte: 0 } },
            { $set: { inStock: false } }
          );
        }
        continue;
      }

      const existing = await Product.findOne({ customId: productId });
      if (!existing) {
        const err = new Error(`Product with ID '${productId}' does not exist.`);
        err.status = 404;
        throw err;
      }

      if (existing.inStock === false) {
        const err = new Error(`Product '${existing.name}' is currently out of stock.`);
        err.status = 409;
        throw err;
      }

      if (typeof existing.stockQuantity === 'number') {
        const err = new Error(
          `Insufficient stock for '${existing.name}'. Available: ${existing.stockQuantity}, Requested: ${quantity}.`
        );
        err.status = 409;
        throw err;
      }
      // Unconfigured legacy product (stockQuantity: null && inStock: true): allowed without numeric deduction
    }
  } catch (err) {
    if (deducted.length > 0) {
      await restoreGlobalStockForItems(deducted);
    }
    throw err;
  }

  return deducted;
}

/**
 * Atomically restores global stockQuantity for items configured with numeric stock.
 */
async function restoreGlobalStockForItems(items = []) {
  const aggregated = aggregateQuantitiesByProduct(items);
  for (const entry of aggregated) {
    const updated = await Product.findOneAndUpdate(
      { customId: entry.productId, stockQuantity: { $type: 'number' } },
      { $inc: { stockQuantity: entry.quantity }, $set: { inStock: true } },
      { returnDocument: 'after' }
    );
    if (updated && updated.stockQuantity <= 0) {
      await Product.updateOne(
        { customId: entry.productId, stockQuantity: { $lte: 0 } },
        { $set: { inStock: false } }
      );
    }
  }
}

async function commitOrderReservation(orderDoc) {
  if (!orderDoc || orderDoc.stockDeducted) return;
  await ensureOrderReservationForRetry(orderDoc);
}

async function releaseOrderReservation(orderDoc) {
  if (!orderDoc || !orderDoc.orderId) return;
  const transitioned = await Order.findOneAndUpdate(
    { orderId: orderDoc.orderId, stockDeducted: true },
    { $set: { stockDeducted: false } },
    { returnDocument: 'after' }
  );
  if (transitioned) {
    await restoreGlobalStockForItems(orderDoc.items || transitioned.items || []);
    orderDoc.stockDeducted = false;
  }
}

async function ensureOrderReservationForRetry(orderDoc) {
  if (!orderDoc || !orderDoc.orderId || orderDoc.stockDeducted) return;
  const deducted = await deductGlobalStockForItems(orderDoc.items || []);
  if (deducted.length > 0) {
    await Order.updateOne(
      { orderId: orderDoc.orderId },
      { $set: { stockDeducted: true } }
    );
    orderDoc.stockDeducted = true;
  }
}

/**
 * Creates an authoritative COD order snapshot directly from MongoDB records
 */
async function createOrder({ userId, items, shippingAddress, idempotencyKey }) {
  if (!userId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    const cleanKey = idempotencyKey.trim();
    const existingOrder = await Order.findOne({ idempotencyKey: cleanKey, userId });
    if (existingOrder) {
      return existingOrder.toJSON();
    }
  }

  validateShippingAddress(shippingAddress);
  const normalizedAddress = normalizeShippingAddressPayload(shippingAddress);
  const { validatedItems, subtotal, shippingCharge, totalAmount } = await buildAuthoritativeOrderCalculation(items);

  const orderId = 'ord_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);

  // Atomically deduct global stock for products with configured stockQuantity
  const deductedItems = await deductGlobalStockForItems(validatedItems);

  const orderPayload = {
    orderId,
    userId,
    items: validatedItems,
    subtotal,
    shippingCharge,
    totalAmount,
    shippingAddress: normalizedAddress,
    orderStatus: 'placed',
    paymentStatus: 'awaiting_payment',
    paymentMethod: 'pay_on_delivery',
    paymentProvider: 'cod',
    stockDeducted: deductedItems.length > 0,
    reservationId: null,
    warehouseAllocation: null
  };

  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    orderPayload.idempotencyKey = idempotencyKey.trim();
  }

  try {
    const newOrder = await Order.create(orderPayload);
    return newOrder.toJSON();
  } catch (err) {
    if (deductedItems.length > 0) {
      await restoreGlobalStockForItems(deductedItems);
    }
    if (err.code === 11000 && orderPayload.idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey: orderPayload.idempotencyKey, userId });
      if (existing) {
        return existing.toJSON();
      }
      const conflictErr = new Error('This idempotency key is already in use by another transaction.');
      conflictErr.status = 409;
      throw conflictErr;
    }
    throw err;
  }
}

/**
 * Creates a pending Razorpay order snapshot (returns Mongoose document)
 */
async function createPendingOnlineOrder({ userId, items, shippingAddress, idempotencyKey }) {
  if (!userId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    const cleanKey = idempotencyKey.trim();
    const existingOrder = await Order.findOne({ idempotencyKey: cleanKey, userId });
    if (existingOrder) {
      return existingOrder;
    }
  }

  validateShippingAddress(shippingAddress);
  const normalizedAddress = normalizeShippingAddressPayload(shippingAddress);
  const { validatedItems, subtotal, shippingCharge, totalAmount } = await buildAuthoritativeOrderCalculation(items);

  const orderId = 'ord_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);

  // Atomically deduct global stock for products with configured stockQuantity while awaiting online payment
  const deductedItems = await deductGlobalStockForItems(validatedItems);

  const orderPayload = {
    orderId,
    userId,
    items: validatedItems,
    subtotal,
    shippingCharge,
    totalAmount,
    shippingAddress: normalizedAddress,
    orderStatus: 'pending_payment',
    paymentStatus: 'pending',
    paymentMethod: 'razorpay',
    paymentProvider: 'razorpay',
    stockDeducted: deductedItems.length > 0,
    reservationId: null,
    warehouseAllocation: null
  };

  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    orderPayload.idempotencyKey = idempotencyKey.trim();
  }

  try {
    const newOrder = await Order.create(orderPayload);
    return newOrder;
  } catch (err) {
    if (deductedItems.length > 0) {
      await restoreGlobalStockForItems(deductedItems);
    }
    if (err.code === 11000 && orderPayload.idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey: orderPayload.idempotencyKey, userId });
      if (existing) {
        return existing;
      }
      const conflictErr = new Error('This idempotency key is already in use by another transaction.');
      conflictErr.status = 409;
      throw conflictErr;
    }
    throw err;
  }
}

/**
 * Retrieves paginated orders for a customer (or filtered global orders for admin)
 */
async function getUserOrders({
  userId,
  role = 'customer',
  page = 1,
  limit = 10,
  all = false,
  paymentStatus,
  orderStatus,
  paymentProvider,
  search,
  startDate,
  endDate
}) {
  if (!userId) {
    const err = new Error('Authentication required.');
    err.status = 401;
    throw err;
  }

  const query = {};
  if (role === 'admin' && all === true) {
    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = String(paymentStatus).trim();
    }
    if (orderStatus && orderStatus !== 'all') {
      query.orderStatus = String(orderStatus).trim();
    }
    if (paymentProvider && paymentProvider !== 'all') {
      query.paymentProvider = String(paymentProvider).trim();
    }
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { orderId: regex },
        { 'shippingAddress.fullName': regex },
        { 'shippingAddress.postalCode': regex },
        { razorpayPaymentId: regex }
      ];
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        const s = new Date(startDate);
        if (!isNaN(s.getTime())) query.createdAt.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        if (!isNaN(e.getTime())) {
          e.setHours(23, 59, 59, 999);
          query.createdAt.$lte = e;
        }
      }
      if (Object.keys(query.createdAt).length === 0) {
        delete query.createdAt;
      }
    }
  } else {
    query.userId = userId;
  }

  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (safePage - 1) * safeLimit;

  const total = await Order.countDocuments(query);
  const totalPages = Math.ceil(total / safeLimit) || 1;

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(safeLimit);

  return {
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
    orders: orders.map((o) => o.toJSON())
  };
}

/**
 * Retrieves an order by orderId, enforcing user authorization
 */
async function getOrderById(orderId, userId, role = 'customer') {
  if (!orderId || !userId) return null;

  const query = { orderId };
  if (role !== 'admin') {
    query.userId = userId;
  }

  const order = await Order.findOne(query);
  return order ? order.toJSON() : null;
}

/**
 * Admin Order State Machine Transition
 */
async function updateOrderStatus({ orderId, newStatus }) {
  if (!orderId || !newStatus) {
    const err = new Error('Order ID and target orderStatus are required.');
    err.status = 400;
    throw err;
  }

  const cleanStatus = String(newStatus).trim();
  const order = await Order.findOne({ orderId: String(orderId).trim() });
  if (!order) {
    const err = new Error(`Order '${orderId}' not found.`);
    err.status = 404;
    throw err;
  }

  const allowed = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] || [];
  if (!allowed.includes(cleanStatus)) {
    const err = new Error(`Invalid order status transition from '${order.orderStatus}' to '${cleanStatus}'. Allowed transitions: [${allowed.join(', ') || 'none'}].`);
    err.status = 400;
    throw err;
  }

  order.orderStatus = cleanStatus;
  await order.save();

  // Atomically restore global stock at most once upon cancellation
  if (cleanStatus === 'cancelled') {
    await releaseOrderReservation(order);
  }

  return order.toJSON();
}

module.exports = {
  createOrder,
  createPendingOnlineOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus,
  validateShippingAddress,
  buildAuthoritativeOrderCalculation,
  commitOrderReservation,
  releaseOrderReservation,
  ensureOrderReservationForRetry,
  ALLOWED_ORDER_TRANSITIONS,
  FREE_SHIPPING_THRESHOLD,
  FLAT_SHIPPING_FEE
};
