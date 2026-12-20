const validateDocument = require('../services/documentValidation.service');
const AppError = require('../errors/AppError');
const requestSchema = require('../schemas/request.schema');

function validateUploadRequest(req, res, next) {
  if (!req.file) return next(new AppError('MISSING_RESUME'));
  const result = requestSchema.safeParse(req.body);
  if (!result.success) return next(new AppError('INVALID_REQUEST'));
  req.body = result.data;
  next();
}

async function verifyResume(req) {
  req.document = await validateDocument(req.file, { signal: req.analysisDeadline?.signal });
}

module.exports = { validateUploadRequest, verifyResume };
