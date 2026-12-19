const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAndValidateAIResponse } = require('../../src/utils/jsonValidator');
const valid = require('../fixtures/validAnalysis.json');
const invalid = require('../fixtures/invalidAnalysis.json');
const calculated = { atsScore: 63, sectionScores: { skills: 50, projects: null, experience: 75, education: null, keywords: null, formatting: 100 } };
const parse = (raw, scores = calculated) => parseAndValidateAIResponse(raw, scores);

test('complete provider JSON preserves contract', () => {
  assert.deepEqual(parse(JSON.stringify(valid)), { ...valid, ...calculated });
  const { atsScore, sectionScores, ...coach } = valid;
  assert.deepEqual(parse(JSON.stringify(coach)), { ...valid, ...calculated });
});

test('malformed response is rejected', () => {
  assert.throws(() => parse(invalid.malformed), /JSON parse failure/);
});

for (const input of [invalid.emptyObject, invalid.array]) {
  test(input + ' cannot produce default scores', () => {
    assert.throws(() => parse(input));
  });
}

test('invalid server-calculated scores are rejected without coercion or clamping', () => {
  for (const value of [undefined, '85abc', '85', false, -1, 101, 1.2]) {
    assert.throws(() => parse(JSON.stringify(valid), { ...calculated, atsScore: value }), /score/);
    for (const field of Object.keys(calculated.sectionScores)) {
      const sectionScores = { ...calculated.sectionScores, [field]: value };
      assert.throws(() => parse(JSON.stringify(valid), { ...calculated, sectionScores }), /score/);
    }
  }
  assert.throws(() => parseAndValidateAIResponse(JSON.stringify(valid)), /score/);
});

test('provider numbers, invalid or otherwise, cannot override server scores', () => {
  const different = { ...valid, atsScore: 999, sectionScores: { skills: 'invented' } };
  assert.deepEqual(parse(JSON.stringify(different)), { ...valid, ...calculated });
});

test('empty coaching cannot pass merely because deterministic scores exist', () => {
  assert.throws(() => parse(JSON.stringify({ matchedKeywords: [], missingKeywords: [] })), /coaching/);
});

test('missing keyword analysis cannot become empty findings', () => {
  for (const field of ['matchedKeywords', 'missingKeywords']) {
    assert.throws(() => parse(JSON.stringify({ ...valid, [field]: null })), /keyword/);
  }
});

test('genuine zero scores are preserved', () => {
  const scores = { ...calculated, atsScore: 0, sectionScores: { ...calculated.sectionScores, skills: 0 } };
  assert.deepEqual(parse(JSON.stringify(valid), scores), { ...valid, ...scores });
});
