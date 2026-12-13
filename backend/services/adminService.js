/**
 * TechMart — Admin Analytics & Customer Management Service
 * Strictly computes real database metrics and exposes sanitized customer summaries.
 */

const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Warehouse = require('../models/Warehouse');
const InventoryReservation = require('../models/InventoryReservation');

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

/**
 * Computes real-time Admin Dashboard overview metrics from MongoDB collections
 */
async function getDashboardOverview() {
  const [
    totalActiveProducts,
    totalMainProducts,
    totalClothingProducts,
    archivedProducts,
    totalCustomers,
    totalOrders,
    pendingOrders,
    paidOrders,
    cancelledOrders,
    totalWarehouses,
    activeWarehouses,
    activeReservations,
    recentOrderDocs,
    allProductsForStock
  ] = await Promise.all([
    Product.countDocuments({ isArchived: { $ne: true } }),
    Product.countDocuments({ catalogType: 'main', isArchived: { $ne: true } }),
    Product.countDocuments({ catalogType: 'clothing', isArchived: { $ne: true } }),
    Product.countDocuments({ isArchived: true }),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({}),
    Order.countDocuments({ orderStatus: { $in: ['pending_payment', 'placed', 'processing'] } }),
    Order.countDocuments({ paymentStatus: 'paid' }),
    Order.countDocuments({ orderStatus: 'cancelled' }),
    Warehouse.countDocuments({}),
    Warehouse.countDocuments({ isActive: true }),
    InventoryReservation.countDocuments({ status: 'active', expiresAt: { $gt: new Date() } }),
    Order.find({}).sort({ createdAt: -1 }).limit(5),
    Product.find({ isArchived: { $ne: true } }).select('customId inStock warehouseInventory')
  ]);

  let lowStockCount = 0;
  let outOfStockCount = 0;
  let unconfiguredStockCount = 0;

  for (const prod of allProductsForStock) {
    const inv = Array.isArray(prod.warehouseInventory) ? prod.warehouseInventory : [];
    if (inv.length > 0) {
      const totalAvailable = inv.reduce((sum, w) => sum + (Number(w.available) || 0), 0);
      if (totalAvailable === 0) {
        outOfStockCount++;
      } else if (totalAvailable <= 5) {
        lowStockCount++;
      }
    } else {
      unconfiguredStockCount++;
      if (prod.inStock === false) {
        outOfStockCount++;
      }
    }
  }

  return {
    metrics: {
      totalProducts: totalActiveProducts,
      totalMainProducts,
      totalClothingProducts,
      archivedProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      paidOrders,
      cancelledOrders,
      totalWarehouses,
      activeWarehouses,
      activeReservations,
      lowStockCount,
      outOfStockCount,
      unconfiguredStockCount
    },
    recentOrders: recentOrderDocs.map((o) => o.toJSON())
  };
}

/**
 * Lists sanitized customer accounts with search, pagination, and order counts
 */
async function listCustomers({ search, status, page = 1, limit = 15 } = {}) {
  const query = { role: 'customer' };

  if (status === 'active') {
    query.isActive = { $ne: false };
  } else if (status === 'inactive') {
    query.isActive = false;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    query.$or = [
      { name: regex },
      { email: regex },
      { customId: regex }
    ];
  }

  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (safePage - 1) * safeLimit;

  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(safeLimit)
  ]);

  const customerIds = users.map((u) => u.customId);
  const orderStats = customerIds.length > 0
    ? await Order.aggregate([
      { $match: { userId: { $in: customerIds } } },
      { $group: { _id: '$userId', orderCount: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } }
    ])
    : [];

  const statsMap = new Map(orderStats.map((s) => [s._id, { orderCount: s.orderCount, totalSpent: s.totalSpent }]));

  const customers = users.map((u) => {
    const clean = u.toJSON();
    const stat = statsMap.get(clean.id) || { orderCount: 0, totalSpent: 0 };
    return {
      id: clean.id,
      name: clean.name,
      email: clean.email,
      role: clean.role,
      isActive: clean.isActive !== false,
      wishlistCount: Array.isArray(clean.wishlist) ? clean.wishlist.length : 0,
      orderCount: stat.orderCount,
      totalSpent: stat.totalSpent,
      createdAt: clean.createdAt
    };
  });

  return {
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit) || 1,
    customers
  };
}

/**
 * Retrieves sanitized customer account + customer's order history for Admin view
 */
async function getCustomerDetails(customerId) {
  if (!customerId) return null;
  const user = await User.findOne({ customId: String(customerId).trim(), role: 'customer' });
  if (!user) return null;

  const orders = await Order.find({ userId: user.customId }).sort({ createdAt: -1 }).limit(25);
  const clean = user.toJSON();

  return {
    customer: {
      id: clean.id,
      name: clean.name,
      email: clean.email,
      role: clean.role,
      isActive: clean.isActive !== false,
      wishlistCount: Array.isArray(clean.wishlist) ? clean.wishlist.length : 0,
      createdAt: clean.createdAt
    },
    orders: orders.map((o) => o.toJSON())
  };
}

/**
 * Safely activates or deactivates a customer account (strictly forbids modifying admin accounts)
 */
async function setCustomerActiveStatus(customerId, isActive) {
  const user = await User.findOne({ customId: String(customerId).trim() });
  if (!user) {
    const err = new Error(`Customer '${customerId}' not found.`);
    err.status = 404;
    throw err;
  }

  if (user.role === 'admin') {
    const err = new Error('Administrator accounts cannot be deactivated or modified from the customer dashboard.');
    err.status = 403;
    throw err;
  }

  user.isActive = Boolean(isActive);
  await user.save();

  const clean = user.toJSON();
  return {
    id: clean.id,
    name: clean.name,
    email: clean.email,
    role: clean.role,
    isActive: clean.isActive !== false
  };
}

module.exports = {
  getDashboardOverview,
  listCustomers,
  getCustomerDetails,
  setCustomerActiveStatus
};
