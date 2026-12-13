/**
 * TechMart — Warehouse & Inventory Admin Express Router
 * All routes strictly enforce authenticateJWT + authorizeRoles('admin').
 */

const express = require('express');
const router = express.Router();

const warehouseController = require('../controllers/warehouseController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

// Mandatory Admin RBAC Guard across all warehouse & inventory endpoints
router.use(authenticateJWT, authorizeRoles('admin'));

router.route('/')
  .get(warehouseController.listWarehouses)
  .post(warehouseController.createWarehouse);
router.get('/inventory', warehouseController.getInventoryOverview);
router.put('/inventory/:productId', warehouseController.updateProductInventory);
router.get('/reservations', warehouseController.listReservations);

router.route('/:warehouseId')
  .get(warehouseController.getWarehouseById)
  .put(warehouseController.updateWarehouse)
  .delete(warehouseController.deleteWarehouse);
router.patch('/:warehouseId/status', warehouseController.updateWarehouseStatus);

module.exports = router;
