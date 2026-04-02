const { getDatabase } = require('../config/database');

const SAFE_COLS = 'id, username, email, role, status, created_at, updated_at';

/**
 * List all users with optional role/status filters.
 */
function listUsers({ role, status, page = 1, limit = 20 } = {}) {
  const db = getDatabase();
  const offset = (page - 1) * limit;

  let where = '';
  const params = [];

  if (role) { where += ' AND role = ?'; params.push(role); }
  if (status) { where += ' AND status = ?'; params.push(status); }

  const total = db
    .prepare(`SELECT COUNT(*) as count FROM users WHERE 1=1 ${where}`)
    .get(...params).count;

  const users = db
    .prepare(`SELECT ${SAFE_COLS} FROM users WHERE 1=1 ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset);

  return { users, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) };
}

/**
 * Get a single user by ID.
 */
function getUserById(id) {
  const db = getDatabase();
  const user = db.prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`).get(id);
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }
  return user;
}

/**
 * Update a user's role and/or status.
 */
function updateUser(id, { role, status }) {
  const db = getDatabase();

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  const fields = [];
  const params = [];

  if (role !== undefined) { fields.push('role = ?'); params.push(role); }
  if (status !== undefined) { fields.push('status = ?'); params.push(status); }

  if (fields.length === 0) {
    const err = new Error('No updatable fields provided.');
    err.statusCode = 400;
    throw err;
  }

  fields.push("updated_at = datetime('now')");
  params.push(id);

  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return getUserById(id);
}

/**
 * Soft-deactivate a user.
 */
function deactivateUser(id, requestingUserId) {
  if (Number(id) === Number(requestingUserId)) {
    const err = new Error('Admins cannot deactivate their own account.');
    err.statusCode = 400;
    throw err;
  }
  return updateUser(id, { status: 'inactive' });
}

module.exports = { listUsers, getUserById, updateUser, deactivateUser };
