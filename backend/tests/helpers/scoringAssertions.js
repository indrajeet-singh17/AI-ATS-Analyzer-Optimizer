const assert = require('node:assert/strict');

function assertScoredAnalysis(body, expected) {
  const { atsScore, sectionScores, resumeQualityScore, jobMatchScore, qualityBreakdown, jobMatchBreakdown,
    sectionBreakdowns, keywordEvidence, deterministicFeedback, ...coaching } = body.data;
  const { atsScore: ignoredOverall, sectionScores: ignoredSections, ...expectedCoaching } = expected;
  // Coaching is now generated from validated source IDs, so literal legacy mock
  // narrative must never be returned. Preserve the deterministic keyword contract.
  assert.ok(coaching.resumeSummary || coaching.finalRecommendation);
  assert.ok(Array.isArray(coaching.grammarSuggestions));
  assert.deepEqual(coaching.improvedBulletPoints, []);
  for (const key of ['matchedKeywords', 'missingKeywords', 'recommendedKeywords']) {
    assert.deepEqual(coaching[key], body.meta.jobDescriptionProvided ? expectedCoaching[key] : []);
  }
  assert.deepEqual(Object.keys(sectionScores).sort(), Object.keys(ignoredSections).sort());
  for (const score of [atsScore, ...Object.values(sectionScores)]) {
    assert.ok(score === null || Number.isInteger(score) && score >= 0 && score <= 100);
  }
  assert.equal(body.meta.scoringVersion, '1.2.0');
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
