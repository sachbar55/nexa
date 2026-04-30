'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');

const db = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  POST /api/missions/:id/accept
 * @desc   Accept a quote and create a mission.
 *         The quote must be in 'pending' status and belong to a request owned by the client.
 * @access Private (client)
 */
router.post(
  '/:id/accept',
  authenticate,
  authorize('client'),
  async (req, res, next) => {
    const quoteId = req.params.id;

    try {
      const quoteResult = await db.findQuoteById(quoteId);
      if (!quoteResult.rows.length) {
        return res.status(404).json({ error: 'Quote not found' });
      }

      const quote = quoteResult.rows[0];

      if (quote.statut !== 'pending') {
        return res.status(409).json({ error: `Quote is already ${quote.statut}` });
      }

      // Verify the client owns the underlying request
      const requestResult = await db.findRequestById(quote.request_id);
      const request = requestResult.rows[0];

      const clientResult = await db.findClientByUserId(req.user.id);
      if (!clientResult.rows.length || clientResult.rows[0].id !== request.client_id) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      // Accept this quote and reject all competing quotes
      await db.updateQuoteStatus(quoteId, 'accepted');
      await db.rejectOtherQuotes(quote.request_id, quoteId);

      // Advance the request to 'assigned'
      await db.updateRequestStatus(quote.request_id, 'assigned');

      // Create mission
      const missionResult = await db.createMission({
        quote_id: quoteId,
        montant_final: quote.montant,
      });

      return res.status(201).json(missionResult.rows[0]);
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * @route  GET /api/missions/:id
 * @desc   Get full details for a mission including parties, escrow and photos.
 * @access Private
 */
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const result = await db.getMissionById(req.params.id);
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Mission not found' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

/**
 * @route  PATCH /api/missions/:id/complete
 * @desc   Mark a mission as complete. Updates request status and artisan metrics.
 * @access Private (artisan or client)
 */
router.patch(
  '/:id/complete',
  authenticate,
  [
    body('photos_chantier').optional().isArray(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    try {
      const missionResult = await db.getMissionById(req.params.id);
      if (!missionResult.rows.length) {
        return res.status(404).json({ error: 'Mission not found' });
      }

      const mission = missionResult.rows[0];

      if (mission.statut === 'completed') {
        return res.status(409).json({ error: 'Mission is already completed' });
      }

      if (mission.statut === 'disputed') {
        return res.status(409).json({ error: 'Mission is disputed and cannot be completed directly' });
      }

      // Only the artisan assigned to the mission or an admin may mark it complete
      const isAdmin = req.user.role === 'admin';
      const isArtisan =
        req.user.role === 'artisan' &&
        (await db.findArtisanByUserId(req.user.id)).rows[0]?.id === mission.artisan_id;

      if (!isAdmin && !isArtisan) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const updates = {
        statut: 'completed',
        date_fin: new Date().toISOString(),
      };

      if (req.body.photos_chantier) {
        updates.photos_chantier = req.body.photos_chantier;
      }

      const updated = await db.updateMission(req.params.id, updates);

      // Update request to completed
      await db.updateRequestStatus(mission.request_id, 'completed');

      // Increment artisan mission count
      await db.incrementArtisanMissions(mission.artisan_id);

      return res.json(updated.rows[0]);
    } catch (err) {
      return next(err);
    }
  },
);

module.exports = router;
