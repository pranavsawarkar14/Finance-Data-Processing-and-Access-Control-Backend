/**
 * Jest global setup — use an in-memory SQLite database for all tests.
 * This ensures tests are isolated from the real data file.
 */
process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test_jwt_secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.NODE_ENV = 'test';
