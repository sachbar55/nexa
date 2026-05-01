'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-jest';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_hiraf';

const request = require('supertest');
const jwt = require('jsonwebtoken');

// ─── Mock the DB module ───────────────────────────────────────────────────────
jest.mock('../src/models', () => ({
  findClientByUserId: jest.fn(),
  findArtisanByUserId: jest.fn(),
  createRequest: jest.fn(),
  getRequests: jest.fn(),
  findRequestById: jest.fn(),
  getQuotesByRequestId: jest.fn(),
}));

jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  on: jest.fn(),
}));

const db = require('../src/models');
const app = require('../src/server');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const CLIENT_ID = 'aaa11111-0000-0000-0000-000000000001';
const ARTISAN_ID = 'bbb22222-0000-0000-0000-000000000002';
const REQUEST_ID = 'ccc33333-0000-0000-0000-000000000003';
const ARTISAN_PROFILE_ID = 'ddd44444-0000-0000-0000-000000000004';

const clientToken = jwt.sign(
  { id: CLIENT_ID, email: 'client@example.com', role: 'client' },
  process.env.JWT_SECRET,
  { expiresIn: '1d' },
);

const artisanToken = jwt.sign(
  { id: ARTISAN_ID, email: 'artisan@example.com', role: 'artisan' },
  process.env.JWT_SECRET,
  { expiresIn: '1d' },
);

const mockRequest = (overrides = {}) => ({
  id: REQUEST_ID,
  client_id: 'profile-client-id',
  metier: 'Plombier',
  description: 'J\'ai une fuite d\'eau dans ma salle de bain',
  localisation_gps: { lat: 33.5731, lng: -7.5898, adresse: 'Casablanca' },
  budget: 500,
  urgence: false,
  photos: null,
  statut: 'open',
  created_at: new Date().toISOString(),
  nom: 'Benali',
  prenom: 'Yassine',
  ...overrides,
});

// ─── POST /api/requests ───────────────────────────────────────────────────────

describe('POST /api/requests', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should create a request as a client', async () => {
    db.findClientByUserId.mockResolvedValueOnce({
      rows: [{ id: 'profile-client-id', user_id: CLIENT_ID }],
    });
    db.createRequest.mockResolvedValueOnce({ rows: [mockRequest()] });

    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        metier: 'Plombier',
        description: 'J\'ai une fuite d\'eau dans ma salle de bain',
        localisation_gps: { lat: 33.5731, lng: -7.5898, adresse: 'Casablanca' },
        budget: 500,
      });

    expect(res.status).toBe(201);
    expect(res.body.metier).toBe('Plombier');
    expect(db.createRequest).toHaveBeenCalledTimes(1);
  });

  it('should return 403 when an artisan tries to create a request', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({
        metier: 'Plombier',
        description: 'Fuite d\'eau dans la cuisine depuis 3 jours',
        budget: 300,
      });

    expect(res.status).toBe(403);
  });

  it('should return 422 when description is too short', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ metier: 'Plombier', description: 'Court' });

    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('errors');
  });

  it('should return 422 when metier is missing', async () => {
    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ description: 'Fuite d\'eau dans la cuisine depuis 3 jours' });

    expect(res.status).toBe(422);
  });

  it('should return 404 when client profile does not exist', async () => {
    db.findClientByUserId.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        metier: 'Electricien',
        description: 'Installation de prises supplémentaires dans le salon',
      });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/client profile/i);
  });
});

// ─── GET /api/requests ────────────────────────────────────────────────────────

describe('GET /api/requests', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should return a list of requests', async () => {
    db.getRequests.mockResolvedValueOnce({ rows: [mockRequest(), mockRequest({ id: 'other-id' })] });

    const res = await request(app)
      .get('/api/requests')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body).toHaveProperty('count', 2);
  });

  it('should pass filters to the DB query', async () => {
    db.getRequests.mockResolvedValueOnce({ rows: [mockRequest()] });

    await request(app)
      .get('/api/requests?metier=Plombier&statut=open&limit=10&offset=0')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(db.getRequests).toHaveBeenCalledWith(
      expect.objectContaining({ metier: 'Plombier', statut: 'open', limit: 10, offset: 0 }),
    );
  });
});

// ─── GET /api/requests/:id ────────────────────────────────────────────────────

describe('GET /api/requests/:id', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should return a single request', async () => {
    db.findRequestById.mockResolvedValueOnce({ rows: [mockRequest()] });

    const res = await request(app)
      .get(`/api/requests/${REQUEST_ID}`)
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(REQUEST_ID);
  });

  it('should return 404 for unknown id', async () => {
    db.findRequestById.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get('/api/requests/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(404);
  });
});

// ─── GET /api/requests/:id/quotes ────────────────────────────────────────────

describe('GET /api/requests/:id/quotes', () => {
  beforeEach(() => jest.clearAllMocks());

  const mockQuote = {
    id: 'quote-id-001',
    request_id: REQUEST_ID,
    artisan_id: ARTISAN_PROFILE_ID,
    montant: 400,
    delai: 2,
    message: 'Je peux intervenir demain',
    statut: 'pending',
    nom: 'Idrissi',
    prenom: 'Khalid',
    metier: 'Plombier',
    note_moyenne: '4.80',
    nb_missions: 15,
  };

  it('should return quotes for a request when client owns it', async () => {
    db.findRequestById.mockResolvedValueOnce({
      rows: [mockRequest({ client_id: 'profile-client-id' })],
    });
    db.findClientByUserId.mockResolvedValueOnce({
      rows: [{ id: 'profile-client-id', user_id: CLIENT_ID }],
    });
    db.getQuotesByRequestId.mockResolvedValueOnce({ rows: [mockQuote] });

    const res = await request(app)
      .get(`/api/requests/${REQUEST_ID}/quotes`)
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].montant).toBe(400);
  });

  it('should return 404 when request does not exist', async () => {
    db.findRequestById.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get('/api/requests/nonexistent-id/quotes')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(404);
  });

  it('should only show artisan their own quote', async () => {
    db.findRequestById.mockResolvedValueOnce({
      rows: [mockRequest({ client_id: 'profile-client-id' })],
    });
    db.findArtisanByUserId.mockResolvedValueOnce({
      rows: [{ id: ARTISAN_PROFILE_ID, user_id: ARTISAN_ID }],
    });
    db.getQuotesByRequestId.mockResolvedValueOnce({
      rows: [
        { ...mockQuote, artisan_id: ARTISAN_PROFILE_ID },
        { ...mockQuote, id: 'other-quote', artisan_id: 'other-artisan-id' },
      ],
    });

    const res = await request(app)
      .get(`/api/requests/${REQUEST_ID}/quotes`)
      .set('Authorization', `Bearer ${artisanToken}`);

    expect(res.status).toBe(200);
    // Artisan only sees their own quote
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].artisan_id).toBe(ARTISAN_PROFILE_ID);
  });
});
