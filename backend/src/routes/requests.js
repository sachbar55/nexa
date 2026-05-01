'use strict';

const express = require('express');
const { body, query, validationResult } = require('express-validator');

const db = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// ─── Validation ──────────────────────────────────────────────────────────────

const createRequestValidation = [
  body('metier').trim().notEmpty().withMessage('metier is required'),
  body('description').trim().isLength({ min: 10 }).withMessage('description must be at least 10 characters'),
  body('budget').optional().isFloat({ min: 0 }).withMessage('budget must be a positive number'),
  body('urgence').optional().isBoolean().withMessage('urgence must be a boolean'),
  body('localisation_gps').optional().isObject().withMessage('localisation_gps must be an object'),
  body('localisation_gps.lat').optional().isFloat({ min: -90, max: 90 }),
  body('localisation_gps.lng').optional().isFloat({ min: -180, max: 180 }),
];

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  POST /api/requests
 * @desc   Create a new service request. Client only.
 * @access Private (client)
 */
router.post(
  '/',
  authenticate,
  authorize('client'),
  createRequestValidation,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { metier, description, localisation_gps, budget, urgence, photos } = req.body;

    try {
      const clientResult = await db.findClientByUserId(req.user.id);
      if (!clientResult.rows.length) {
        return res.status(404).json({ error: 'Client profile not found' });
      }

      const client = clientResult.rows[0];
      const result = await db.createRequest({
        client_id: client.id,
        metier,
        description,
        localisation_gps: localisation_gps || null,
        budget: budget || null,
        urgence: urgence || false,
        photos: photos || null,
      });

      return res.status(201).json(result.rows[0]);
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * @route  GET /api/requests
 * @desc   List requests with optional filters (metier, ville, statut).
 * @access Private
 */
router.get(
  '/',
  authenticate,
  [
    query('metier').optional().trim(),
    query('ville').optional().trim(),
    query('statut').optional().isIn(['open', 'quoted', 'assigned', 'completed']),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { metier, ville, statut, limit = 20, offset = 0 } = req.query;

    try {
      const result = await db.getRequests({ metier, ville, statut, limit, offset });
      return res.json({ data: result.rows, count: result.rows.length });
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * @route  GET /api/requests/:id
 * @desc   Get a single request by ID.
 * @access Private
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await db.findRequestById(req.params.id);
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Request not found' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

/**
 * @route  GET /api/requests/:id/quotes
 * @desc   Get all quotes submitted for a specific request.
 *         Only the owning client or admin can see all quotes;
 *         artisans only see their own quote.
 * @access Private
 */
router.get('/:id/quotes', authenticate, async (req, res, next) => {
  try {
    const requestResult = await db.findRequestById(req.params.id);
    if (!requestResult.rows.length) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const request = requestResult.rows[0];

    // Enforce visibility: admin sees all, client owner sees all,
    // artisans only see their own quote
    let quotes = (await db.getQuotesByRequestId(req.params.id)).rows;

    if (req.user.role === 'artisan') {
      const artisanResult = await db.findArtisanByUserId(req.user.id);
      if (artisanResult.rows.length) {
        const artisanId = artisanResult.rows[0].id;
        quotes = quotes.filter((q) => q.artisan_id === artisanId);
      } else {
        quotes = [];
      }
    } else if (req.user.role === 'client') {
      // Verify the client owns this request
      const clientResult = await db.findClientByUserId(req.user.id);
      if (!clientResult.rows.length || clientResult.rows[0].id !== request.client_id) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    return res.json({ data: quotes });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
