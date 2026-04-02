const express = require('express');
const { query, body, param } = require('express-validator');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const ctrl = require('../controllers/user.controller');

// All user management routes require authentication and admin role

// GET /api/users
router.get(
  '/',
  authenticate,
  authorize('admin'),
  [
    query('role').optional().isIn(['viewer', 'analyst', 'admin']).withMessage('Invalid role filter.'),
    query('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status filter.'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1–100.')
  ],
  validate,
  ctrl.listUsers
);

// GET /api/users/:id
router.get(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid user ID.')],
  validate,
  ctrl.getUser
);

// PUT /api/users/:id
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid user ID.'),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']).withMessage('Role must be viewer, analyst, or admin.'),
    body('status').optional().isIn(['active', 'inactive']).withMessage('Status must be active or inactive.')
  ],
  validate,
  ctrl.updateUser
);

// DELETE /api/users/:id — deactivates the user (soft)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid user ID.')],
  validate,
  ctrl.deactivateUser
);

module.exports = router;
