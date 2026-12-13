/**
 * TechMart — Wishlist Express Router
 * Demonstrates: Modular routing, Mandatory JWT authentication middleware, RESTful actions
 */

const express = require('express');
const router = express.Router();

const wishlistController = require('../controllers/wishlistController');
const { authenticateJWT } = require('../middleware/authMiddleware');

// Enforce authentication for all wishlist endpoints
router.use(authenticateJWT);

// Collection endpoints: GET /api/wishlist, POST /api/wishlist, DELETE /api/wishlist
router.route('/')
  .get(wishlistController.getWishlist)
  .post(wishlistController.addToWishlist)
  .delete(wishlistController.removeFromWishlist);

// Resource endpoints: POST /api/wishlist/:productId, DELETE /api/wishlist/:productId
router.route('/:productId')
  .post(wishlistController.addToWishlist)
  .delete(wishlistController.removeFromWishlist);

module.exports = router;
