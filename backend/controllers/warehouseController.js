/**
 * TechMart — Warehouse & Inventory Controller (Admin RBAC Protected)
 */

const warehouseService = require('../services/warehouseService');

async function listWarehouses(req, res, next) {
  try {
    const activeOnly = req.query.activeOnly === 'true';
    const warehouses = await warehouseService.getAllWarehouses({ activeOnly });
    return res.status(200).json({
      success: true,
      count: warehouses.length,
      warehouses
    });
  } catch (err) {
    next(err);
  }
}

async function getWarehouseById(req, res, next) {
  try {
    const details = await warehouseService.getWarehouseDetails(req.params.warehouseId);
    if (!details) {
      return res.status(404).json({
        success: false,
        message: `Warehouse '${req.params.warehouseId}' not found.`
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

async function createWarehouse(req, res, next) {
  try {
    const created = await warehouseService.createWarehouse(req.body);
    return res.status(201).json({
      success: true,
      message: `Warehouse '${created.warehouseName}' created successfully.`,
      warehouse: created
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

async function deleteWarehouse(req, res, next) {
  try {
    const deleted = await warehouseService.deleteWarehouse(req.params.warehouseId);
    return res.status(200).json({
      success: true,
      message: `Warehouse '${deleted.warehouseName}' deleted successfully.`,
      warehouse: deleted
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

async function updateWarehouse(req, res, next) {
  try {
    const updated = await warehouseService.updateWarehouse(req.params.warehouseId, req.body);
    return res.status(200).json({
      success: true,
      message: `Warehouse '${updated.warehouseName}' updated successfully.`,
      warehouse: updated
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

async function updateWarehouseStatus(req, res, next) {
  try {
    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Boolean field "isActive" is required.'
      });
    }
    const updated = await warehouseService.setWarehouseStatus(req.params.warehouseId, req.body.isActive);
    return res.status(200).json({
      success: true,
      message: `Warehouse '${updated.warehouseName}' is now ${updated.isActive ? 'active' : 'inactive'}.`,
      warehouse: updated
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

async function getInventoryOverview(req, res, next) {
  try {
    const overview = await warehouseService.getInventoryOverview({
      lowStockThreshold: req.query.lowStockThreshold
    });
    return res.status(200).json({
      success: true,
      ...overview
    });
  } catch (err) {
    next(err);
  }
}

async function updateProductInventory(req, res, next) {
  try {
    const product = await warehouseService.updateProductWarehouseInventory(
      req.params.productId,
      req.body?.warehouseInventory
    );
    return res.status(200).json({
      success: true,
      message: `Warehouse inventory updated for '${product.name}'.`,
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

async function listReservations(req, res, next) {
  try {
    const data = await warehouseService.getReservations({
      status: req.query.status,
      page: req.query.page,
      limit: req.query.limit
    });
    return res.status(200).json({
      success: true,
      ...data
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listWarehouses,
  getWarehouseById,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
  updateWarehouseStatus,
  getInventoryOverview,
  updateProductInventory,
  listReservations
};
