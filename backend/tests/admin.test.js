'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-jest';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_hiraf';

const request = require('supertest');
const jwt = require('jsonwebtoken');

// ─── Mock the DB module ───────────────────────────────────────────────────────
jest.mock('../src/models', () => ({
  getKpis: jest.fn(),
  getAnomalies: jest.fn(),
  countAnomalies: jest.fn(),
  getWhitespace: jest.fn(),
}));

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  on: jest.fn(),
}));

const db = require('../src/models');
const app = require('../src/server');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ADMIN_ID = 'admin-0000-0000-0000-000000000001';

const adminToken = jwt.sign(
  { id: ADMIN_ID, email: 'admin@hiraf.ma', role: 'admin' },
  process.env.JWT_SECRET,
  { expiresIn: '1d' },
);

const clientToken = jwt.sign(
  { id: 'client-0000-0000-0000-000000000002', email: 'client@example.com', role: 'client' },
  process.env.JWT_SECRET,
  { expiresIn: '1d' },
);

const mockKpis = {
  total_users: '450',
  total_artisans: '200',
  total_clients: '250',
  total_requests: '800',
  total_missions: '600',
  completed_missions: '540',
  gmv_total: '1250000.00',
  avg_rating: '4.35',
  open_anomalies: '3',
  verified_artisans: '180',
  response_rate: '0.75',
};

const mockAnomalies = [
  {
    id: 'anomaly-0001',
    type: 'FAKE_REVIEW',
    niveau: 'high',
    mission_id: 'mission-0001',
    detail: 'Multiple 5-star reviews submitted from same IP',
    action: 'SUSPEND_ACCOUNT',
    date_detection: new Date().toISOString(),
    resolved: false,
  },
  {
    id: 'anomaly-0002',
    type: 'PRICE_INCONSISTENCY',
    niveau: 'medium',
    mission_id: 'mission-0002',
    detail: 'Final price 3x higher than quote',
    action: 'ALERT_ADMIN',
    date_detection: new Date().toISOString(),
    resolved: false,
  },
];

// ─── GET /api/admin/dashboard/kpis ───────────────────────────────────────────

describe('GET /api/admin/dashboard/kpis', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should return KPIs for admin user', async () => {
    db.getKpis.mockResolvedValueOnce({ rows: [mockKpis] });

    const res = await request(app)
      .get('/api/admin/dashboard/kpis')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.users).toMatchObject({
      total: 450,
      artisans: 200,
      clients: 250,
      verified_artisans: 180,
    });
    expect(res.body.finance.gmv_total).toBe(1250000);
    expect(res.body.quality.avg_rating).toBe('4.35');
    expect(res.body.missions.completed).toBe(540);
  });

  it('should return 403 for non-admin users', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard/kpis')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(403);
    expect(db.getKpis).not.toHaveBeenCalled();
  });

  it('should return 401 without authentication', async () => {
    const res = await request(app).get('/api/admin/dashboard/kpis');
    expect(res.status).toBe(401);
  });
});

// ─── GET /api/admin/anomalies ─────────────────────────────────────────────────

describe('GET /api/admin/anomalies', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should return paginated anomalies', async () => {
    db.getAnomalies.mockResolvedValueOnce({ rows: mockAnomalies });
    db.countAnomalies.mockResolvedValueOnce({ rows: [{ count: '2' }] });

    const res = await request(app)
      .get('/api/admin/anomalies')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.total).toBe(2);
    expect(res.body).toHaveProperty('limit', 20);
    expect(res.body).toHaveProperty('offset', 0);
  });

  it('should apply niveau filter', async () => {
    db.getAnomalies.mockResolvedValueOnce({ rows: [mockAnomalies[0]] });
    db.countAnomalies.mockResolvedValueOnce({ rows: [{ count: '1' }] });

    const res = await request(app)
      .get('/api/admin/anomalies?niveau=high')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(db.getAnomalies).toHaveBeenCalledWith(
      expect.objectContaining({ niveau: 'high' }),
    );
  });

  it('should apply resolved filter', async () => {
    db.getAnomalies.mockResolvedValueOnce({ rows: [] });
    db.countAnomalies.mockResolvedValueOnce({ rows: [{ count: '0' }] });

    await request(app)
      .get('/api/admin/anomalies?resolved=true')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(db.getAnomalies).toHaveBeenCalledWith(
      expect.objectContaining({ resolved: true }),
    );
  });

  it('should return 422 for invalid niveau', async () => {
    const res = await request(app)
      .get('/api/admin/anomalies?niveau=critical')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(422);
  });

  it('should return 403 for non-admin users', async () => {
    const res = await request(app)
      .get('/api/admin/anomalies')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(403);
  });
});

// ─── GET /api/admin/whitespace ────────────────────────────────────────────────

describe('GET /api/admin/whitespace', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should return whitespace data for admin', async () => {
    db.getWhitespace.mockResolvedValueOnce({
      rows: [
        { metier: 'Electricien', adresse: 'Agadir', nb_requests_non_served: '12' },
        { metier: 'Plombier', adresse: 'Oujda', nb_requests_non_served: '8' },
      ],
    });

    const res = await request(app)
      .get('/api/admin/whitespace')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].metier).toBe('Electricien');
  });

  it('should return 403 for non-admin users', async () => {
    const res = await request(app)
      .get('/api/admin/whitespace')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(403);
  });
});
