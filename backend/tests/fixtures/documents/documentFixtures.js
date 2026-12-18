const { docx, makePdf } = require('../resumeSamples');

// Change both copies of a ZIP member name without changing offsets or file contents.
function renamed(name) {
  const original = 'word/document.xml';
  if (name.length !== original.length) throw new Error('Fixture name must preserve offsets');
  return Buffer.from(docx.toString('latin1').replaceAll(original, name), 'latin1');
}

module.exports = { docx, makePdf, renamed, generic: 'application/octet-stream' };
