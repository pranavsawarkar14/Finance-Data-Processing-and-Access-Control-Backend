const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

let db;

/**
 * Initialize and return the SQLite database connection.
 * Creates the data directory and tables if they don't exist.
 * @param {string} [dbPath] - Optional custom path (used for testing)
 * @returns {Database} better-sqlite3 instance
 */
function getDatabase(dbPath) {
  if (db) return db;

  const resolvedPath = dbPath || process.env.DB_PATH || './data/finance.db';

  // ':memory:' is a special SQLite keyword — must NOT be passed through path.resolve()
  const isInMemory = resolvedPath === ':memory:';
  const absolutePath = isInMemory ? ':memory:' : path.resolve(resolvedPath);

  // Ensure data directory exists (skip for in-memory DB)
  if (!isInMemory) {
    const dir = path.dirname(absolutePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  db = new Database(absolutePath);

  // Enable WAL mode for better concurrent read performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initializeSchema(db);

  return db;
}

/**
 * Create tables if they don't already exist
 */
function initializeSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT    UNIQUE NOT NULL,
      email         TEXT    UNIQUE NOT NULL,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'viewer' CHECK(role IN ('viewer','analyst','admin')),
      status        TEXT    NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
      created_at    TEXT    DEFAULT (datetime('now')),
      updated_at    TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS records (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      amount      REAL    NOT NULL CHECK(amount > 0),
      type        TEXT    NOT NULL CHECK(type IN ('income','expense')),
      category    TEXT    NOT NULL,
      date        TEXT    NOT NULL,
      description TEXT,
      created_by  INTEGER NOT NULL REFERENCES users(id),
      created_at  TEXT    DEFAULT (datetime('now')),
      updated_at  TEXT    DEFAULT (datetime('now')),
      deleted_at  TEXT    DEFAULT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_records_type     ON records(type);
    CREATE INDEX IF NOT EXISTS idx_records_category ON records(category);
    CREATE INDEX IF NOT EXISTS idx_records_date     ON records(date);
    CREATE INDEX IF NOT EXISTS idx_records_deleted  ON records(deleted_at);
  `);
}

/**
 * Close the database connection
 */
function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * Reset the module-level db reference (useful for testing)
 */
function resetDatabase() {
  db = null;
}

module.exports = { getDatabase, closeDatabase, resetDatabase };
