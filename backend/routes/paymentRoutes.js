/**
 * TechMart — Payments Express Router
 */

const express = require('express');
const router = express.Router();

const paymentController = require('../controllers/paymentController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Public gateway availability config (never exposes secrets)
router.get('/config', paymentController.getConfig);

// Razorpay server-to-server webhook (authenticated via HMAC SHA256 webhook signature)
router.post('/webhook', paymentController.handleWebhook);

// Authenticated customer payment routes
router.post('/create-order', authenticateJWT, paymentController.createPaymentOrder);
router.post('/verify', authenticateJWT, paymentController.verifyPayment);
router.post('/failure', authenticateJWT, paymentController.recordFailure);
router.get('/:orderId/status', authenticateJWT, paymentController.getPaymentStatus);

// Admin refund route
router.post('/:orderId/refund', authenticateJWT, authorizeRoles('admin'), paymentController.initiateRefund);

module.exports = router;
