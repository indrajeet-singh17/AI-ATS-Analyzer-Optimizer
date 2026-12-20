const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assertScoredAnalysis } = require('../helpers/scoringAssertions');
const extraction = require('../../src/services/resumeExtraction.service');
const original = extraction.extractResumeProfile;
let observed;
extraction.extractResumeProfile = doc => { observed = original(doc); return observed; };
const { api, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const valid = require('../fixtures/validAnalysis.json');
const { mockCoaching } = require('../fixtures/validCoaching');
test('verified upload constructs the original profile and keeps contact details out of mocked AI', async () => {
  provider.mock.mockImplementation(mockCoaching);
  const { body } = await api.post('/api/resume/analyze').field('jobDescription','Analyst')
    .attach('resume', await word(['Name: José García','Skills: SQL, React.js','Experience','• Reduced reporting time by 35%.']), 'test.docx').expect(200);
  assert.equal(observed.contact.name.value, 'José García');
  assert.equal(observed.metrics[0].value, '35%');
  const prompt = provider.mock.calls[0].arguments[2];
  assert.doesNotMatch(prompt, /José García/);
  assert.match(prompt, /Skills: SQL, React\.js/);
  assert.match(prompt, /Reduced reporting time by 35%/);
  assertScoredAnalysis(body, { ...valid, matchedKeywords: [], missingKeywords: [], recommendedKeywords: [] });
  assert.equal(body.meta.jobMatching.status, 'insufficient');
  assert.doesNotMatch(JSON.stringify(body.meta), /José|sourceText|contact|profile/);
});
