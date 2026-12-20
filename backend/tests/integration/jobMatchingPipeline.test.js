const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assertScoredAnalysis } = require('../helpers/scoringAssertions');
const { api, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const valid = require('../fixtures/validAnalysis.json');
const { mockCoaching } = require('../fixtures/validCoaching');

test('upload route uses each actual JD, preserves AI contract and never exposes raw profile data', async () => {
  provider.mock.mockImplementation(mockCoaching);
  const buffer = await word(['Name: José García','Skills: React, React.js, ReactJS, React, React, SQL','Experience','• Built React dashboards using SQL for reporting.']);
  for (const [jd, matched, missing, status] of [
    ['Required skills: React, SQL\nPreferred skills: Docker', ['React','SQL'], ['Docker'], 'available'],
    ['Required skills: Patient care', [], ['Patient care'], 'available'],
    ['Join our team!', [], [], 'insufficient']
  ]) {
    const { body } = await api.post('/api/resume/analyze').field('jobDescription', jd)
      .attach('resume', buffer, 'cv.docx').expect(200);
    assertScoredAnalysis(body, { ...valid, matchedKeywords: matched, missingKeywords: missing, recommendedKeywords: [] });
    assert.equal(body.data.sectionScores.keywords, matched.length + missing.length ? Math.round(100 * matched.length / (matched.length + missing.length)) : null);
    assert.equal(body.meta.jobMatching.status, status);
    assert.equal(body.meta.jobMatching.repetitionWarning, true);
    assert.doesNotMatch(JSON.stringify(body.meta), /José|sourceText|resumeEvidence|matchedText/);
    assert.ok(provider.mock.calls.at(-1).arguments[2].includes(jd));
  }
  const { body } = await api.post('/api/resume/analyze').attach('resume', buffer, 'cv.docx').expect(200);
  assertScoredAnalysis(body, valid);
  assert.equal(body.data.sectionScores.keywords, null);
  assert.equal(body.meta.jobMatching.status, 'absent');
});
