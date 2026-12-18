const { test } = require('node:test');
const assert = require('node:assert/strict');
const { docx, makePdf, renamed, generic } = require('../fixtures/documents/documentFixtures');
const inspect = require('../../src/utils/docxInspector');
const { archive } = require('../../src/config/document.config');

test('valid complete DOCX can be inspected repeatedly in memory', async () => {
  const copy = Buffer.from(docx);
  await inspect(copy);
  await inspect(copy);
  assert.deepEqual(copy, docx);
});

for (const [key, value] of Object.entries({
  entries: 2, totalBytes: 500, entryBytes: 100, expansionRatio: 1, xmlDepth: 1
})) {
  test('enforces ' + key + ' on the small fixture', async () => {
    await assert.rejects(inspect(docx, { ...archive, [key]: value }), { code: 'DOCUMENT_LIMIT_EXCEEDED' });
  });
}

test('rejects unsafe paths, missing main part and damaged archives', async () => {
  for (const buffer of [renamed('../x/document.xml'), renamed('word/document.bin'), docx.subarray(0, 80)]) {
    await assert.rejects(inspect(buffer), { code: 'INVALID_DOCUMENT' });
  }
});
