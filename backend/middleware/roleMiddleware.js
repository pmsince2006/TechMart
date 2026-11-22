/**
 * TechMart — Role-Based Access Control (RBAC) Middleware
 * Demonstrates: Authorization vs Authentication, Privilege Separation (Customer vs Admin)
 */

/**
 * Middleware factory that restricts route access to specified roles.
 * Must be executed AFTER authenticateJWT middleware in the Express stack.
 * @param  {...string} allowedRoles (e.g. 'admin', 'customer')
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    // Guard: Ensure request has been authenticated first
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required prior to authorization.'
      });
    }

    const userRole = req.user.role || 'customer';

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted. Role '${userRole}' does not have sufficient permissions to perform this action. Required: [${allowedRoles.join(', ')}].`
      });
    }

    next();
  };
}

module.exports = {
  authorizeRoles
};
