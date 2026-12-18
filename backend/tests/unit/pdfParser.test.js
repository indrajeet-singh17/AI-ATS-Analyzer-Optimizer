const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../helpers/testApp');
const { parseDocument } = require('../../src/services/parser.service');
const { pdf, first } = require('../fixtures/documents/multilingualFixtures');
const { makePdf, text } = require('../fixtures/resumeSamples');

test('compact unpadded PDF and original fixture yield identical text', async () => {
  assert.equal((await parseDocument(makePdf(text, 0), 'pdf')).text, text);
});

test('WinAnsi characters, dates and page boundaries survive extraction', async () => {
  const doc = await parseDocument(pdf(), 'pdf');
  assert.equal(doc.metadata.pageCount, 2);
  assert.equal(doc.text, 'José 2022–2025 improved performance by 35% and saved €80,000 for the team.\n\nSecond page');
});

test('mixed text and image pages carry a warning', async () => {
  const doc = await parseDocument(pdf([first, null]), 'pdf');
  assert.deepEqual(doc.warnings, ['PAGES_WITHOUT_TEXT']);
});

test('bad PDF, excessive page count and enforced deadline have distinct failures', async () => {
  await assert.rejects(parseDocument(Buffer.from('bad'), 'pdf'), { code: 'PARSE_FAILED' });
  await assert.rejects(parseDocument(pdf(), 'pdf', { maxPages: 1 }), { code: 'DOCUMENT_LIMIT_EXCEEDED' });
  await assert.rejects(parseDocument(pdf(), 'pdf', { timeoutMs: 1 }), { code: 'PARSE_TIMEOUT' });
});
