const { identify } = require('../utils/fileSignature');
const inspectDocx = require('../utils/docxInspector');
const { mime } = require('../config/document.config');

module.exports = async function validateDocument(file) {
  const format = identify(file);
  if (format === 'docx') await inspectDocx(file.buffer);
  return { format, mimeType: mime[format] };
};
