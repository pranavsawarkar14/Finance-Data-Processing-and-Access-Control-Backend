const request = require('supertest');
const app = require('../src/app');
const { closeDatabase, resetDatabase } = require('../src/config/database');

let adminToken;
let viewerToken;
let analystToken;
let createdUserId;

beforeAll(async () => {
  resetDatabase();

  // Create admin
  await request(app).post('/api/auth/register').send({
    username: 'admin', email: 'admin@test.com', password: 'adminpass', role: 'admin'
  });
  // Create analyst
  await request(app).post('/api/auth/register').send({
    username: 'analyst', email: 'analyst@test.com', password: 'analystpass', role: 'analyst'
  });
  // Create viewer
  const viewerReg = await request(app).post('/api/auth/register').send({
    username: 'viewer', email: 'viewer@test.com', password: 'viewerpass', role: 'viewer'
  });
  createdUserId = viewerReg.body.data.id;

  const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass' });
  adminToken = adminLogin.body.data.token;

  const analystLogin = await request(app).post('/api/auth/login').send({ email: 'analyst@test.com', password: 'analystpass' });
  analystToken = analystLogin.body.data.token;

  const viewerLogin = await request(app).post('/api/auth/login').send({ email: 'viewer@test.com', password: 'viewerpass' });
  viewerToken = viewerLogin.body.data.token;
});

afterAll(() => closeDatabase());

describe('GET /api/users', () => {
  it('admin can list all users', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.users)).toBe(true);
    expect(res.body.data).toHaveProperty('total');
  });

  it('viewer is denied access to user list', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${viewerToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('analyst is denied access to user list', async () => {
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${analystToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  it('supports filtering by role', async () => {
    const res = await request(app)
      .get('/api/users?role=viewer')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    res.body.data.users.forEach(u => expect(u.role).toBe('viewer'));
  });
});

describe('GET /api/users/:id', () => {
  it('admin can get a specific user', async () => {
    const res = await request(app)
      .get(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(createdUserId);
  });

  it('returns 404 for nonexistent user', async () => {
    const res = await request(app)
      .get('/api/users/9999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/users/:id', () => {
  it('admin can change user role', async () => {
    const res = await request(app)
      .put(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'analyst' });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('analyst');
  });

  it('rejects invalid role value', async () => {
    const res = await request(app)
      .put(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'superuser' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/users/:id', () => {
  it('admin can deactivate a user', async () => {
    const res = await request(app)
      .delete(`/api/users/${createdUserId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('inactive');
  });
});
