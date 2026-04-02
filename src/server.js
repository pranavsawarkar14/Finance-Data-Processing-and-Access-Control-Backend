require('dotenv').config();

const app = require('./app');
const { getDatabase } = require('./config/database');

const PORT = process.env.PORT || 3000;

// Initialize DB on startup
getDatabase();

app.listen(PORT, () => {
  console.log(`\n🚀 Finance Backend running on http://localhost:${PORT}`);
  console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Database    : ${process.env.DB_PATH || './data/finance.db'}\n`);
});
