'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');

const db = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// ─── Validation ──────────────────────────────────────────────────────────────

const createQuoteValidation = [
  body('request_id').isUUID().withMessage('request_id must be a valid UUID'),
  body('montant').isFloat({ min: 0 }).withMessage('montant must be a positive number'),
  body('delai').isInt({ min: 1 }).withMessage('delai must be a positive integer (days)'),
  body('message').optional().trim().isLength({ max: 1000 }),
];

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  POST /api/quotes
 * @desc   Submit a quote for a service request. Artisan only.
 * @access Private (artisan)
 */
router.post(
  '/',
  authenticate,
  authorize('artisan'),
  createQuoteValidation,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { request_id, montant, delai, message } = req.body;

    try {
      // Ensure artisan profile exists and CIN is verified
      const artisanResult = await db.findArtisanByUserId(req.user.id);
      if (!artisanResult.rows.length) {
        return res.status(404).json({ error: 'Artisan profile not found' });
      }

      const artisan = artisanResult.rows[0];
      if (!artisan.cin_verified) {
        return res.status(403).json({ error: 'CIN verification required before sending quotes' });
      }

      // Ensure request exists and is open
      const requestResult = await db.findRequestById(request_id);
      if (!requestResult.rows.length) {
        return res.status(404).json({ error: 'Request not found' });
      }

      const request = requestResult.rows[0];
      if (request.statut !== 'open' && request.statut !== 'quoted') {
        return res.status(409).json({ error: 'Request is no longer accepting quotes' });
      }

      const result = await db.createQuote({
        request_id,
        artisan_id: artisan.id,
        montant,
        delai,
        message,
      });

      // Move request to 'quoted' if still 'open'
      if (request.statut === 'open') {
        await db.updateRequestStatus(request_id, 'quoted');
      }

      return res.status(201).json(result.rows[0]);
    } catch (err) {
      // Unique constraint: artisan already quoted this request
      if (err.code === '23505') {
        return res.status(409).json({ error: 'You have already submitted a quote for this request' });
      }
      return next(err);
    }
  },
);

/**
 * @route  PATCH /api/quotes/:id
 * @desc   Update quote status (accept/reject by client, or retract by artisan).
 * @access Private (client or artisan)
 */
router.patch(
  '/:id',
  authenticate,
  [
    body('statut').isIn(['accepted', 'rejected']).withMessage('statut must be accepted or rejected'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { statut } = req.body;

    try {
      const quoteResult = await db.findQuoteById(req.params.id);
      if (!quoteResult.rows.length) {
        return res.status(404).json({ error: 'Quote not found' });
      }

      const quote = quoteResult.rows[0];

      if (quote.statut !== 'pending') {
        return res.status(409).json({ error: `Quote is already ${quote.statut}` });
      }

      // Only the client who owns the request may accept/reject
      if (req.user.role === 'client') {
        const requestResult = await db.findRequestById(quote.request_id);
        const request = requestResult.rows[0];
        const clientResult = await db.findClientByUserId(req.user.id);

        if (!clientResult.rows.length || clientResult.rows[0].id !== request.client_id) {
          return res.status(403).json({ error: 'Forbidden' });
        }
      } else if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const result = await db.updateQuoteStatus(req.params.id, statut);
      return res.json(result.rows[0]);
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = router;
