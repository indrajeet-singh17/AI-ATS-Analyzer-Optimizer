const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { extractJobProfile } = require('../../src/services/jobDescription.service');
const { matchJobRequirements } = require('../../src/services/keywordMatching.service');
const { scoreAnalysis } = require('../../src/services/scoring.service');
const assert = require('node:assert/strict');

function evaluate(text, jd = '', warnings = [], format = 'docx') {
  const document = { text, warnings, format };
  const profile = extractResumeProfile(document);
  const job = extractJobProfile(jd);
  const comparison = matchJobRequirements(profile, job);
  return { profile, job, comparison, scoring: scoreAnalysis(profile, document, comparison) };
}

function assertGolden(breakdown, weights, counts, expected) {
  assert.deepEqual(breakdown.categories.map(c => [c.weight, c.numerator, c.denominator]),
    counts.map(([numerator, denominator], index) => [weights[index], numerator, denominator]));
  const applicableWeight = counts.reduce((sum, [, d], i) => sum + (d ? weights[i] : 0), 0);
  const weighted = counts.reduce((sum, [n, d], i) => sum + (d ? weights[i] * n / d : 0), 0);
  assert.equal(breakdown.applicableWeight, applicableWeight);
  assert.equal(breakdown.score, applicableWeight ? Math.round(100 * weighted / applicableWeight) : null);
  assert.equal(breakdown.score, expected);
}

module.exports = { evaluate, assertGolden };
