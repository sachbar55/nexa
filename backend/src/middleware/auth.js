'use strict';

const jwt = require('jsonwebtoken');

/**
 * Middleware that validates the Authorization: Bearer <token> header.
 * Attaches the decoded payload to req.user on success.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

/**
 * Middleware factory that restricts access to specific roles.
 * Must be used after `authenticate`.
 *
 * @param {...string} roles - Allowed roles (e.g. 'admin', 'client', 'artisan')
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Forbidden – insufficient permissions' });
  }
  return next();
};

module.exports = { authenticate, authorize };
