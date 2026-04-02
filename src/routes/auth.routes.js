const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const ctrl = require('../controllers/auth.controller');

// POST /api/auth/register
router.post(
  '/register',
  [
    body('username')
      .trim()
      .notEmpty().withMessage('Username is required.')
      .isLength({ min: 3, max: 50 }).withMessage('Username must be 3–50 characters.'),
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required.')
      .isEmail().withMessage('Must be a valid email address.'),
    body('password')
      .notEmpty().withMessage('Password is required.')
      .isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin']).withMessage('Role must be viewer, analyst, or admin.')
  ],
  validate,
  ctrl.register
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').trim().notEmpty().withMessage('Email is required.').isEmail().withMessage('Must be a valid email.'),
    body('password').notEmpty().withMessage('Password is required.')
  ],
  validate,
  ctrl.login
);

// GET /api/auth/me — return current authenticated user
router.get('/me', authenticate, ctrl.me);

module.exports = router;
