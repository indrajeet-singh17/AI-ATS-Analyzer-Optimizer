const assert = require('node:assert/strict');

function assertScoredAnalysis(body, expected) {
  const { atsScore, sectionScores, resumeQualityScore, jobMatchScore, qualityBreakdown, jobMatchBreakdown,
    sectionBreakdowns, keywordEvidence, deterministicFeedback, ...coaching } = body.data;
  const { atsScore: ignoredOverall, sectionScores: ignoredSections, ...expectedCoaching } = expected;
  assert.deepEqual(coaching, expectedCoaching);
  assert.deepEqual(Object.keys(sectionScores).sort(), Object.keys(ignoredSections).sort());
  for (const score of [atsScore, ...Object.values(sectionScores)]) {
    assert.ok(score === null || Number.isInteger(score) && score >= 0 && score <= 100);
  }
  assert.equal(body.meta.scoringVersion, '1.0.0');
  assert.equal(body.meta.scoreBasis, 'resume-quality');
  assert.equal(body.meta.schemaVersion, '2.0');
  assert.equal(body.meta.analysisMode, 'complete');
  assert.equal(atsScore, resumeQualityScore);
  assert.equal(qualityBreakdown.score, resumeQualityScore);
  assert.equal(jobMatchBreakdown.score, jobMatchScore);
  for (const key of Object.keys(sectionScores)) assert.equal(sectionBreakdowns[key].score, sectionScores[key]);
  assert.ok(Array.isArray(keywordEvidence));
  assert.ok(Array.isArray(deterministicFeedback));
}

module.exports = { assertScoredAnalysis };
