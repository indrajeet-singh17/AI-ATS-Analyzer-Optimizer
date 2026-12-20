const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAndValidateAIResponse } = require('../../src/utils/jsonValidator');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { sourceReferences } = require('../../src/utils/sourceReferences');
const invalid = require('../fixtures/invalidAnalysis.json');
const calculated = { atsScore: 63, sectionScores: { skills: 50, projects: null, experience: 75, education: null, keywords: null, formatting: 100 } };
const profile = extractResumeProfile({ text: 'Experience\n• Reviewed reports.', warnings: [] });
const sources = sourceReferences(profile);
const valid = {
  roleSourceId: null, summarySourceIds: ['line-1'],
  recommendations: [{ sourceId: 'line-1', category: 'review_wording' }],
  improvedBulletPoints: [{ sourceId: 'line-1', original: 'Reviewed reports.', improved: 'Evaluated reports.', metricSuggestions: ['impact'] }]
};
const parse = (raw, scores = calculated) => parseAndValidateAIResponse(raw, scores, profile, sources);

test('complete provider JSON preserves calculated contract and verified rewrite', () => {
  const result = parse(JSON.stringify(valid));
  assert.equal(result.data.atsScore, calculated.atsScore);
  assert.deepEqual(result.data.sectionScores, calculated.sectionScores);
  assert.equal(result.data.resumeSummary, 'Reviewed reports.');
  assert.equal(result.data.improvedBulletPoints[0].verificationStatus, 'verified');
  assert.equal(result.data.improvedBulletPoints[0].improved, 'Evaluated reports.');
  assert.equal(result.data.improvedBulletPoints[0].metricSuggestions.length, 1);
  assert.deepEqual(result.warnings, []);
});

test('malformed response is rejected', () => {
  assert.throws(() => parse(invalid.malformed), /JSON parse failure/);
  assert.throws(() => parse('prefix ' + JSON.stringify(valid)), /JSON parse failure/);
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

test('strict schema rejects model score fields and arbitrary out-of-contract claims', () => {
  for (const extra of [{ atsScore: 999 }, { sectionScores: { skills: 'invented' } }, { resumeSummary: 'invented' }]) {
    assert.throws(() => parse(JSON.stringify({ ...valid, ...extra })), /schema/);
  }
});

test('empty, missing, oversized or incorrectly typed coaching cannot pass', () => {
  for (const value of [
    { roleSourceId: null, summarySourceIds: [], recommendations: [], improvedBulletPoints: [] },
    { ...valid, recommendations: null },
    { ...valid, summarySourceIds: 'line-1' },
    { ...valid, summarySourceIds: Array(4).fill('line-1') },
    { ...valid, improvedBulletPoints: [{ ...valid.improvedBulletPoints[0], improved: 'a'.repeat(1001) }] },
    { ...valid, recommendations: [{ sourceId: 'line-1', category: 'add_fake_metric' }] }
  ]) assert.throws(() => parse(JSON.stringify(value)), /schema/);
  const { recommendations, ...missing } = valid;
  assert.throws(() => parse(JSON.stringify(missing)), /schema/);
});

test('genuine zero scores are preserved', () => {
  const scores = { ...calculated, atsScore: 0, sectionScores: { ...calculated.sectionScores, skills: 0 } };
  const result = parse(JSON.stringify(valid), scores).data;
  assert.equal(result.atsScore, 0);
  assert.equal(result.sectionScores.skills, 0);
});
