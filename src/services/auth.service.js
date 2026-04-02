const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../config/database');

/**
 * Register a new user.
 * @param {object} data - { username, email, password, role }
 * @returns {object} Created user (without password)
 */
function register({ username, email, password, role = 'viewer' }) {
  const db = getDatabase();

  const existing = db
    .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
    .get(username, email);

  if (existing) {
    const err = new Error('Username or email already exists.');
    err.statusCode = 409;
    throw err;
  }

  const password_hash = bcrypt.hashSync(password, 10);

  const result = db
    .prepare(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES (?, ?, ?, ?)`
    )
    .run(username, email, password_hash, role);

  return getUserById(result.lastInsertRowid);
}

/**
 * Authenticate a user and return a JWT token.
 * @param {object} data - { email, password }
 * @returns {object} { token, user }
 */
function login({ email, password }) {
  const db = getDatabase();

  const user = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email);

  if (!user) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  if (user.status === 'inactive') {
    const err = new Error('Account is inactive. Contact an administrator.');
    err.statusCode = 403;
    throw err;
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    }
  };
}

/**
 * Get a user by ID (without password hash).
 */
function getUserById(id) {
  const db = getDatabase();
  return db
    .prepare('SELECT id, username, email, role, status, created_at FROM users WHERE id = ?')
    .get(id);
}

module.exports = { register, login };
