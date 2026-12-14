/**
 * TechMart — Admin Express Router
 * All routes enforce authenticateJWT + authorizeRoles('admin').
 */

const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(authenticateJWT, authorizeRoles('admin'));

router.get('/overview', adminController.getOverview);
router.get('/inventory', adminController.getInventory);
router.put('/inventory/:id', adminController.updateInventoryStock);
router.get('/customers', adminController.listCustomers);
router.get('/customers/:id', adminController.getCustomerById);
router.patch('/customers/:id/status', adminController.updateCustomerStatus);

module.exports = router;
