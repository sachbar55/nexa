'use strict';

const pool = require('../config/database');

// ─── USERS ──────────────────────────────────────────────────────────────────

/**
 * Create a new user row.
 * @param {{ email, password_hash, nom, prenom, role, phone }} data
 */
const createUser = (data) =>
  pool.query(
    `INSERT INTO users (email, password_hash, nom, prenom, role, phone)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, email, nom, prenom, role, phone, created_at`,
    [data.email, data.password_hash, data.nom, data.prenom, data.role, data.phone || null],
  );

/**
 * Find a user by email.
 * @param {string} email
 */
const findUserByEmail = (email) =>
  pool.query('SELECT * FROM users WHERE email = $1 LIMIT 1', [email]);

/**
 * Find a user by ID.
 * @param {string} id
 */
const findUserById = (id) =>
  pool.query('SELECT id, email, nom, prenom, role, phone, created_at FROM users WHERE id = $1', [id]);

// ─── ARTISANS ────────────────────────────────────────────────────────────────

/**
 * Create artisan profile.
 * @param {{ user_id, metier, ville, tarif }} data
 */
const createArtisan = (data) =>
  pool.query(
    `INSERT INTO artisans (user_id, metier, ville, tarif)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [data.user_id, data.metier, data.ville, data.tarif || null],
  );

/**
 * Find artisan by user_id.
 * @param {string} userId
 */
const findArtisanByUserId = (userId) =>
  pool.query('SELECT * FROM artisans WHERE user_id = $1 LIMIT 1', [userId]);

/**
 * Find artisan by artisan primary key.
 * @param {string} id
 */
const findArtisanById = (id) =>
  pool.query('SELECT * FROM artisans WHERE id = $1 LIMIT 1', [id]);

/**
 * Mark artisan CIN as verified and store the document key.
 * @param {string} userId
 * @param {string} cinDocument - S3 key or path
 */
const verifyCin = (userId, cinDocument) =>
  pool.query(
    `UPDATE artisans SET cin_verified = TRUE, cin_document = $2
     WHERE user_id = $1
     RETURNING *`,
    [userId, cinDocument],
  );

// ─── CLIENTS ─────────────────────────────────────────────────────────────────

/**
 * Create client profile.
 * @param {{ user_id, ville }} data
 */
const createClient = (data) =>
  pool.query(
    `INSERT INTO clients (user_id, ville)
     VALUES ($1, $2)
     RETURNING *`,
    [data.user_id, data.ville || null],
  );

/**
 * Find client by user_id.
 * @param {string} userId
 */
const findClientByUserId = (userId) =>
  pool.query('SELECT * FROM clients WHERE user_id = $1 LIMIT 1', [userId]);

// ─── REQUESTS ────────────────────────────────────────────────────────────────

/**
 * Create a service request.
 * @param {{ client_id, metier, description, localisation_gps, budget, urgence, photos }} data
 */
const createRequest = (data) =>
  pool.query(
    `INSERT INTO requests (client_id, metier, description, localisation_gps, budget, urgence, photos)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      data.client_id,
      data.metier,
      data.description,
      data.localisation_gps ? JSON.stringify(data.localisation_gps) : null,
      data.budget || null,
      data.urgence || false,
      data.photos || null,
    ],
  );

/**
 * Get paginated list of requests with optional filters.
 * @param {{ metier?, ville?, statut?, limit, offset }} filters
 */
