'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');

const db = require('../models');

const router = express.Router();

// Multer config: store CIN uploads in memory (forward to S3 / local disk as needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Only JPG, PNG or PDF files are allowed'));
    }
    return cb(null, true);
  },
});

/**
 * Sign a JWT for the given user.
 * @param {{ id, email, role }} user
 * @returns {string} signed token
 */
const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' },
  );

// ─── Validation rules ────────────────────────────────────────────────────────

const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('nom').trim().notEmpty().withMessage('nom is required'),
  body('prenom').trim().notEmpty().withMessage('prenom is required'),
  body('role').isIn(['client', 'artisan']).withMessage('role must be client or artisan'),
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
  // artisan-specific
  body('metier').if(body('role').equals('artisan')).trim().notEmpty().withMessage('metier is required for artisans'),
  body('ville').if(body('role').equals('artisan')).trim().notEmpty().withMessage('ville is required for artisans'),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  POST /api/auth/register
 * @desc   Register a new client or artisan account.
 * @access Public
 */
router.post('/register', registerValidation, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { email, password, nom, prenom, role, phone, metier, ville, tarif } = req.body;

  try {
    // Check duplicate email
    const existing = await db.findUserByEmail(email);
    if (existing.rows.length) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 12);

    // Create base user
    const userResult = await db.createUser({ email, password_hash, nom, prenom, role, phone });
    const user = userResult.rows[0];

    // Create role-specific profile
    if (role === 'artisan') {
      await db.createArtisan({ user_id: user.id, metier, ville, tarif: tarif || null });
    } else {
      await db.createClient({ user_id: user.id, ville: ville || null });
    }

    const token = signToken(user);

    return res.status(201).json({
      token,
      user: { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * @route  POST /api/auth/login
 * @desc   Authenticate user and return JWT.
 * @access Public
 */
router.post('/login', loginValidation, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const result = await db.findUserByEmail(email);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user);

    return res.json({
      token,
      user: { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, role: user.role },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * @route  POST /api/auth/verify-cin
 * @desc   Upload artisan CIN document for identity verification.
 *         In production this would trigger a background verification workflow.
 * @access Private (artisan only)
 */
router.post(
  '/verify-cin',
  require('../middleware/auth').authenticate,
  require('../middleware/auth').authorize('artisan'),
  upload.single('cin'),
  async (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ error: 'CIN document file is required' });
    }

    try {
      // In production: upload req.file.buffer to S3 and store the key.
      // Here we store a placeholder reference.
      const cinKey = `cin/${req.user.id}/${Date.now()}_${req.file.originalname}`;

      const result = await db.verifyCin(req.user.id, cinKey);
      if (!result.rows.length) {
        return res.status(404).json({ error: 'Artisan profile not found' });
      }

      return res.json({
        message: 'CIN document submitted for verification',
        cin_document: cinKey,
        cin_verified: result.rows[0].cin_verified,
      });
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = router;
