const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../helpers/testApp');
const { cleanExtractedText, parseResumeBuffer } = require('../../src/services/parser.service');
const { docx, text, makePdf } = require('../fixtures/resumeSamples');

test('PDF text extracted from an in-memory page', async () => {
  assert.equal(await parseResumeBuffer(makePdf(), 'resume.pdf', 'application/pdf'), text);
});

test('repository DOCX yields readable text', async () => {
  const result = await parseResumeBuffer(docx, 'resume.docx', 'application/octet-stream');
  assert.ok(result.length >= 50 && /[a-z]{4}/i.test(result));
});

test('cleaner retains Unicode names, punctuation and currency', () => {
  assert.equal(cleanExtractedText('José • 東京 — ₹40'), 'José • 東京 — ₹40');
});
