'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');

const db = require('../models');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─── Validation ──────────────────────────────────────────────────────────────

const createReviewValidation = [
  body('mission_id').isUUID().withMessage('mission_id must be a valid UUID'),
  body('destinataire_id').isUUID().withMessage('destinataire_id must be a valid UUID'),
  body('note').isInt({ min: 1, max: 5 }).withMessage('note must be between 1 and 5'),
  body('texte').optional().trim().isLength({ max: 2000 }).withMessage('texte max 2000 characters'),
];

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  POST /api/reviews
 * @desc   Submit a review after a completed mission.
 *         Both client and artisan may review each other; one review per author per mission.
 * @access Private (client or artisan)
 */
router.post(
  '/',
  authenticate,
  createReviewValidation,
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { mission_id, destinataire_id, note, texte } = req.body;

    try {
      // Mission must be completed
      const missionResult = await db.getMissionById(mission_id);
      if (!missionResult.rows.length) {
        return res.status(404).json({ error: 'Mission not found' });
      }

      const mission = missionResult.rows[0];
      if (mission.statut !== 'completed') {
        return res.status(409).json({ error: 'Reviews can only be submitted for completed missions' });
      }

      // Verify recipient exists
      const recipientResult = await db.findUserById(destinataire_id);
      if (!recipientResult.rows.length) {
        return res.status(404).json({ error: 'Recipient user not found' });
      }

      const review = await db.createReview({
        mission_id,
        auteur_id: req.user.id,
        destinataire_id,
        note,
        texte,
      });

      // Refresh artisan average rating if the recipient is an artisan
      const recipient = recipientResult.rows[0];
      if (recipient.role === 'artisan') {
        await db.refreshArtisanRating(destinataire_id);
      }

      return res.status(201).json(review.rows[0]);
    } catch (err) {
      // Unique constraint: author already reviewed this mission
      if (err.code === '23505') {
        return res.status(409).json({ error: 'You have already submitted a review for this mission' });
      }
      return next(err);
    }
  },
);

module.exports = router;
