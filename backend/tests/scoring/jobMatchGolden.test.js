const { test } = require('node:test');
const assert = require('node:assert/strict');
const { fixtures } = require('../fixtures/scoringCalibration');
const { technical } = require('../fixtures/resumeProfiles');
const { evaluate, assertGolden } = require('../helpers/calibration');

const weights = [35, 25, 10, 10, 10, 10];
const keys = ['requiredSkills', 'experienceRelevance', 'preferredSkills', 'qualifications', 'domainTerminology', 'contextualEvidence'];
for (const fixture of fixtures) {
  test(fixture.id + ' matches documented requirement and context weights', () => {
    const { scoring } = evaluate(fixture.lines.join('\n'), fixture.jd);
    assert.deepEqual(scoring.jobMatchBreakdown.categories.map(c => c.key), keys);
    assertGolden(scoring.jobMatchBreakdown, weights, fixture.match, fixture.matchScore);
    assert.equal(scoring.jobMatchScore, fixture.matchScore);
    assert.equal(scoring.jobMatchBreakdown.status, 'available');
  });
}

test('documented duration and credentials score independently of unassessed specialized tenure', () => {
  const { scoring, comparison } = evaluate(technical, "Requirements:\n2 years of experience\n5 years of React experience\nBachelor's degree in Computer Science\nAWS Certified Cloud Practitioner");
  assertGolden(scoring.jobMatchBreakdown, weights, [[1,1], [1,1], [0,0], [2,2], [0,0], [1,1]], 100);
  assert.equal(scoring.jobMatchBreakdown.status, 'partial');
  assert.equal(scoring.jobMatchBreakdown.requirementCount, 5);
  assert.equal(scoring.jobMatchBreakdown.assessedCount, 4);
  assert.equal(scoring.jobMatchBreakdown.unassessedCount, 1);
  assert.ok(comparison.requirements.some(row => row.evidenceStrength === 'documented-duration' && row.status === 'matched'));
});
