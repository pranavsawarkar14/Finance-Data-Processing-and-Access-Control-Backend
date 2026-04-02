const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/database');

/**
 * JWT authentication middleware.
 * Verifies the Bearer token and attaches the user object to req.user.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { message: 'Access denied. No token provided.' }
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Verify user still exists and is active
    const db = getDatabase();
    const user = db.prepare('SELECT id, username, email, role, status FROM users WHERE id = ?').get(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Token refers to a user that no longer exists.' }
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        error: { message: 'Account is inactive. Contact an administrator.' }
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: { message: 'Token has expired.' }
      });
    }
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid token.' }
    });
  }
}

module.exports = { authenticate };
