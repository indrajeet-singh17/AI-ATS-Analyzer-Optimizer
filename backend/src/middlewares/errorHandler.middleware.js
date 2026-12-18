const AnalysisError = require('../errors/AnalysisError');
const AppError = require('../errors/AppError');
const logger = require('../utils/logger');

function publicError(err) {
  if (err instanceof AnalysisError || err instanceof AppError) return err;
  switch (err.code) {
    case 'PARSE_FAILED':
      return { statusCode: 422, code: err.code, message: 'Unable to read this document. Please provide a text-based PDF or DOCX file.' };
    case 'LIMIT_FILE_SIZE':
      return new AppError('FILE_TOO_LARGE');
    default:
      if (err.name === 'MulterError') return new AppError('INVALID_REQUEST');
      return { statusCode: 500, code: 'INTERNAL_SERVER_ERROR', message: 'An unexpected error occurred. Please try again.' };
  }
}

module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const { statusCode, code, message } = publicError(err);
  logger.requestFailure(req.id, statusCode, code);
  res.status(statusCode).json({
    success: false,
    error: { code, message, requestId: req.id }
  });
};
