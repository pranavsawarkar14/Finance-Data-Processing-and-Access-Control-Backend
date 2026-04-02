const express = require('express');
const { body, query, param } = require('express-validator');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const ctrl = require('../controllers/record.controller');

// POST /api/records — Admin only
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('amount')
      .notEmpty().withMessage('Amount is required.')
      .isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),
    body('type')
      .notEmpty().withMessage('Type is required.')
      .isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('category')
      .trim()
      .notEmpty().withMessage('Category is required.')
      .isLength({ max: 100 }).withMessage('Category must be at most 100 characters.'),
    body('date')
      .notEmpty().withMessage('Date is required.')
      .isISO8601().withMessage('Date must be a valid ISO 8601 date (YYYY-MM-DD).'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage('Description must be at most 500 characters.')
  ],
  validate,
  ctrl.createRecord
);

// GET /api/records — All authenticated users
router.get(
  '/',
  authenticate,
  [
    query('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    query('category').optional().trim().isLength({ max: 100 }),
    query('startDate').optional().isISO8601().withMessage('startDate must be a valid date (YYYY-MM-DD).'),
    query('endDate').optional().isISO8601().withMessage('endDate must be a valid date (YYYY-MM-DD).'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1–100.')
  ],
  validate,
  ctrl.listRecords
);

// GET /api/records/:id — All authenticated users
router.get(
  '/:id',
  authenticate,
  [param('id').isInt({ min: 1 }).withMessage('Invalid record ID.')],
  validate,
  ctrl.getRecord
);

// PUT /api/records/:id — Admin only
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid record ID.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),
    body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('category').optional().trim().isLength({ max: 100 }),
    body('date').optional().isISO8601().withMessage('Date must be a valid ISO 8601 date.'),
    body('description').optional().trim().isLength({ max: 500 })
  ],
  validate,
  ctrl.updateRecord
);

// DELETE /api/records/:id — Admin only (soft delete)
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid record ID.')],
  validate,
  ctrl.deleteRecord
);

module.exports = router;
