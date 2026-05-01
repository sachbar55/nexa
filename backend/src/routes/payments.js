'use strict';

const express = require('express');
const { body, validationResult } = require('express-validator');

const db = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  POST /api/payments/escrow
 * @desc   Block funds in escrow for a mission. Client only.
 *         In production this would call a payment gateway (CMI, Stripe, etc.).
 * @access Private (client)
 */
router.post(
  '/escrow',
  authenticate,
  authorize('client'),
  [
    body('mission_id').isUUID().withMessage('mission_id must be a valid UUID'),
    body('montant').isFloat({ min: 1 }).withMessage('montant must be a positive number'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { mission_id, montant } = req.body;

    try {
      const missionResult = await db.getMissionById(mission_id);
      if (!missionResult.rows.length) {
        return res.status(404).json({ error: 'Mission not found' });
      }

      const mission = missionResult.rows[0];

      // Verify the client owns the mission
      const clientResult = await db.findClientByUserId(req.user.id);
      if (!clientResult.rows.length) {
        return res.status(404).json({ error: 'Client profile not found' });
      }

      // Check no escrow already exists
      const existingEscrow = await db.findEscrowByMissionId(mission_id);
      if (existingEscrow.rows.length) {
        return res.status(409).json({ error: 'Escrow already exists for this mission' });
      }

      if (!['pending', 'in_progress'].includes(mission.statut)) {
        return res.status(409).json({ error: 'Escrow can only be created for pending or in-progress missions' });
      }

      const escrow = await db.createEscrow({ mission_id, montant_bloque: montant });

      // Transition mission to in_progress once funds are held
      await db.updateMission(mission_id, { statut: 'in_progress', date_debut: new Date().toISOString() });

      return res.status(201).json({
        escrow: escrow.rows[0],
        message: 'Funds held in escrow. Mission is now in progress.',
      });
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * @route  POST /api/payments/release
 * @desc   Release escrow funds to the artisan after mission validation.
 * @access Private (client or admin)
 */
router.post(
  '/release',
  authenticate,
  authorize('client', 'admin'),
  [
    body('mission_id').isUUID().withMessage('mission_id must be a valid UUID'),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { mission_id } = req.body;

    try {
      const missionResult = await db.getMissionById(mission_id);
      if (!missionResult.rows.length) {
        return res.status(404).json({ error: 'Mission not found' });
      }

      const mission = missionResult.rows[0];

      if (mission.statut !== 'completed') {
        return res.status(409).json({ error: 'Mission must be completed before releasing payment' });
      }

      const escrowResult = await db.findEscrowByMissionId(mission_id);
      if (!escrowResult.rows.length) {
        return res.status(404).json({ error: 'No escrow found for this mission' });
      }

      const escrow = escrowResult.rows[0];
      if (escrow.statut !== 'held') {
        return res.status(409).json({ error: `Payment already ${escrow.statut}` });
      }

      const updated = await db.updateEscrowStatus(mission_id, 'released');

      return res.json({
        escrow: updated.rows[0],
        message: 'Payment released to artisan',
      });
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * @route  GET /api/payments/:mission_id
 * @desc   Get payment / escrow status for a mission.
 * @access Private
 */
router.get('/:mission_id', authenticate, async (req, res, next) => {
  try {
    const missionResult = await db.getMissionById(req.params.mission_id);
    if (!missionResult.rows.length) {
      return res.status(404).json({ error: 'Mission not found' });
    }

    const escrowResult = await db.findEscrowByMissionId(req.params.mission_id);

    return res.json({
      mission_id: req.params.mission_id,
      mission_statut: missionResult.rows[0].statut,
      escrow: escrowResult.rows[0] || null,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
