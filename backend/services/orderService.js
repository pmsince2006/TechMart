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

    if (!product || product.isArchived) {
      const err = new Error(`Product with ID '${item.productId}' does not exist.`);
      err.status = 404;
      throw err;
    }

    if (product.inStock === false) {
      const err = new Error(`Product '${product.name}' is currently out of stock and cannot be purchased.`);
      err.status = 400;
      throw err;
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
 * Lazy-loaded warehouse/reservation integration helper (populated in Stage 3)
 */
function getInventoryServiceSafe() {
  try {
    return require('./warehouseService');
  } catch {
    return null;
  }
}

/**
 * Lazy-loaded delivery estimation integration helper (populated in Stage 4)
 */
function getDeliveryServiceSafe() {
  try {
    return require('./deliveryService');
  } catch {
    return null;
  }
}

async function commitOrderReservation(orderDoc) {
  if (!orderDoc || !orderDoc.reservationId) return;
  const warehouseService = getInventoryServiceSafe();
  if (warehouseService && typeof warehouseService.commitReservation === 'function') {
    await warehouseService.commitReservation(orderDoc.reservationId);
  }
}

async function releaseOrderReservation(orderDoc, reason = 'released') {
  if (!orderDoc || !orderDoc.reservationId) return;
  const warehouseService = getInventoryServiceSafe();
  if (warehouseService && typeof warehouseService.releaseReservation === 'function') {
    await warehouseService.releaseReservation(orderDoc.reservationId, reason);
  }
}

async function ensureOrderReservationForRetry(orderDoc) {
  const warehouseService = getInventoryServiceSafe();
  if (!warehouseService || typeof warehouseService.ensureReservationForOrderRetry !== 'function') {
    return;
  }
  await warehouseService.ensureReservationForOrderRetry(orderDoc);
}

/**
 * Resolves authoritative warehouse selection & delivery estimate snapshot (when warehouses/inventory exist)
 */
async function resolveDeliveryAndReserve({ userId, orderId, items, productDocs, normalizedAddress, commitImmediately }) {
  const warehouseService = getInventoryServiceSafe();
  const deliveryService = getDeliveryServiceSafe();

  // Check if any product in the cart tracks warehouse inventory
  const usesWarehouseInventory = productDocs.some(
    (entry) => Array.isArray(entry.product.warehouseInventory) && entry.product.warehouseInventory.length > 0
  );

  if (!usesWarehouseInventory || !warehouseService) {
    return { reservationId: null, warehouseAllocation: null };
  }

  // Release any expired active reservations before checking stock eligibility
  if (typeof warehouseService.releaseExpiredReservations === 'function') {
    await warehouseService.releaseExpiredReservations();
  }

  let selectedWarehouseId = null;
  let allocationSnapshot = null;

  if (deliveryService && typeof deliveryService.estimateDelivery === 'function') {
    const estimate = await deliveryService.estimateDelivery({
      shippingAddress: normalizedAddress,
      items: items.map(i => ({ productId: i.productId, quantity: i.quantity, size: i.size || null })),
      strictAddressErrors: false
    });

    if (estimate && estimate.selectedWarehouse) {
      selectedWarehouseId = estimate.selectedWarehouse.warehouseId;
      allocationSnapshot = {
        warehouseId: estimate.selectedWarehouse.warehouseId,
        warehouseName: estimate.selectedWarehouse.warehouseName,
        city: estimate.selectedWarehouse.city,
        state: estimate.selectedWarehouse.state || '',
        distanceKm: estimate.distanceKm ?? null,
        indicativeDistanceKm: estimate.indicativeDistanceKm ?? null,
        estimationMethod: estimate.estimationMethod || null,
        roadDurationMinutes: estimate.roadDurationMinutes ?? null,
        estimatedDeliveryWindow: estimate.estimatedDeliveryWindow || '',
        estimatedMinDays: estimate.estimatedMinDays ?? null,
        estimatedMaxDays: estimate.estimatedMaxDays ?? null,
        isIndicativeEstimate: Boolean(estimate.isIndicativeEstimate),
        fallbackUsed: Boolean(estimate.fallbackUsed),
        calculatedAt: new Date()
      };
    }
  } else {
    // Stage 3 pre-delivery fallback: select first active eligible warehouse
    const eligible = await warehouseService.findEligibleWarehousesForItems(
      items.map(i => ({ productId: i.productId, quantity: i.quantity }))
    );
    if (eligible.length > 0) {
      const wh = eligible[0];
      selectedWarehouseId = wh.warehouseId;
      allocationSnapshot = {
        warehouseId: wh.warehouseId,
        warehouseName: wh.warehouseName,
        city: wh.city,
        state: wh.state || '',
        distanceKm: null,
        roadDurationMinutes: null,
        estimatedDeliveryWindow: '',
        estimatedMinDays: null,
        estimatedMaxDays: null,
        isIndicativeEstimate: true,
        fallbackUsed: true,
        calculatedAt: new Date()
      };
    }
  }

  if (!selectedWarehouseId) {
    const err = new Error('No single active warehouse currently has sufficient stock to fulfill your entire cart.');
    err.status = 400;
    throw err;
  }

  const reservation = await warehouseService.reserveInventoryForOrder({
    orderId,
    userId,
    warehouseId: selectedWarehouseId,
    items: items.map(i => ({ productId: i.productId, quantity: i.quantity, size: i.size || null })),
    commitImmediately
  });

  return {
    reservationId: reservation.reservationId,
    warehouseAllocation: allocationSnapshot
  };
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
  const { validatedItems, productDocs, subtotal, shippingCharge, totalAmount } = await buildAuthoritativeOrderCalculation(items);

  const orderId = 'ord_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);

  // Reserve & commit inventory immediately for accepted COD orders
  const { reservationId, warehouseAllocation } = await resolveDeliveryAndReserve({
    userId,
    orderId,
    items: validatedItems,
    productDocs,
    normalizedAddress,
    commitImmediately: true
  });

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
    reservationId,
    warehouseAllocation
  };

  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    orderPayload.idempotencyKey = idempotencyKey.trim();
  }

  try {
    const newOrder = await Order.create(orderPayload);
    return newOrder.toJSON();
  } catch (err) {
    if (reservationId) {
      const warehouseService = getInventoryServiceSafe();
      if (warehouseService && typeof warehouseService.restockCommittedOrder === 'function') {
        await warehouseService.restockCommittedOrder({ reservationId });
      }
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
  const { validatedItems, productDocs, subtotal, shippingCharge, totalAmount } = await buildAuthoritativeOrderCalculation(items);

  const orderId = 'ord_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);

  // Reserve inventory temporarily while awaiting Razorpay payment completion
  const { reservationId, warehouseAllocation } = await resolveDeliveryAndReserve({
    userId,
    orderId,
    items: validatedItems,
    productDocs,
    normalizedAddress,
    commitImmediately: false
  });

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
    reservationId,
    warehouseAllocation
  };

  if (idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
    orderPayload.idempotencyKey = idempotencyKey.trim();
  }

  try {
    const newOrder = await Order.create(orderPayload);
    return newOrder;
  } catch (err) {
    if (reservationId) {
      await releaseOrderReservation({ reservationId }, 'pending_order_create_failed');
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
  warehouseId,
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
    if (warehouseId && warehouseId !== 'all') {
      query['warehouseAllocation.warehouseId'] = String(warehouseId).trim();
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

  const previousStatus = order.orderStatus;
  order.orderStatus = cleanStatus;
  await order.save();

  // Release or restock inventory upon cancellation (each helper atomically transitions once)
  if (cleanStatus === 'cancelled') {
    const warehouseService = getInventoryServiceSafe();
    if (order.reservationId && warehouseService) {
      if (previousStatus === 'pending_payment') {
        await warehouseService.releaseReservation(order.reservationId, 'admin_cancelled');
      }
      if (typeof warehouseService.restockCommittedOrder === 'function') {
        await warehouseService.restockCommittedOrder(order);
      }
    }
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
