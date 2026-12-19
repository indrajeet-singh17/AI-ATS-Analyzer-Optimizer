const assert = require('node:assert/strict');

function assertScoredAnalysis(body, expected) {
  const { atsScore, sectionScores, ...coaching } = body.data;
  const { atsScore: ignoredOverall, sectionScores: ignoredSections, ...expectedCoaching } = expected;
  assert.deepEqual(coaching, expectedCoaching);
  assert.deepEqual(Object.keys(sectionScores).sort(), Object.keys(ignoredSections).sort());
  for (const score of [atsScore, ...Object.values(sectionScores)]) {
    assert.ok(score === null || Number.isInteger(score) && score >= 0 && score <= 100);
  }
  assert.equal(body.meta.scoringVersion, '1.0.0');
  assert.equal(body.meta.scoreBasis, 'resume-quality');
}

module.exports = { assertScoredAnalysis };
