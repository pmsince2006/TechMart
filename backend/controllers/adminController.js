/**
 * TechMart — Admin Overview & Customer Management Controller
 */

const adminService = require('../services/adminService');

async function getOverview(req, res, next) {
  try {
    const overview = await adminService.getDashboardOverview();
    return res.status(200).json({
      success: true,
      ...overview
    });
  } catch (err) {
    next(err);
  }
}

async function listCustomers(req, res, next) {
  try {
    const result = await adminService.listCustomers({
      search: req.query.search,
      status: req.query.status,
      page: req.query.page,
      limit: req.query.limit
    });
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (err) {
    next(err);
  }
}

async function getCustomerById(req, res, next) {
  try {
    const details = await adminService.getCustomerDetails(req.params.id);
    if (!details) {
      return res.status(404).json({
        success: false,
        message: `Customer '${req.params.id}' not found.`
      });
    }
    return res.status(200).json({
      success: true,
      ...details
    });
  } catch (err) {
    next(err);
  }
}

async function updateCustomerStatus(req, res, next) {
  try {
    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Boolean field "isActive" is required.'
      });
    }
    const updated = await adminService.setCustomerActiveStatus(req.params.id, req.body.isActive);
    return res.status(200).json({
      success: true,
      message: `Customer account '${updated.email}' is now ${updated.isActive ? 'active' : 'inactive'}.`,
      customer: updated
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

async function getInventory(req, res, next) {
  try {
    const result = await adminService.getGlobalInventory({
      search: req.query.search,
      status: req.query.status
    });
    return res.status(200).json({
      success: true,
      ...result
    });
  } catch (err) {
    next(err);
  }
}

async function updateInventoryStock(req, res, next) {
  try {
    const product = await adminService.updateProductGlobalStock(
      req.params.id,
      req.body?.stockQuantity
    );
    return res.status(200).json({
      success: true,
      message: `Global stock for '${product.name}' updated to ${product.stockQuantity}.`,
      product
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
  getOverview,
  getInventory,
  updateInventoryStock,
  listCustomers,
  getCustomerById,
  updateCustomerStatus
};
