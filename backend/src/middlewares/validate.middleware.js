const AppError = require('../errors/AppError');
const requestSchema = require('../schemas/request.schema');

function validateUploadRequest(req, res, next) {
  if (!req.file) return next(new AppError('MISSING_RESUME'));
  const result = requestSchema.safeParse(req.body);
  if (!result.success) return next(new AppError('INVALID_REQUEST'));
  req.body = result.data;
  next();
}

module.exports = { validateUploadRequest };
