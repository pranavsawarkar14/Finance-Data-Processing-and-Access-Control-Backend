const { validationResult } = require('express-validator');

/**
 * Middleware to check express-validator results.
 * Returns 400 with detailed error messages if validation fails.
 */
function validate(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        message: 'Validation failed.',
        details: errors.array().map(err => ({
          field: err.path,
          message: err.msg,
          value: err.value
        }))
      }
    });
  }

  next();
}

module.exports = { validate };
