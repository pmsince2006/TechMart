/**
 * TechMart — Orders Express Router
 * Demonstrates: Modular routing, Mandatory JWT authentication, and RESTful resource operations
 */

const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// All order endpoints require active customer authentication
router.use(authenticateJWT);

// GET /api/orders — List customer orders (paginated, or global admin view)
// POST /api/orders — Place order
router.route('/')
  .get(orderController.getUserOrders)
  .post(orderController.createOrder);

// PATCH /api/orders/:id/status — Admin status progression
router.patch('/:id/status', authorizeRoles('admin'), orderController.updateOrderStatus);

// GET /api/orders/:id — Retrieve order details
router.route('/:id')
  .get(orderController.getOrderById);

module.exports = router;