const getRequests = ({ metier, ville, statut, limit = 20, offset = 0 }) => {
  const conditions = [];
  const params = [];

  if (metier) {
    params.push(`%${metier}%`);
    conditions.push(`r.metier ILIKE $${params.length}`);
  }
  if (statut) {
    params.push(statut);
    conditions.push(`r.statut = $${params.length}`);
  }
  if (ville) {
    params.push(`%${ville}%`);
    conditions.push(`r.localisation_gps->>'adresse' ILIKE $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  params.push(limit, offset);
  const query = `
    SELECT r.*, u.nom, u.prenom
    FROM requests r
    JOIN clients c ON c.id = r.client_id
    JOIN users u ON u.id = c.user_id
    ${where}
    ORDER BY r.created_at DESC
    LIMIT $${params.length - 1} OFFSET $${params.length}
  `;
  return pool.query(query, params);
};

/**
 * Find a single request by ID.
 * @param {string} id
 */
const findRequestById = (id) =>
  pool.query(
    `SELECT r.*, u.nom, u.prenom
     FROM requests r
     JOIN clients c ON c.id = r.client_id
     JOIN users u ON u.id = c.user_id
     WHERE r.id = $1`,
    [id],
  );

/**
 * Update request status.
 * @param {string} id
 * @param {string} statut
 */
const updateRequestStatus = (id, statut) =>
  pool.query('UPDATE requests SET statut = $2 WHERE id = $1 RETURNING *', [id, statut]);

// ─── QUOTES ──────────────────────────────────────────────────────────────────

/**
 * Create a quote for a request.
 * @param {{ request_id, artisan_id, montant, delai, message }} data
 */
const createQuote = (data) =>
  pool.query(
    `INSERT INTO quotes (request_id, artisan_id, montant, delai, message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.request_id, data.artisan_id, data.montant, data.delai, data.message || null],
  );

/**
 * Get all quotes for a request.
 * @param {string} requestId
 */
const getQuotesByRequestId = (requestId) =>
  pool.query(
    `SELECT q.*, u.nom, u.prenom, a.metier, a.note_moyenne, a.nb_missions
     FROM quotes q
     JOIN artisans a ON a.id = q.artisan_id
     JOIN users u ON u.id = a.user_id
     WHERE q.request_id = $1
     ORDER BY q.created_at ASC`,
    [requestId],
  );

/**
 * Find a quote by ID.
 * @param {string} id
 */
const findQuoteById = (id) =>
  pool.query('SELECT * FROM quotes WHERE id = $1 LIMIT 1', [id]);

/**
 * Update quote status.
 * @param {string} id
 * @param {string} statut
 */
const updateQuoteStatus = (id, statut) =>
  pool.query('UPDATE quotes SET statut = $2 WHERE id = $1 RETURNING *', [id, statut]);

/**
 * Reject all other pending quotes for the same request.
 * Called when one quote is accepted.
 * @param {string} requestId
 * @param {string} acceptedQuoteId
 */
const rejectOtherQuotes = (requestId, acceptedQuoteId) =>
  pool.query(
    `UPDATE quotes SET statut = 'rejected'
     WHERE request_id = $1 AND id <> $2 AND statut = 'pending'`,
    [requestId, acceptedQuoteId],
  );

// ─── MISSIONS ────────────────────────────────────────────────────────────────

/**
 * Create a mission from an accepted quote.
 * @param {{ quote_id, montant_final }} data
 */
const createMission = (data) =>
  pool.query(
    `INSERT INTO missions (quote_id, montant_final)
     VALUES ($1, $2)
     RETURNING *`,
    [data.quote_id, data.montant_final],
  );

/**
 * Get full mission details with related quote, request and parties.
 * @param {string} id
 */
const getMissionById = (id) =>
  pool.query(
    `SELECT
       m.*,
       q.montant       AS quote_montant,
       q.delai,
       q.message       AS quote_message,
       r.id            AS request_id,
       r.metier,
       r.description,
       r.localisation_gps,
       uc.nom          AS client_nom,
       uc.prenom       AS client_prenom,
       ua.nom          AS artisan_nom,
       ua.prenom       AS artisan_prenom,
       a.id            AS artisan_id,
       a.note_moyenne,
       e.statut        AS escrow_statut,
       e.montant_bloque
     FROM missions m
     JOIN quotes q ON q.id = m.quote_id
     JOIN requests r ON r.id = q.request_id
     JOIN clients c ON c.id = r.client_id
     JOIN users uc ON uc.id = c.user_id
     JOIN artisans a ON a.id = q.artisan_id
     JOIN users ua ON ua.id = a.user_id
     LEFT JOIN escrows e ON e.mission_id = m.id
     WHERE m.id = $1`,
    [id],
  );

/**
 * Update mission status (and optionally date_debut / date_fin).
 * @param {string} id
 * @param {object} updates - { statut, date_debut?, date_fin? }
 */
const updateMission = (id, updates) => {
  const fields = [];
  const params = [];

  if (updates.statut) {
    params.push(updates.statut);
    fields.push(`statut = $${params.length}`);
  }
  if (updates.date_debut) {
    params.push(updates.date_debut);
    fields.push(`date_debut = $${params.length}`);
  }
  if (updates.date_fin) {
    params.push(updates.date_fin);
    fields.push(`date_fin = $${params.length}`);
  }
  if (updates.photos_chantier) {
    params.push(updates.photos_chantier);
    fields.push(`photos_chantier = $${params.length}`);
  }

  if (!fields.length) return Promise.resolve({ rows: [] });

  params.push(id);
  return pool.query(
    `UPDATE missions SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING *`,
    params,
  );
};

/**
 * Increment artisan nb_missions counter after mission completion.
 * @param {string} artisanId
 */
const incrementArtisanMissions = (artisanId) =>
  pool.query('UPDATE artisans SET nb_missions = nb_missions + 1 WHERE id = $1', [artisanId]);

// ─── ESCROWS ─────────────────────────────────────────────────────────────────

/**
 * Create an escrow record.
 * @param {{ mission_id, montant_bloque }} data
 */
const createEscrow = (data) =>
  pool.query(
    `INSERT INTO escrows (mission_id, montant_bloque)
     VALUES ($1, $2)
     RETURNING *`,
    [data.mission_id, data.montant_bloque],
  );

/**
 * Find escrow by mission_id.
 * @param {string} missionId
 */
const findEscrowByMissionId = (missionId) =>
  pool.query('SELECT * FROM escrows WHERE mission_id = $1 LIMIT 1', [missionId]);

/**
 * Release or refund an escrow.
 * @param {string} missionId
 * @param {'released'|'refunded'} statut
 */
const updateEscrowStatus = (missionId, statut) =>
  pool.query(
    `UPDATE escrows
     SET statut = $2, date_liberation = NOW()
     WHERE mission_id = $1
     RETURNING *`,
    [missionId, statut],
  );

// ─── REVIEWS ─────────────────────────────────────────────────────────────────

/**
 * Create a review.
 * @param {{ mission_id, auteur_id, destinataire_id, note, texte }} data
 */
const createReview = (data) =>
  pool.query(
    `INSERT INTO reviews (mission_id, auteur_id, destinataire_id, note, texte)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.mission_id, data.auteur_id, data.destinataire_id, data.note, data.texte || null],
  );

/**
 * Recalculate and update artisan average rating.
 * @param {string} artisanUserId
 */
const refreshArtisanRating = (artisanUserId) =>
  pool.query(
    `UPDATE artisans
     SET note_moyenne = (
       SELECT COALESCE(AVG(r.note), 0)
       FROM reviews r
       WHERE r.destinataire_id = $1 AND r.valide = TRUE
     )
     WHERE user_id = $1`,
    [artisanUserId],
  );

// ─── ANOMALIES ───────────────────────────────────────────────────────────────

/**
 * Get paginated anomalies with optional level filter.
 * @param {{ niveau?, resolved?, limit, offset }} options
 */
const getAnomalies = ({ niveau, resolved, limit = 20, offset = 0 }) => {
  const conditions = [];
  const params = [];

  if (niveau) {
    params.push(niveau);
    conditions.push(`niveau = $${params.length}`);
  }
  if (resolved !== undefined) {
    params.push(resolved);
    conditions.push(`resolved = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit, offset);

  return pool.query(
    `SELECT * FROM anomalies ${where} ORDER BY date_detection DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
};

/**
 * Count anomalies with optional filters.
 * @param {{ niveau?, resolved? }} options
 */
const countAnomalies = ({ niveau, resolved } = {}) => {
  const conditions = [];
  const params = [];

  if (niveau) {
    params.push(niveau);
    conditions.push(`niveau = $${params.length}`);
  }
  if (resolved !== undefined) {
    params.push(resolved);
    conditions.push(`resolved = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return pool.query(`SELECT COUNT(*) FROM anomalies ${where}`, params);
};

/**
 * Insert an anomaly record.
 * @param {{ type, niveau, mission_id?, detail, action }} data
 */
const createAnomaly = (data) =>
  pool.query(
    `INSERT INTO anomalies (type, niveau, mission_id, detail, action)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.type, data.niveau, data.mission_id || null, data.detail || null, data.action || null],
  );

// ─── ADMIN KPIs ──────────────────────────────────────────────────────────────

/**
 * Fetch platform KPI metrics for the admin dashboard.
 */
const getKpis = () =>
  pool.query(`
    SELECT
      (SELECT COUNT(*) FROM users)                                      AS total_users,
      (SELECT COUNT(*) FROM users WHERE role = 'artisan')               AS total_artisans,
      (SELECT COUNT(*) FROM users WHERE role = 'client')                AS total_clients,
      (SELECT COUNT(*) FROM requests)                                   AS total_requests,
      (SELECT COUNT(*) FROM missions)                                   AS total_missions,
      (SELECT COUNT(*) FROM missions WHERE statut = 'completed')        AS completed_missions,
      (SELECT COALESCE(SUM(montant_bloque), 0) FROM escrows)            AS gmv_total,
      (SELECT COALESCE(AVG(note), 0) FROM reviews WHERE valide = TRUE)  AS avg_rating,
      (SELECT COUNT(*) FROM anomalies WHERE resolved = FALSE)           AS open_anomalies,
      (SELECT COUNT(*) FROM artisans WHERE cin_verified = TRUE)         AS verified_artisans,
      (SELECT COALESCE(
         COUNT(*) FILTER (WHERE statut <> 'open')::FLOAT /
         NULLIF(COUNT(*), 0), 0
       ) FROM requests)                                                 AS response_rate
  `);

/**
 * Get locations without artisan coverage (whitespace analysis).
 * Returns cities/regions that have requests but no artisans in that metier.
 */
const getWhitespace = () =>
  pool.query(`
    SELECT
      r.metier,
      r.localisation_gps->>'adresse' AS adresse,
      COUNT(*) AS nb_requests_non_served
    FROM requests r
    WHERE r.statut = 'open'
      AND NOT EXISTS (
        SELECT 1 FROM artisans a
        WHERE a.metier ILIKE r.metier
          AND a.disponibilite = TRUE
          AND a.cin_verified = TRUE
      )
    GROUP BY r.metier, r.localisation_gps->>'adresse'
    ORDER BY nb_requests_non_served DESC
    LIMIT 50
  `);

module.exports = {
  // users
  createUser,
  findUserByEmail,
  findUserById,
  // artisans
  createArtisan,
  findArtisanByUserId,
  findArtisanById,
  verifyCin,
  incrementArtisanMissions,
  refreshArtisanRating,
  // clients
  createClient,
  findClientByUserId,
  // requests
  createRequest,
  getRequests,
  findRequestById,
  updateRequestStatus,
  // quotes
  createQuote,
  getQuotesByRequestId,
  findQuoteById,
  updateQuoteStatus,
  rejectOtherQuotes,
  // missions
  createMission,
  getMissionById,
  updateMission,
  // escrows
  createEscrow,
  findEscrowByMissionId,
  updateEscrowStatus,
  // reviews
  createReview,
  // anomalies
  getAnomalies,
  countAnomalies,
  createAnomaly,
  // admin
  getKpis,
  getWhitespace,
};
