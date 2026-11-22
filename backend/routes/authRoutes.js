/**
 * TechMart — Authentication Express Router
 * Demonstrates: Modular Routing (express.Router), Middleware Pipeline, HTTP Method Enforcement
 */

const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { authenticateJWT } = require('../middleware/authMiddleware');
const {
  validateRegistrationMiddleware,
  validateLoginMiddleware
} = require('../middleware/validationMiddleware');

// POST /api/auth/register
router.route('/register')
  .post(validateRegistrationMiddleware, authController.register)
  .all((req, res) => {
    res.status(405).set('Allow', 'POST').json({
      success: false,
      message: 'Method Not Allowed'
    });
  });

// POST /api/auth/login
router.route('/login')
  .post(validateLoginMiddleware, authController.login)
  .all((req, res) => {
    res.status(405).set('Allow', 'POST').json({
      success: false,
      message: 'Method Not Allowed'
    });
  });

// GET /api/auth/me
router.route('/me')
  .get(authenticateJWT, authController.getMe)
  .all((req, res) => {
    res.status(405).set('Allow', 'GET').json({
      success: false,
      message: 'Method Not Allowed'
    });
  });

// POST /api/auth/logout
router.route('/logout')
  .post(authController.logout)
  .all((req, res) => {
    res.status(405).set('Allow', 'POST').json({
      success: false,
      message: 'Method Not Allowed'
    });
  });

module.exports = router;
