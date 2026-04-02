const express = require('express');
const { query } = require('express-validator');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const ctrl = require('../controllers/dashboard.controller');

// GET /api/dashboard/summary — All authenticated users
router.get('/summary', authenticate, ctrl.getSummary);

// GET /api/dashboard/category-totals — All authenticated users
router.get('/category-totals', authenticate, ctrl.getCategoryTotals);

// GET /api/dashboard/recent — All authenticated users
router.get(
  '/recent',
  authenticate,
  [query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1–50.')],
  validate,
  ctrl.getRecentActivity
);

// GET /api/dashboard/trends/monthly — Analyst and Admin only
router.get(
  '/trends/monthly',
  authenticate,
  authorize('analyst', 'admin'),
  [query('months').optional().isInt({ min: 1, max: 24 }).withMessage('Months must be 1–24.')],
  validate,
  ctrl.getMonthlyTrends
);

// GET /api/dashboard/trends/weekly — Analyst and Admin only
router.get(
  '/trends/weekly',
  authenticate,
  authorize('analyst', 'admin'),
  [query('weeks').optional().isInt({ min: 1, max: 52 }).withMessage('Weeks must be 1–52.')],
  validate,
  ctrl.getWeeklyTrends
);

module.exports = router;
