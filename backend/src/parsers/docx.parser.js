const mammoth = require('mammoth');
const AppError = require('../errors/AppError');

module.exports = async function extractDocx(buffer, limits) {
  const { value, messages } = await mammoth.extractRawText({ buffer, externalFileAccess: false });
  if (value.length > limits.maxChars) throw new AppError('DOCUMENT_LIMIT_EXCEEDED');
  return {
    raw: value,
    pageCount: null,
    warnings: messages.length ? ['DOCX_EXTRACTION_WARNING'] : []
  };
};
