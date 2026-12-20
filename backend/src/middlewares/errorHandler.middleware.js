const AnalysisError = require('../errors/AnalysisError');
const AppError = require('../errors/AppError');
const logger = require('../utils/logger');

function publicError(err) {
  if (err instanceof AnalysisError || err instanceof AppError) return err;
  switch (err.code) {
    case 'LIMIT_FILE_SIZE':
      return new AppError('FILE_TOO_LARGE');
    default:
      if (err.name === 'MulterError') return new AppError('INVALID_REQUEST');
      return { statusCode: 500, code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred. Please try again.' };
  }
}

module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(new Error('Response could not be completed'));
  const { statusCode, code, message } = publicError(err);
  logger.requestFailure(req.id, statusCode, code);
  res.status(statusCode).json({
    success: false,
    error: { code, message, requestId: req.id }
  });
};
