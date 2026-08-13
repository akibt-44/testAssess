const logger = require('../utils/logger');

// Centralized error handler — keeps stack traces out of API responses while
// still logging them server-side for diagnosis.
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const status = err.status || 500;

  logger.error({ err, path: req.path, method: req.method }, 'Request failed');

  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { errorHandler };
