const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assertScoredAnalysis } = require('../helpers/scoringAssertions');
const { api, provider } = require('../helpers/testApp');
const valid = require('../fixtures/validAnalysis.json');
const { mockCoaching } = require('../fixtures/validCoaching');
const { accounting } = require('../fixtures/jobDescriptions');
const { docx, makePdf, text } = require('../fixtures/resumeSamples');
const { MODEL_PRIORITY_LIST } = require('../../src/config/aiModels.config');

for (const [filename, buffer] of [['sample.docx', docx], ['sample.pdf', makePdf()]]) {
  test(filename + ' passes extracted text and trimmed JD through the real route', async () => {
    provider.mock.resetCalls();
    provider.mock.mockImplementation(mockCoaching);
    const { body } = await api.post('/api/resume/analyze')
      .field('jobDescription', '  ' + accounting + '  ')
      .attach('resume', buffer, filename).expect(200);
    assert.equal(provider.mock.callCount(), 1);
    const prompt = provider.mock.calls[0].arguments[2];
    assert.ok(prompt.includes('===\n' + accounting + '\n==='));
    if (filename.endsWith('.pdf')) assert.ok(prompt.includes(text));
    assert.equal(body.success, true);
    assertScoredAnalysis(body, { ...valid, matchedKeywords: [], missingKeywords: ['Financial reporting'], recommendedKeywords: [] });
    assert.equal(body.data.sectionScores.keywords, 0);
    assert.equal(body.meta.jobMatching.skillStatus, 'available');
    assert.equal(body.meta.modelUsed, MODEL_PRIORITY_LIST[0]);
    assert.ok(body.meta.extractedLength >= 50);
    assert.ok(body.meta.processingTimeMs >= 0);
  });
}
