const request = require('supertest');
const app = require('../src/app');
const { closeDatabase, resetDatabase } = require('../src/config/database');

let adminToken;
let viewerToken;
let recordId;

beforeAll(async () => {
  resetDatabase();

  await request(app).post('/api/auth/register').send({
    username: 'admin', email: 'admin@test.com', password: 'adminpass', role: 'admin'
  });
  await request(app).post('/api/auth/register').send({
    username: 'viewer', email: 'viewer@test.com', password: 'viewerpass', role: 'viewer'
  });

  const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass' });
  adminToken = adminLogin.body.data.token;

  const viewerLogin = await request(app).post('/api/auth/login').send({ email: 'viewer@test.com', password: 'viewerpass' });
  viewerToken = viewerLogin.body.data.token;
});

afterAll(() => closeDatabase());

describe('POST /api/records', () => {
  it('admin can create a financial record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 5000, type: 'income', category: 'Salary', date: '2026-01-01', description: 'January pay' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.amount).toBe(5000);
    recordId = res.body.data.id;
  });

  it('viewer cannot create a record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 100, type: 'expense', category: 'Food', date: '2026-01-01' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('rejects a record with a negative amount', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: -100, type: 'income', category: 'Test', date: '2026-01-01' });

    expect(res.status).toBe(400);
  });

  it('rejects a record with an invalid date', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 100, type: 'income', category: 'Test', date: 'not-a-date' });

    expect(res.status).toBe(400);
  });

  it('rejects a record with an invalid type', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 100, type: 'profit', category: 'Test', date: '2026-01-01' });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/records', () => {
  it('viewer can list records', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.records)).toBe(true);
    expect(res.body.data).toHaveProperty('total');
    expect(res.body.data).toHaveProperty('totalPages');
  });

  it('filters records by type', async () => {
    // Create an expense first
    await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 200, type: 'expense', category: 'Rent', date: '2026-01-02' });

    const res = await request(app)
      .get('/api/records?type=income')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    res.body.data.records.forEach(r => expect(r.type).toBe('income'));
  });

  it('filters records by date range', async () => {
    const res = await request(app)
      .get('/api/records?startDate=2026-01-01&endDate=2026-01-31')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    res.body.data.records.forEach(r => {
      expect(r.date >= '2026-01-01').toBe(true);
      expect(r.date <= '2026-01-31').toBe(true);
    });
  });

  it('supports pagination', async () => {
    const res = await request(app)
      .get('/api/records?page=1&limit=1')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.records.length).toBeLessThanOrEqual(1);
    expect(res.body.data.page).toBe(1);
    expect(res.body.data.limit).toBe(1);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/records');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/records/:id', () => {
  it('viewer can get a single record', async () => {
    const res = await request(app)
      .get(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(recordId);
  });

  it('returns 404 for a nonexistent record', async () => {
    const res = await request(app)
      .get('/api/records/99999')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(404);
  });
});

describe('PUT /api/records/:id', () => {
  it('admin can update a record', async () => {
    const res = await request(app)
      .put(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 9999, description: 'Updated description' });

    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(9999);
    expect(res.body.data.description).toBe('Updated description');
  });

  it('viewer cannot update a record', async () => {
    const res = await request(app)
      .put(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 100 });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/records/:id', () => {
  it('admin can soft-delete a record', async () => {
    const res = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('deleted record no longer appears in GET', async () => {
    const res = await request(app)
      .get(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(404);
  });

  it('viewer cannot delete a record', async () => {
    // Create a fresh record to try deleting
    const createRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 50, type: 'expense', category: 'Test', date: '2026-01-10' });

    const res = await request(app)
      .delete(`/api/records/${createRes.body.data.id}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
  });
});
