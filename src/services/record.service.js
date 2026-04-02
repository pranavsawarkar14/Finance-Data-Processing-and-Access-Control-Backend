const { getDatabase } = require('../config/database');

/**
 * Create a new financial record.
 */
function createRecord({ amount, type, category, date, description }, createdBy) {
  const db = getDatabase();

  const result = db
    .prepare(
      `INSERT INTO records (amount, type, category, date, description, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(amount, type, category, date, description || null, createdBy);

  return getRecordById(result.lastInsertRowid);
}

/**
 * List financial records with filtering and pagination.
 * Excludes soft-deleted records.
 */
function listRecords({ type, category, startDate, endDate, page = 1, limit = 20 } = {}) {
  const db = getDatabase();
  const offset = (page - 1) * limit;

  let where = 'deleted_at IS NULL';
  const params = [];

  if (type)      { where += ' AND type = ?';       params.push(type); }
  if (category)  { where += ' AND category = ?';   params.push(category); }
  if (startDate) { where += ' AND date >= ?';       params.push(startDate); }
  if (endDate)   { where += ' AND date <= ?';       params.push(endDate); }

  const total = db
    .prepare(`SELECT COUNT(*) as count FROM records WHERE ${where}`)
    .get(...params).count;

  const records = db
    .prepare(
      `SELECT r.*, u.username as created_by_username
       FROM records r
       JOIN users u ON r.created_by = u.id
       WHERE ${where}
       ORDER BY r.date DESC, r.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset);

  return { records, total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / limit) };
}

/**
 * Get a single record by ID (excludes soft-deleted).
 */
function getRecordById(id) {
  const db = getDatabase();
  const record = db
    .prepare(
      `SELECT r.*, u.username as created_by_username
       FROM records r
       JOIN users u ON r.created_by = u.id
       WHERE r.id = ? AND r.deleted_at IS NULL`
    )
    .get(id);

  if (!record) {
    const err = new Error('Record not found.');
    err.statusCode = 404;
    throw err;
  }
  return record;
}

/**
 * Update a financial record.
 */
function updateRecord(id, { amount, type, category, date, description }) {
  const db = getDatabase();

  const record = db.prepare('SELECT id FROM records WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.statusCode = 404;
    throw err;
  }

  const fields = [];
  const params = [];

  if (amount !== undefined)      { fields.push('amount = ?');      params.push(amount); }
  if (type !== undefined)        { fields.push('type = ?');        params.push(type); }
  if (category !== undefined)    { fields.push('category = ?');    params.push(category); }
  if (date !== undefined)        { fields.push('date = ?');        params.push(date); }
  if (description !== undefined) { fields.push('description = ?'); params.push(description); }

  if (fields.length === 0) {
    const err = new Error('No updatable fields provided.');
    err.statusCode = 400;
    throw err;
  }

  fields.push("updated_at = datetime('now')");
  params.push(id);

  db.prepare(`UPDATE records SET ${fields.join(', ')} WHERE id = ?`).run(...params);

  return getRecordById(id);
}

/**
 * Soft-delete a record (sets deleted_at timestamp).
 */
function deleteRecord(id) {
  const db = getDatabase();

  const record = db.prepare('SELECT id FROM records WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.statusCode = 404;
    throw err;
  }

  db.prepare("UPDATE records SET deleted_at = datetime('now') WHERE id = ?").run(id);
  return { message: 'Record deleted successfully.' };
}

module.exports = { createRecord, listRecords, getRecordById, updateRecord, deleteRecord };
