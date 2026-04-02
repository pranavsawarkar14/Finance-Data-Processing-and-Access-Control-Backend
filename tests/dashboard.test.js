const request = require('supertest');
const app = require('../src/app');
const { closeDatabase, resetDatabase } = require('../src/config/database');

let adminToken;
let analystToken;
let viewerToken;

beforeAll(async () => {
  resetDatabase();

  await request(app).post('/api/auth/register').send({
    username: 'admin', email: 'admin@test.com', password: 'adminpass', role: 'admin'
  });
  await request(app).post('/api/auth/register').send({
    username: 'analyst', email: 'analyst@test.com', password: 'analystpass', role: 'analyst'
  });
  await request(app).post('/api/auth/register').send({
    username: 'viewer', email: 'viewer@test.com', password: 'viewerpass', role: 'viewer'
  });

  const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass' });
  adminToken = adminLogin.body.data.token;

  const analystLogin = await request(app).post('/api/auth/login').send({ email: 'analyst@test.com', password: 'analystpass' });
  analystToken = analystLogin.body.data.token;

  const viewerLogin = await request(app).post('/api/auth/login').send({ email: 'viewer@test.com', password: 'viewerpass' });
  viewerToken = viewerLogin.body.data.token;

  // Seed some records for dashboard queries
  const records = [
    { amount: 80000, type: 'income',  category: 'Salary',    date: '2026-01-01' },
    { amount: 10000, type: 'income',  category: 'Freelance', date: '2026-01-15' },
    { amount: 20000, type: 'expense', category: 'Rent',      date: '2026-01-01' },
    { amount: 5000,  type: 'expense', category: 'Groceries', date: '2026-01-10' },
    { amount: 70000, type: 'income',  category: 'Salary',    date: '2026-02-01' },
    { amount: 18000, type: 'expense', category: 'Rent',      date: '2026-02-01' },
  ];

  for (const r of records) {
    await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(r);
  }
});

afterAll(() => closeDatabase());

describe('GET /api/dashboard/summary', () => {
  it('viewer can access the summary', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('total_income');
    expect(res.body.data).toHaveProperty('total_expenses');
    expect(res.body.data).toHaveProperty('net_balance');
    expect(res.body.data).toHaveProperty('total_records');
  });

  it('calculates correct totals', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    const { total_income, total_expenses, net_balance } = res.body.data;
    expect(total_income).toBe(160000);
    expect(total_expenses).toBe(43000);
    expect(net_balance).toBeCloseTo(total_income - total_expenses);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/dashboard/category-totals', () => {
  it('returns category-wise breakdown', async () => {
    const res = await request(app)
      .get('/api/dashboard/category-totals')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data[0]).toHaveProperty('category');
    expect(res.body.data[0]).toHaveProperty('total');
    expect(res.body.data[0]).toHaveProperty('count');
  });
});

describe('GET /api/dashboard/recent', () => {
  it('viewer can access recent activity', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('respects the limit query parameter', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent?limit=3')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(3);
  });
});

describe('GET /api/dashboard/trends/monthly', () => {
  it('analyst can access monthly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    if (res.body.data.length > 0) {
      expect(res.body.data[0]).toHaveProperty('month');
      expect(res.body.data[0]).toHaveProperty('income');
      expect(res.body.data[0]).toHaveProperty('expenses');
    }
  });

  it('viewer cannot access monthly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
  });

  it('admin can access monthly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/monthly')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });
});

describe('GET /api/dashboard/trends/weekly', () => {
  it('analyst can access weekly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/weekly')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
  });

  it('viewer cannot access weekly trends', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends/weekly')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
  });
});
