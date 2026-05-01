'use strict';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-for-jest';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_hiraf';

const request = require('supertest');

// ─── Mock the DB module ───────────────────────────────────────────────────────
jest.mock('../src/models', () => ({
  findUserByEmail: jest.fn(),
  createUser: jest.fn(),
  createArtisan: jest.fn(),
  createClient: jest.fn(),
  findArtisanByUserId: jest.fn(),
  verifyCin: jest.fn(),
}));

// ─── Mock pg pool so database.js doesn't try to connect ──────────────────────
jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  on: jest.fn(),
}));

const db = require('../src/models');
const app = require('../src/server');

// ─── Helpers ─────────────────────────────────────────────────────────────────

const mockUser = (overrides = {}) => ({
  id: 'aaa11111-0000-0000-0000-000000000001',
  email: 'test@example.com',
  password_hash: '$2a$12$KPsQ6REvtG5ZQAopJPGYeOWajQfLtMIQlSFyqY0Z.bPa1ZVPDK4Gm', // "password123"
  nom: 'Benali',
  prenom: 'Yassine',
  role: 'client',
  phone: '+212600000001',
  created_at: new Date().toISOString(),
  ...overrides,
});

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should register a new client successfully', async () => {
    const user = mockUser();
    db.findUserByEmail.mockResolvedValueOnce({ rows: [] });
    db.createUser.mockResolvedValueOnce({ rows: [user] });
    db.createClient.mockResolvedValueOnce({ rows: [{ id: 'ccc33333-0000-0000-0000-000000000003', user_id: user.id }] });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        nom: 'Benali',
        prenom: 'Yassine',
        role: 'client',
        phone: '+212600000001',
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({ email: 'test@example.com', role: 'client' });
  });

  it('should register a new artisan successfully', async () => {
    const user = mockUser({ role: 'artisan' });
    db.findUserByEmail.mockResolvedValueOnce({ rows: [] });
    db.createUser.mockResolvedValueOnce({ rows: [user] });
    db.createArtisan.mockResolvedValueOnce({ rows: [{ id: 'bbb22222-0000-0000-0000-000000000002', user_id: user.id }] });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'artisan@example.com',
        password: 'password123',
        nom: 'Idrissi',
        prenom: 'Khalid',
        role: 'artisan',
        metier: 'Plombier',
        ville: 'Casablanca',
        tarif: 200,
      });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('artisan');
    expect(db.createArtisan).toHaveBeenCalledWith(
      expect.objectContaining({ metier: 'Plombier', ville: 'Casablanca' }),
    );
  });

  it('should return 409 when email is already taken', async () => {
    db.findUserByEmail.mockResolvedValueOnce({ rows: [mockUser()] });

    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@example.com',
        password: 'password123',
        nom: 'Benali',
        prenom: 'Yassine',
        role: 'client',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it('should return 422 when required fields are missing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad', password: '123' }); // short password, bad email, missing fields

    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('errors');
  });

  it('should return 422 when artisan is missing metier', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'artisan@example.com',
        password: 'password123',
        nom: 'Idrissi',
        prenom: 'Khalid',
        role: 'artisan',
        // missing metier and ville
      });

    expect(res.status).toBe(422);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => jest.clearAllMocks());

  it('should login with correct credentials', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('password123', 12);
    const user = mockUser({ password_hash: hash });

    db.findUserByEmail.mockResolvedValueOnce({ rows: [user] });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('test@example.com');
  });

  it('should return 401 for wrong password', async () => {
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('correctpassword', 12);
    const user = mockUser({ password_hash: hash });

    db.findUserByEmail.mockResolvedValueOnce({ rows: [user] });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid/i);
  });

  it('should return 401 for non-existent email', async () => {
    db.findUserByEmail.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });

    expect(res.status).toBe(401);
  });

  it('should return 422 for invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(422);
  });
});

describe('Auth middleware', () => {
  it('should return 401 when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/requests');
    expect(res.status).toBe(401);
  });

  it('should return 401 for a malformed token', async () => {
    const res = await request(app)
      .get('/api/requests')
      .set('Authorization', 'Bearer not.a.valid.token');
    expect(res.status).toBe(401);
  });
});
