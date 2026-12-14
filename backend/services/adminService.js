/**
 * TechMart — Admin Analytics & Customer Management Service
 * Strictly computes real database metrics and exposes sanitized customer summaries.
 */

const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

function computeInventorySummary(allProducts = []) {
  let totalProducts = 0;
  let configuredStockCount = 0;
  let unconfiguredStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let inStockCount = 0;

  for (const prod of allProducts) {
    totalProducts++;
    const hasNumeric = typeof prod.stockQuantity === 'number' && !Number.isNaN(prod.stockQuantity);
    if (hasNumeric) {
      configuredStockCount++;
      if (prod.stockQuantity <= 0 || prod.inStock === false) {
        outOfStockCount++;
      } else {
        inStockCount++;
        if (prod.stockQuantity <= 5) {
          lowStockCount++;
        }
      }
    } else {
      unconfiguredStockCount++;
      if (prod.inStock === false) {
        outOfStockCount++;
      } else {
        inStockCount++;
      }
    }
  }

  return {
    totalProducts,
    configuredStockCount,
    unconfiguredStockCount,
    lowStockCount,
    outOfStockCount,
    inStockCount
  };
}

/**
 * Computes real-time Admin Dashboard overview metrics from MongoDB collections
 */
async function getDashboardOverview() {
  const [
    totalMainProducts,
    totalClothingProducts,
    totalCustomers,
    totalOrders,
    pendingOrders,
    paidOrders,
    cancelledOrders,
    recentOrderDocs,
    allProductsForStock
  ] = await Promise.all([
    Product.countDocuments({ catalogType: 'main' }),
    Product.countDocuments({ catalogType: 'clothing' }),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({}),
    Order.countDocuments({ orderStatus: { $in: ['pending_payment', 'placed', 'processing'] } }),
    Order.countDocuments({ paymentStatus: 'paid' }),
    Order.countDocuments({ orderStatus: 'cancelled' }),
    Order.find({}).sort({ createdAt: -1 }).limit(5),
    Product.find({}).select('customId inStock stockQuantity')
  ]);

  const inventoryStats = computeInventorySummary(allProductsForStock);

  return {
    metrics: {
      totalProducts: inventoryStats.totalProducts,
      totalMainProducts,
      totalClothingProducts,
      totalCustomers,
      totalOrders,
      pendingOrders,
      paidOrders,
      cancelledOrders,
      lowStockCount: inventoryStats.lowStockCount,
      outOfStockCount: inventoryStats.outOfStockCount,
      inStockCount: inventoryStats.inStockCount,
      configuredStockCount: inventoryStats.configuredStockCount,
      unconfiguredStockCount: inventoryStats.unconfiguredStockCount
    },
    recentOrders: recentOrderDocs.map((o) => o.toJSON())
  };
}

/**
 * Lists all products with global inventory stats and filtering
 */
async function getGlobalInventory({ search, status = 'all' } = {}) {
  const allProducts = await Product.find({}).sort({ catalogType: 1, createdAt: 1, customId: 1 });
  const stats = computeInventorySummary(allProducts);

  let filtered = allProducts.map((p) => p.toJSON());

  if (status === 'low') {
    filtered = filtered.filter(
      (p) => typeof p.stockQuantity === 'number' && p.stockQuantity > 0 && p.stockQuantity <= 5
    );
  } else if (status === 'out') {
    filtered = filtered.filter(
      (p) => (typeof p.stockQuantity === 'number' && p.stockQuantity === 0) || p.inStock === false
    );
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.customId && p.customId.toLowerCase().includes(q)) ||
        (p.id && p.id.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
    );
  }

  return {
    stats,
    products: filtered
  };
}

/**
 * Atomically updates a product's global stockQuantity and synchronized inStock flag
 */
async function updateProductGlobalStock(productId, stockQuantity) {
  if (!productId || typeof productId !== 'string' || !productId.trim()) {
    const err = new Error('Product ID is required.');
    err.status = 400;
    throw err;
  }

  const num = Number(stockQuantity);
  if (stockQuantity === '' || stockQuantity === null || stockQuantity === undefined || !Number.isInteger(num) || num < 0) {
    const err = new Error('Stock quantity must be a non-negative integer (0 or more).');
    err.status = 400;
    throw err;
  }

  const updated = await Product.findOneAndUpdate(
    { customId: productId.trim() },
    {
      $set: {
        stockQuantity: num,
        inStock: num > 0
      }
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    const err = new Error(`Product '${productId}' not found.`);
    err.status = 404;
    throw err;
  }

  return updated.toJSON();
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
  getGlobalInventory,
  updateProductGlobalStock,
  listCustomers,
  getCustomerDetails,
  setCustomerActiveStatus
};
