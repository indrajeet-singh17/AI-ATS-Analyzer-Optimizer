const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cleanExtractedText: clean } = require('../../src/utils/textNormalization');
const { lines } = require('../fixtures/documents/multilingualFixtures');

test('normalization preserves multilingual facts and technical punctuation', () => {
  for (const value of [...lines, '“Résumé” — 850 ms → 320 ms • test@example.org https://example.org/a?b=c']) {
    assert.equal(clean(value.normalize('NFD')), value.normalize('NFC'));
  }
});

test('line endings, tabs, controls and excess whitespace normalize idempotently', () => {
  const result = clean('   A\t B\r\n C\rD\u2028E\u2029F\n\n\n\nG\0H  ');
  assert.equal(result, 'A B\nC\nD\nE\n\nF\n\nG H');
  assert.equal(clean(result), result);
  assert.equal(clean(' \n\t'), '');
  assert.equal(clean(''), '');
});
