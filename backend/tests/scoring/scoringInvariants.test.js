const { test } = require('node:test');
const assert = require('node:assert/strict');
const { fixtures } = require('../fixtures/scoringCalibration');
const { evaluate } = require('../helpers/calibration');
const { scoringSchema } = require('../../src/schemas/scoring.schema');

function assertBreakdown(breakdown, text) {
  assert.ok(breakdown.score === null || Number.isInteger(breakdown.score) && breakdown.score >= 0 && breakdown.score <= 100);
  let total = 0;
  let weight = 0;
  for (const category of breakdown.categories) {
    assert.ok(category.numerator >= 0 && category.numerator <= category.denominator);
    if (category.denominator === 0) assert.equal(category.score, null);
    else {
      assert.equal(category.score, 100 * category.numerator / category.denominator);
      weight += category.weight;
      total += category.score * category.weight;
    }
    for (const evidence of category.evidence) {
      assert.equal(text.slice(evidence.startOffset, evidence.endOffset), evidence.matchedText);
    }
  }
  assert.equal(breakdown.applicableWeight, weight);
  assert.equal(breakdown.score, weight ? Math.round(total / weight) : null);
}

test('representative scenarios are deterministic, bounded, evidence-backed and independent of the job for quality', () => {
  for (const fixture of fixtures) {
    const text = fixture.lines.join('\n');
    const matching = evaluate(text, fixture.jd);
    assert.deepEqual(evaluate(text, fixture.jd), matching, fixture.id);
    for (const jd of [fixture.jd, '', 'Required skills: COBOL', 'Join our team!']) {
      const { scoring, job, comparison } = evaluate(text, jd);
      assert.deepEqual(scoring.qualityBreakdown, matching.scoring.qualityBreakdown, fixture.id);
      assert.equal(scoringSchema.safeParse(scoring).success, true);
      for (const breakdown of [scoring.qualityBreakdown, scoring.jobMatchBreakdown, ...Object.values(scoring.sectionBreakdowns)]) {
        assertBreakdown(breakdown, text);
      }
      for (const row of comparison.requirements) {
        for (const ref of row.requirement.evidence) assert.equal(job.sourceText.slice(ref.startOffset, ref.endOffset), ref.matchedText);
        for (const ref of row.resumeEvidence) assert.equal(text.slice(ref.startOffset, ref.endOffset), ref.matchedText);
      }
      if (jd === '') assert.equal(scoring.jobMatchBreakdown.status, 'absent');
      if (jd === 'Join our team!') assert.equal(scoring.jobMatchBreakdown.status, 'insufficient');
      if (['', 'Join our team!'].includes(jd)) assert.equal(scoring.jobMatchScore, null);
      if (jd === 'Required skills: COBOL') assert.equal(scoring.jobMatchScore, 0);
    }
  }
});
