/**
 * Seed script — populates the database with demo users and financial records.
 * Run: node seed.js
 */
require('dotenv').config();

const bcrypt = require('bcryptjs');
const { getDatabase, closeDatabase } = require('./src/config/database');

const db = getDatabase();

console.log('🌱 Seeding database...\n');

// ─── Users ────────────────────────────────────────────────────────────────────

const users = [
  { username: 'admin',   email: 'admin@finance.dev',   password: 'admin123',   role: 'admin' },
  { username: 'analyst', email: 'analyst@finance.dev', password: 'analyst123', role: 'analyst' },
  { username: 'viewer',  email: 'viewer@finance.dev',  password: 'viewer123',  role: 'viewer' },
];

const insertUser = db.prepare(
  `INSERT OR IGNORE INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)`
);

const insertUsers = db.transaction((users) => {
  for (const u of users) {
    const hash = bcrypt.hashSync(u.password, 10);
    insertUser.run(u.username, u.email, hash, u.role);
    console.log(`  ✅ User     : ${u.username} (${u.role}) — password: ${u.password}`);
  }
});

insertUsers(users);

// ─── Financial Records ────────────────────────────────────────────────────────

const adminId = db.prepare('SELECT id FROM users WHERE username = ?').get('admin').id;

const records = [
  // Income entries
  { amount: 85000.00, type: 'income',  category: 'Salary',       date: '2026-01-01', description: 'January salary' },
  { amount: 85000.00, type: 'income',  category: 'Salary',       date: '2026-02-01', description: 'February salary' },
  { amount: 85000.00, type: 'income',  category: 'Salary',       date: '2026-03-01', description: 'March salary' },
  { amount: 12000.00, type: 'income',  category: 'Freelance',    date: '2026-01-15', description: 'Web design project' },
  { amount:  8500.00, type: 'income',  category: 'Freelance',    date: '2026-02-20', description: 'API integration project' },
  { amount:  5000.00, type: 'income',  category: 'Investments',  date: '2026-01-31', description: 'Dividend payout' },
  { amount:  7500.00, type: 'income',  category: 'Investments',  date: '2026-02-28', description: 'Stock sale profit' },
  { amount:  3200.00, type: 'income',  category: 'Other',        date: '2026-03-10', description: 'Rental income' },

  // Expense entries
  { amount: 18000.00, type: 'expense', category: 'Rent',         date: '2026-01-01', description: 'January rent' },
  { amount: 18000.00, type: 'expense', category: 'Rent',         date: '2026-02-01', description: 'February rent' },
  { amount: 18000.00, type: 'expense', category: 'Rent',         date: '2026-03-01', description: 'March rent' },
  { amount:  4500.00, type: 'expense', category: 'Utilities',    date: '2026-01-05', description: 'Electricity & internet' },
  { amount:  4200.00, type: 'expense', category: 'Utilities',    date: '2026-02-05', description: 'Electricity & internet' },
  { amount:  4800.00, type: 'expense', category: 'Utilities',    date: '2026-03-05', description: 'Electricity & internet' },
  { amount:  9000.00, type: 'expense', category: 'Groceries',    date: '2026-01-15', description: 'Monthly groceries' },
  { amount:  8500.00, type: 'expense', category: 'Groceries',    date: '2026-02-15', description: 'Monthly groceries' },
  { amount:  9200.00, type: 'expense', category: 'Groceries',    date: '2026-03-15', description: 'Monthly groceries' },
  { amount:  2500.00, type: 'expense', category: 'Transport',    date: '2026-01-20', description: 'Fuel & cab rides' },
  { amount:  1800.00, type: 'expense', category: 'Transport',    date: '2026-02-18', description: 'Fuel & cab rides' },
  { amount:  3100.00, type: 'expense', category: 'Transport',    date: '2026-03-22', description: 'Fuel & cab rides' },
  { amount:  6000.00, type: 'expense', category: 'Healthcare',   date: '2026-02-10', description: 'Annual health check-up' },
  { amount:  1200.00, type: 'expense', category: 'Entertainment',date: '2026-01-25', description: 'Streaming & dining' },
  { amount:  2100.00, type: 'expense', category: 'Entertainment',date: '2026-02-25', description: 'Cinema & dining' },
  { amount:  1500.00, type: 'expense', category: 'Entertainment',date: '2026-03-28', description: 'Streaming & events' },
];

const insertRecord = db.prepare(
  `INSERT INTO records (amount, type, category, date, description, created_by) VALUES (?, ?, ?, ?, ?, ?)`
);

const insertRecords = db.transaction((records) => {
  for (const r of records) {
    insertRecord.run(r.amount, r.type, r.category, r.date, r.description, adminId);
  }
});

insertRecords(records);
console.log(`\n  ✅ Records  : ${records.length} financial records inserted`);

closeDatabase();

console.log('\n✅ Seed complete!\n');
console.log('Demo credentials:');
console.log('  Admin   → admin@finance.dev    / admin123');
console.log('  Analyst → analyst@finance.dev  / analyst123');
console.log('  Viewer  → viewer@finance.dev   / viewer123\n');
