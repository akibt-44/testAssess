// Express 4 does not forward rejected promises from async handlers to
// next() automatically — wrap every async route handler with this so
// thrown/rejected errors reach errorHandler.js instead of hanging the request.
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = { asyncHandler };
