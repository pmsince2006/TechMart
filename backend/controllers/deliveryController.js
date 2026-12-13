/**
 * TechMart — Delivery Estimation Controller
 */

const deliveryService = require('../services/deliveryService');

/**
 * POST /api/delivery/estimate
 * Validates authenticated customer, eligible single-warehouse inventory,
 * geocodes destination, computes Routes API matrix, and returns delivery window.
 */
async function estimateDelivery(req, res, next) {
  try {
    const { shippingAddress, items } = req.body;

    const estimate = await deliveryService.estimateDelivery({
      shippingAddress,
      items,
      strictAddressErrors: true
    });

    if (!estimate.serviceable) {
      return res.status(400).json({
        success: false,
        message: estimate.message,
        ...estimate
      });
    }

    return res.status(200).json({
      success: true,
      ...estimate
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
  estimateDelivery
};
