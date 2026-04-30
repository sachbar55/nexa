'use strict';

const express = require('express');
const { query, validationResult } = require('express-validator');

const db = require('../models');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

// ─── Routes ──────────────────────────────────────────────────────────────────

/**
 * @route  GET /api/admin/anomalies
 * @desc   Get paginated list of detected anomalies with optional filters.
 * @access Private (admin)
 */
router.get(
  '/anomalies',
  [
    query('niveau').optional().isIn(['high', 'medium', 'low']),
    query('resolved').optional().isBoolean().toBoolean(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('offset').optional().isInt({ min: 0 }).toInt(),
  ],
  async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { niveau, resolved, limit = 20, offset = 0 } = req.query;

    try {
      const [anomaliesResult, countResult] = await Promise.all([
        db.getAnomalies({ niveau, resolved, limit, offset }),
        db.countAnomalies({ niveau, resolved }),
      ]);

      return res.json({
        data: anomaliesResult.rows,
        total: parseInt(countResult.rows[0].count, 10),
        limit,
        offset,
      });
    } catch (err) {
      return next(err);
    }
  },
);

/**
 * @route  GET /api/admin/dashboard/kpis
 * @desc   Get key performance indicators for the admin dashboard.
 *         Includes GMV, user counts, mission stats, avg rating and response rate.
 * @access Private (admin)
 */
router.get('/dashboard/kpis', async (req, res, next) => {
  try {
    const result = await db.getKpis();
    const kpis = result.rows[0];

    return res.json({
      users: {
        total: parseInt(kpis.total_users, 10),
        artisans: parseInt(kpis.total_artisans, 10),
        clients: parseInt(kpis.total_clients, 10),
        verified_artisans: parseInt(kpis.verified_artisans, 10),
      },
      requests: {
        total: parseInt(kpis.total_requests, 10),
        response_rate: parseFloat(parseFloat(kpis.response_rate || 0).toFixed(2)),
      },
      missions: {
        total: parseInt(kpis.total_missions, 10),
        completed: parseInt(kpis.completed_missions, 10),
      },
      finance: {
        gmv_total: parseFloat(kpis.gmv_total || 0),
      },
      quality: {
        avg_rating: parseFloat(parseFloat(kpis.avg_rating || 0).toFixed(2)),
        open_anomalies: parseInt(kpis.open_anomalies, 10),
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * @route  GET /api/admin/whitespace
 * @desc   Get unserved request locations (areas where demand exists but no matching artisans).
 *         Useful for identifying market expansion opportunities.
 * @access Private (admin)
 */
router.get('/whitespace', async (req, res, next) => {
  try {
    const result = await db.getWhitespace();
    return res.json({ data: result.rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
