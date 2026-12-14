/**
 * TechMart — Product Controller
 * Demonstrates: RESTful API design, Admin Authorization enforcement, Multer image association
 */

const productService = require('../services/productService');
const storageService = require('../services/storageService');
const productEvents = require('../events/productEvents');

/**
 * GET /api/products
 * Supports category filtering, keyword search, price range, sorting, and pagination
 */
async function getAllProducts(req, res, next) {
  try {
    const result = await productService.queryProducts(req.query);

    // If pagination was requested or format=envelope, return envelope structure
    if (req.query.page !== undefined || req.query.limit !== undefined || req.query.format === 'envelope') {
      return res.status(200).json({
        success: true,
        count: result.products.length,
        total: result.total,
        page: result.page || 1,
        limit: result.limit || result.total,
        totalPages: result.totalPages || 1,
        data: result.products
      });
    }

    // Default: returns array directly for 100% frontend compatibility
    return res.status(200).json(result.products);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/:id
 */
async function getProductById(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product with ID '${req.params.id}' not found.`
      });
    }
    return res.status(200).json({
      success: true,
      product
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products
 * Restricted to authenticated Admins
 */
async function createProduct(req, res, next) {
  try {
    const newProduct = await productService.createProduct(req.body);

    productEvents.emit('productCreated', {
      id: newProduct.id,
      name: newProduct.name,
      adminEmail: req.user ? req.user.email : 'system'
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: newProduct
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/products/:id
 * Restricted to authenticated Admins (Full replacement)
 */
async function updateProduct(req, res, next) {
  try {
    const updated = await productService.updateProduct(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: `Product with ID '${req.params.id}' not found.`
      });
    }

    productEvents.emit('productUpdated', { id: updated.id });

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: updated
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/products/:id
 * Restricted to authenticated Admins (Partial update)
 */
async function patchProduct(req, res, next) {
  try {
    const patched = await productService.patchProduct(req.params.id, req.body);
    if (!patched) {
      return res.status(404).json({
        success: false,
        message: `Product with ID '${req.params.id}' not found.`
      });
    }

    productEvents.emit('productUpdated', { id: patched.id });

    return res.status(200).json({
      success: true,
      message: 'Product partially updated successfully.',
      product: patched
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/products/:id
 * Restricted to authenticated Admins
 */
async function deleteProduct(req, res, next) {
  try {
    const deleted = await productService.deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: `Product with ID '${req.params.id}' not found.`
      });
    }

    productEvents.emit('productDeleted', { id: deleted.id });

    return res.status(200).json({
      success: true,
      deleted: true,
      message: `Product '${deleted.name}' deleted successfully.`,
      product: deleted
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/products/:id/image
 * Multer image upload handler, restricted to authenticated Admins
 */
async function uploadProductImage(req, res, next) {
  try {
    const { id } = req.params;
    const product = await productService.getProductById(id);

    if (!product) {
      // Discard uploaded file if target product doesn't exist
      await storageService.deleteFile(req.file.filename);
      return res.status(404).json({
        success: false,
        message: `Product with ID '${id}' not found. Uploaded file discarded.`
      });
    }

    const publicUrl = storageService.getPublicUrl(req.file.filename);
    const updated = await productService.updateProductImage(id, publicUrl);

    productEvents.emit('productImageUploaded', {
      id: updated.id,
      imageUrl: publicUrl
    });

    return res.status(200).json({
      success: true,
      message: 'Product image uploaded and attached successfully.',
      imageUrl: publicUrl,
      product: updated
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/categories
 */
async function getCategories(req, res, next) {
  try {
    const categories = await productService.getCategories();
    return res.status(200).json(categories);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/clothing
 */
async function getClothing(req, res, next) {
  try {
    const clothing = await productService.getClothingCatalog();
    return res.status(200).json(clothing);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  patchProduct,
  deleteProduct,
  uploadProductImage,
  getCategories,
  getClothing
};
