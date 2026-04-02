const request = require('supertest');
const app = require('../src/app');
const { closeDatabase, resetDatabase } = require('../src/config/database');

// Reset the in-memory DB before each test file
beforeAll(() => {
  resetDatabase();
});

afterAll(() => {
  closeDatabase();
});

describe('POST /api/auth/register', () => {
  it('registers a new user successfully', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'testuser',
      email: 'testuser@example.com',
      password: 'password123'
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data).toHaveProperty('username', 'testuser');
    expect(res.body.data).not.toHaveProperty('password_hash');
    expect(res.body.data).toHaveProperty('role', 'viewer');
  });

  it('rejects registration with a duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'diffuser',
      email: 'testuser@example.com',
      password: 'password123'
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('rejects registration with missing fields', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'x'
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toHaveProperty('details');
  });

  it('rejects registration with a too-short password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'anotheruser',
      email: 'another@example.com',
      password: '123'
    });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('password');
  });

  it('registers a user with a specified role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      username: 'adminuser',
      email: 'admin@example.com',
      password: 'adminpass',
      role: 'admin'
    });

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('admin');
  });
});

describe('POST /api/auth/login', () => {
  it('logs in a registered user and returns a token', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'testuser@example.com',
      password: 'password123'
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user).toHaveProperty('role');
  });

  it('rejects login with wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'testuser@example.com',
      password: 'wrongpassword'
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects login with unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'irrelevant'
    });

    expect(res.status).toBe(401);
  });

  it('rejects login with missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'testuser@example.com',
      password: 'password123'
    });
    token = res.body.data.token;
  });

  it('returns the authenticated user profile', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('username', 'testuser');
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
