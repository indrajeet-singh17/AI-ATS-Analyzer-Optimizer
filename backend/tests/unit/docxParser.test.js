const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../helpers/testApp');
const { parseDocument } = require('../../src/services/parser.service');
const { word, lines } = require('../fixtures/documents/multilingualFixtures');
test('DOCX keeps multilingual paragraphs, bullet boundaries and table text', async () => {
  const doc = await parseDocument(await word(), 'docx');
  assert.deepEqual(doc.paragraphs, [...lines, 'Table text']);
  assert.equal(doc.metadata.pageCount, null);
  assert.equal(doc.metadata.characterCount, doc.text.length);
});

test('DOCX short text, corruption and excessive output are separate errors', async () => {
  await assert.rejects(parseDocument(await word(['Short']), 'docx'), { code: 'INSUFFICIENT_TEXT' });
  await assert.rejects(parseDocument(Buffer.from('bad'), 'docx'), { code: 'PARSE_FAILED' });
  await assert.rejects(parseDocument(await word(), 'docx', { maxChars: 100 }), { code: 'DOCUMENT_LIMIT_EXCEEDED' });
});
