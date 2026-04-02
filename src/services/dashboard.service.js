const { getDatabase } = require('../config/database');

/**
 * Get high-level totals: total income, total expenses, net balance, record count.
 */
function getSummary() {
  const db = getDatabase();

  const rows = db
    .prepare(
      `SELECT
         SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) as total_income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expenses,
         COUNT(*) as total_records
       FROM records
       WHERE deleted_at IS NULL`
    )
    .get();

  const total_income   = rows.total_income   || 0;
  const total_expenses = rows.total_expenses || 0;

  return {
    total_income,
    total_expenses,
    net_balance: total_income - total_expenses,
    total_records: rows.total_records
  };
}

/**
 * Get totals broken down by category.
 * Returns an array sorted by total amount descending.
 */
function getCategoryTotals() {
  const db = getDatabase();

  return db
    .prepare(
      `SELECT
         category,
         type,
         SUM(amount) as total,
         COUNT(*)    as count
       FROM records
       WHERE deleted_at IS NULL
       GROUP BY category, type
       ORDER BY total DESC`
    )
    .all();
}

/**
 * Get monthly income/expense aggregates for trend analysis.
 * @param {number} months - Number of months to look back (default 12)
 */
function getMonthlyTrends(months = 12) {
  const db = getDatabase();

  return db
    .prepare(
      `SELECT
         strftime('%Y-%m', date) as month,
         SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) as income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses,
         COUNT(*) as count
       FROM records
       WHERE deleted_at IS NULL
         AND date >= date('now', ? || ' months')
       GROUP BY month
       ORDER BY month ASC`
    )
    .all(`-${months}`);
}

/**
 * Get the N most recent financial records.
 * @param {number} limit - Number of records to return (default 10)
 */
function getRecentActivity(limit = 10) {
  const db = getDatabase();

  return db
    .prepare(
      `SELECT r.id, r.amount, r.type, r.category, r.date, r.description, u.username as created_by_username
       FROM records r
       JOIN users u ON r.created_by = u.id
       WHERE r.deleted_at IS NULL
       ORDER BY r.created_at DESC
       LIMIT ?`
    )
    .all(limit);
}

/**
 * Get weekly aggregates for the last N weeks.
 * @param {number} weeks
 */
function getWeeklyTrends(weeks = 8) {
  const db = getDatabase();

  return db
    .prepare(
      `SELECT
         strftime('%Y-W%W', date) as week,
         SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END) as income,
         SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses,
         COUNT(*) as count
       FROM records
       WHERE deleted_at IS NULL
         AND date >= date('now', ? || ' days')
       GROUP BY week
       ORDER BY week ASC`
    )
    .all(`-${weeks * 7}`);
}

module.exports = { getSummary, getCategoryTotals, getMonthlyTrends, getRecentActivity, getWeeklyTrends };
