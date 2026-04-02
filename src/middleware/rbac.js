/**
 * Role-based access control middleware factory.
 * Returns middleware that allows only the specified roles to proceed.
 *
 * @param  {...string} allowedRoles - Roles that are permitted (e.g., 'admin', 'analyst')
 * @returns {Function} Express middleware
 *
 * @example
 *   router.post('/records', authenticate, authorize('admin'), createRecord);
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Authentication required.' }
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          message: 'Access denied. Insufficient permissions.',
          required: allowedRoles,
          current: req.user.role
        }
      });
    }

    next();
  };
}

module.exports = { authorize };
