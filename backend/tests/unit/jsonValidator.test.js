const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAndValidateAIResponse: parse } = require('../../src/utils/jsonValidator');
const valid = require('../fixtures/validAnalysis.json');
const invalid = require('../fixtures/invalidAnalysis.json');

test('complete provider JSON preserves contract', () => {
  assert.deepEqual(parse(JSON.stringify(valid)), valid);
});

test('malformed response is rejected', () => {
  assert.throws(() => parse(invalid.malformed), /JSON parse failure/);
});

for (const input of [invalid.emptyObject, invalid.array]) {
  test(input + ' cannot produce default scores', () => {
    assert.throws(() => parse(input));
  });
}

test('missing or invalid scores are rejected without coercion or clamping', () => {
  for (const value of [undefined, null, '85abc', '85', false, -1, 101, 1.2]) {
    assert.throws(() => parse(JSON.stringify({ ...valid, atsScore: value })), /score/);
    for (const field of Object.keys(valid.sectionScores)) {
      const sectionScores = { ...valid.sectionScores, [field]: value };
      assert.throws(() => parse(JSON.stringify({ ...valid, sectionScores })), /score/);
    }
  }
});

test('missing keyword analysis cannot become empty findings', () => {
  for (const field of ['matchedKeywords', 'missingKeywords']) {
    assert.throws(() => parse(JSON.stringify({ ...valid, [field]: null })), /keyword/);
  }
});

test('genuine zero scores are preserved', () => {
  const result = { ...valid, atsScore: 0, sectionScores: { ...valid.sectionScores, skills: 0 } };
  assert.deepEqual(parse(JSON.stringify(result)), result);
});
