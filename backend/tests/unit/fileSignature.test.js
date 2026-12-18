const { test } = require('node:test');
const assert = require('node:assert/strict');
const { docx, makePdf, renamed, generic } = require('../fixtures/documents/documentFixtures');
const { identify } = require('../../src/utils/fileSignature');

test('uppercase and generic metadata require matching content', () => {
  assert.equal(identify({ originalname: 'cv.PDF', buffer: makePdf(), mimetype: generic }), 'pdf');
  assert.equal(identify({ originalname: 'cv.DOCX', buffer: docx, mimetype: generic }), 'docx');
});

test('a PDF header alone or a truncated trailer is insufficient', () => {
  for (const buffer of [Buffer.from('%PDF-1.4'), makePdf().subarray(0, -10)]) {
    assert.throws(() => identify({ originalname: 'cv.pdf', buffer }), { code: 'INVALID_DOCUMENT' });
  }
});
