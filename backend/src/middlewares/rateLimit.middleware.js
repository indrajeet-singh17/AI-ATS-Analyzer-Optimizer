const { rateLimit } = require('express-rate-limit');
const AppError = require('../errors/AppError');

function limit(windowMs, max) {
  return rateLimit({
    windowMs,
    limit: max,
    legacyHeaders: false,
    standardHeaders: 'draft-7',
    // Direct connections deliberately ignore client-supplied X-Forwarded-For.
    validate: { xForwardedForHeader: false },
    handler: (req, res, next) => next(new AppError('RATE_LIMIT_EXCEEDED'))
  });
}

function capacity(max) {
  let active = 0;
  return function reserve(req, res, next) {
    if (active >= max) return next(new AppError('ANALYSIS_BUSY'));
    active++;
    let released = false;
    function release() {
      if (released) return;
      released = true;
      active--;
    }
    // Release on upload/validation failures. Once the controller starts, keep
    // its slot even if the browser disconnects while a model is still running.
    res.once('close', release);
    res.once('finish', release);
    res.locals.startAnalysis = () => {
      res.off('close', release);
      res.off('finish', release);
      return release;
    };
    next();
  };
}

module.exports = { limit, capacity };
