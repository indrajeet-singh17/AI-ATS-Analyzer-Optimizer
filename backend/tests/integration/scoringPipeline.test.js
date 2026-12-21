const { test } = require('node:test');
const assert = require('node:assert/strict');
const scoringService = require('../../src/services/scoring.service');
const original = scoringService.scoreAnalysis;
let observed;
scoringService.scoreAnalysis = (...args) => { observed = original(...args); return observed; };
const { api, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { technical } = require('../fixtures/resumeProfiles');
const { mockCoaching } = require('../fixtures/validCoaching');

test('same upload with radically different provider scores and fallback models retains deterministic scores', async () => {
  const buffer = await word(technical.split('\n'));
  const jd = 'Required skills: React, SQL, Kotlin\nPreferred skills: Docker';
  const request = () => api.post('/api/resume/analyze').field('jobDescription', jd).attach('resume', buffer, 'cv.docx').expect(200);
  provider.mock.mockImplementation(mockCoaching);
  const first = await request();
  const firstScoring = observed;
  provider.mock.mockImplementationOnce(async (...args) =>
    JSON.stringify({ ...JSON.parse(await mockCoaching(...args)), atsScore: 100, sectionScores: { skills: 100 } }));
  const second = await request();
  assert.notEqual(first.body.meta.modelUsed, second.body.meta.modelUsed);
  assert.deepEqual(firstScoring, observed);
  assert.equal(first.body.data.atsScore, 96);
  assert.equal(first.body.data.atsScore, second.body.data.atsScore);
  assert.deepEqual(first.body.data.sectionScores, second.body.data.sectionScores);
  assert.equal(observed.jobMatchScore, 61);
  assert.equal(first.body.data.jobMatchScore, 61);
  assert.equal(first.body.data.resumeQualityScore, 96);
  assert.deepEqual(first.body.data.qualityBreakdown, second.body.data.qualityBreakdown);
  assert.deepEqual(first.body.data.jobMatchBreakdown, second.body.data.jobMatchBreakdown);
  assert.equal(first.body.meta.scoreBasis, 'resume-quality');
  assert.equal(first.body.meta.scoringVersion, '1.2.0');
  assert.doesNotMatch(JSON.stringify(first.body.meta), /José|matchedText|sourceText|qualityBreakdown/);
  provider.mock.mockImplementation(mockCoaching);
  const third = await request();
  assert.equal(third.body.data.atsScore, first.body.data.atsScore);
});
