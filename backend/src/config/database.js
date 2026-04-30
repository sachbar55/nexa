'use strict';

const { Pool } = require('pg');

/**
 * PostgreSQL connection pool.
 * Re-uses a single pool instance across the application.
 */
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  const logger = require('../middleware/logger');
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
});

module.exports = pool;
