/**
 * TechMart — Wishlist Controller
 * Demonstrates: Authenticated resource operations, Express 5 async error forwarding,
 * and user data scoping
 */

const wishlistService = require('../services/wishlistService');

/**
 * GET /api/wishlist
 * Returns current authenticated user's wishlist
 */
async function getWishlist(req, res, next) {
  try {
    const userCustomId = req.user.id;
    const wishlist = await wishlistService.getWishlist(userCustomId);
    return res.status(200).json({
      success: true,
      count: wishlist.length,
      wishlist
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/wishlist or POST /api/wishlist/:productId
 * Adds a product to current user's wishlist
 */
async function addToWishlist(req, res, next) {
  try {
    const userCustomId = req.user.id;
    const productId = req.params.productId || (req.body && (req.body.productId || req.body.id));

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required.'
      });
    }

    const result = await wishlistService.addToWishlist(userCustomId, productId);
    return res.status(200).json({
      success: true,
      message: 'Product added to wishlist.',
      product: result.addedProduct,
      wishlist: result.wishlist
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
 * DELETE /api/wishlist/:productId or DELETE /api/wishlist
 * Removes a product from current user's wishlist
 */
async function removeFromWishlist(req, res, next) {
  try {
    const userCustomId = req.user.id;
    const productId = req.params.productId || (req.body && (req.body.productId || req.body.id));

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required.'
      });
    }

    const updatedWishlist = await wishlistService.removeFromWishlist(userCustomId, productId);
    return res.status(200).json({
      success: true,
      message: 'Product removed from wishlist.',
      wishlist: updatedWishlist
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
  getWishlist,
  addToWishlist,
  removeFromWishlist
};
