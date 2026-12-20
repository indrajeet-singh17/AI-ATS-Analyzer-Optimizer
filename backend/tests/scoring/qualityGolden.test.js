const { test } = require('node:test');
const assert = require('node:assert/strict');
const { fixtures } = require('../fixtures/scoringCalibration');
const { evaluate, assertGolden } = require('../helpers/calibration');

const weights = [20, 20, 20, 15, 15, 10];
const keys = ['completeness', 'backgroundEvidence', 'achievementSpecificity', 'skillPresentation', 'structuralReadability', 'parsingCompatibility'];
for (const fixture of fixtures) {
  test(fixture.id + ' matches the documented resume quality rubric', () => {
    const { scoring } = evaluate(fixture.lines.join('\n'), fixture.jd);
    assert.deepEqual(scoring.qualityBreakdown.categories.map(c => c.key), keys);
    assertGolden(scoring.qualityBreakdown, weights, fixture.quality, fixture.qualityScore);
    assert.equal(scoring.resumeQualityScore, fixture.qualityScore);
    assert.equal(scoring.scoringVersion, '1.0.0');
    if (fixture.id === 'student' || fixture.id === 'fresh-graduate') {
      assert.equal(scoring.sectionScores.experience, null);
      assert.equal(scoring.sectionScores.education, 100);
    }
    if (fixture.id === 'no-numerical-achievements') {
      assert.equal(scoring.qualityBreakdown.categories[2].score, 50);
    }
  });
}
