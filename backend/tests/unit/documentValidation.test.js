const { test } = require('node:test');
const assert = require('node:assert/strict');
const { docx, makePdf, renamed, generic } = require('../fixtures/documents/documentFixtures');
const validate = require('../../src/services/documentValidation.service');
const { mime } = require('../../src/config/document.config');

test('verified MIME replaces generic metadata for the parser', async () => {
  for (const [format, buffer] of [['pdf', makePdf()], ['docx', docx]]) {
    const result = await validate({ buffer, originalname: 'cv.' + format, mimetype: generic });
    assert.deepEqual(result, { format, mimeType: mime[format] });
  }
});

test('a ZIP signature alone does not qualify as a DOCX', async () => {
  await assert.rejects(validate({ buffer: Buffer.from([80, 75, 3, 4]), originalname: 'cv.docx' }),
    { code: 'INVALID_DOCUMENT' });
});
