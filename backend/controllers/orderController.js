/**
 * TechMart — Order Controller
 * Demonstrates: Authenticated order dispatch, Financial payload decoupling,
 * and Centralized Express error forwarding
 */

const orderService = require('../services/orderService');

/**
 * POST /api/orders
 * Places a new order for the authenticated customer
 */
async function createOrder(req, res, next) {
  try {
    const userId = req.user.id;
    const { items, shippingAddress, idempotencyKey } = req.body;

    const order = await orderService.createOrder({
      userId,
      items,
      shippingAddress,
      idempotencyKey
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

/**
 * GET /api/orders
 * Retrieves paginated order history for the authenticated customer
 */
async function getUserOrders(req, res, next) {
  try {
    const userId = req.user.id;
    const role = req.user.role || 'customer';
    const { page, limit, all, paymentStatus, orderStatus, paymentProvider, warehouseId, search, startDate, endDate } = req.query;

    const result = await orderService.getUserOrders({
      userId,
      role,
      page,
      limit,
      all: all === 'true',
      paymentStatus,
      orderStatus,
      paymentProvider,
      warehouseId,
      search,
      startDate,
      endDate
    });

    return res.status(200).json({
      success: true,
      count: result.orders.length,
      total: result.total,
      page: result.page,
      totalPages: result.totalPages,
      orders: result.orders
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/orders/:id
 * Retrieves an order confirmation by orderId for the owning customer or admin
 */
async function getOrderById(req, res, next) {
  try {
    const userId = req.user.id;
    const role = req.user.role || 'customer';
    const orderId = req.params.id;

    const order = await orderService.getOrderById(orderId, userId, role);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order with ID '${orderId}' was not found.`
      });
    }

    return res.status(200).json({
      success: true,
      order
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/orders/:id/status
 * Updates order fulfillment status (Admin Only)
 */
async function updateOrderStatus(req, res, next) {
  try {
    const order = await orderService.updateOrderStatus({
      orderId: req.params.id,
      newStatus: req.body?.orderStatus || req.body?.status
    });

    return res.status(200).json({
      success: true,
      message: `Order status updated to '${order.orderStatus}'.`,
      order
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({
        success: false,
        message: err.message
      });
    }
    next(err);
  }
}

module.exports = {
  createOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus
};
