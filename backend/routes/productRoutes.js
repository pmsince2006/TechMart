/**
 * TechMart — Product & Catalog Express Router
 * Demonstrates: RESTful Router, Middleware Chain, RBAC Protection, Multer Integration
 */

const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const { authenticateJWT, optionalAuth } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { uploadProductImage } = require('../middleware/uploadMiddleware');
const {
  validateProductCreateMiddleware,
  validateProductUpdateMiddleware,
  validateProductQueryMiddleware
} = require('../middleware/validationMiddleware');

// -------------------------------------------------------------
// Catalogue Endpoints (Public)
// -------------------------------------------------------------
router.get('/categories', productController.getCategories);
router.get('/clothing', productController.getClothing);

// -------------------------------------------------------------
// Product REST Collection Endpoints
// -------------------------------------------------------------
router.route('/products')
  // GET: Public catalogue listing (optionalAuth enables admin-only includeArchived)
  .get(optionalAuth, validateProductQueryMiddleware, productController.getAllProducts)
  // POST: Admin only - create new product
  .post(
    authenticateJWT,
    authorizeRoles('admin'),
    validateProductCreateMiddleware,
    productController.createProduct
  );

// -------------------------------------------------------------
// Product Image Upload Endpoint (Admin Only)
// -------------------------------------------------------------
router.post(
  '/products/:id/image',
  authenticateJWT,
  authorizeRoles('admin'),
  uploadProductImage,
  productController.uploadProductImage
);

// Product Archive / Restore Endpoint (Admin Only)
router.patch(
  '/products/:id/archive',
  authenticateJWT,
  authorizeRoles('admin'),
  productController.setProductArchiveState
);

// -------------------------------------------------------------
// Product Individual Resource Endpoints
// -------------------------------------------------------------
router.route('/products/:id')
  // GET: Public single product view (excludes archived products for non-admins)
  .get(optionalAuth, productController.getProductById)
  // PUT: Admin only - full product replacement
  .put(
    authenticateJWT,
    authorizeRoles('admin'),
    validateProductUpdateMiddleware,
    productController.updateProduct
  )
  // PATCH: Admin only - partial product update
  .patch(
    authenticateJWT,
    authorizeRoles('admin'),
    validateProductUpdateMiddleware,
    productController.patchProduct
  )
  // DELETE: Admin only - remove product
  .delete(
    authenticateJWT,
    authorizeRoles('admin'),
    productController.deleteProduct
  );

module.exports = router;
