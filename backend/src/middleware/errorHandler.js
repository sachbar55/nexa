'use strict';

const logger = require('./logger');

/**
 * Global error-handling middleware.
 * Must be registered as the last middleware in Express.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // Validation errors from express-validator surface as 422
  if (err.type === 'validation') {
    return res.status(422).json({ error: 'Validation failed', details: err.details });
  }

  // Postgres unique-violation (code 23505)
  if (err.code === '23505') {
    return res.status(409).json({ error: 'Resource already exists', detail: err.detail });
  }

  // Postgres foreign-key violation (code 23503)
  if (err.code === '23503') {
    return res.status(422).json({ error: 'Referenced resource not found', detail: err.detail });
  }

  // JWT errors forwarded manually
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: err.message });
  }

  const status = err.status || err.statusCode || 500;

  logger.error(err.message, {
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    status,
  });

  const body = {
    error: status >= 500 ? 'Internal server error' : err.message,
  };

  if (process.env.NODE_ENV !== 'production' && err.stack) {
    body.stack = err.stack;
  }

  return res.status(status).json(body);
};

module.exports = errorHandler;
