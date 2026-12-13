/**
 * TechMart — Delivery Express Router
 */

const express = require('express');
const router = express.Router();

const deliveryController = require('../controllers/deliveryController');
const { authenticateJWT } = require('../middleware/authMiddleware');

// Authenticated customers request delivery estimates based on destination and cart
router.post('/estimate', authenticateJWT, deliveryController.estimateDelivery);

module.exports = router;
