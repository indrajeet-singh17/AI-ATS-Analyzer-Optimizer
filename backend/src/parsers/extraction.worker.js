const AppError = require('../errors/AppError');
const { cleanExtractedText } = require('../utils/textNormalization');

async function extract({ format, bytes, limits }) {
  const parser = format === 'pdf' ? require('./pdf.parser') : require('./docx.parser');
  const { raw, pageCount, warnings } = await parser(Buffer.from(bytes), limits);
  const text = cleanExtractedText(raw);
  if (text.length < limits.minChars || !/[\p{L}\p{N}]/u.test(text)) {
    throw new AppError('INSUFFICIENT_TEXT');
  }
  const paragraphs = text.split(/\n+/);
  if (text.length > limits.maxChars || paragraphs.length > limits.maxParagraphs) {
    throw new AppError('DOCUMENT_LIMIT_EXCEEDED');
  }
  if (text.includes('\uFFFD')) warnings.push('REPLACEMENT_CHARACTERS');
  return { format, text, paragraphs, warnings, metadata: { characterCount: text.length, pageCount } };
}

process.once('message', input => {
  extract(input).then(
    document => process.send({ document }),
    err => process.send({ error: err instanceof AppError ? err.code : 'PARSE_FAILED' })
  );
});
