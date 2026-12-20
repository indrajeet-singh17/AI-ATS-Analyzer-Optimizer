const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { mockCoaching } = require('../fixtures/validCoaching');
const { MODEL_PRIORITY_LIST } = require('../../src/config/aiModels.config');

test('a transient retry, unavailable model and invalid coaching can fall through to verified success without changing scores', async () => {
  const buffer = await word(['Experience', 'Software Engineer', 'Example Technologies', '2020–2024',
    '• Built React dashboards.', 'Skills: React, SQL']);
  const api = client({ AI_RETRY_DELAY_MS: 0 });
  const upload = mode => api.post('/api/resume/analyze').field('analysisMode', mode)
    .field('jobDescription', 'Required skills: React, SQL').attach('resume', buffer, 'fixture.docx');
  const local = (await upload('local').expect(200)).body;
  provider.mock.resetCalls();
  provider.mock.mockImplementation(mockCoaching);
  provider.mock.mockImplementationOnce(async () => { throw Object.assign(new Error('private transient error'), { status: 503 }); }, 0);
  provider.mock.mockImplementationOnce(async () => { throw Object.assign(new Error('private model error'), { status: 404 }); }, 1);
  provider.mock.mockImplementationOnce(async () => '{}', 2);
  const result = (await upload('ai_assisted').expect(200)).body;
  assert.deepEqual(provider.mock.calls.map(call => call.arguments[0]),
    [MODEL_PRIORITY_LIST[0], MODEL_PRIORITY_LIST[0], MODEL_PRIORITY_LIST[1], MODEL_PRIORITY_LIST[2]]);
  assert.equal(result.meta.modelUsed, MODEL_PRIORITY_LIST[2]);
  assert.equal(result.meta.analysisMode, 'complete');
  for (const key of ['qualityBreakdown','jobMatchBreakdown','sectionBreakdowns','keywordEvidence']) {
    assert.deepEqual(result.data[key], local.data[key]);
  }
});

test('upstream retry delay exceeding the shared budget returns local evidence with one attempt', async () => {
  const buffer = await word(['Skills: React, SQL', 'Experience', 'Software Engineer', '• Built React dashboards.']);
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async () => {
    throw Object.assign(new Error('private rate diagnostic'), { status: 429, headers: { 'retry-after': '60' } });
  });
  const { body } = await client().post('/api/resume/analyze').attach('resume', buffer, 'fixture.docx').expect(200);
  assert.equal(provider.mock.callCount(), 1);
  assert.equal(body.meta.analysisMode, 'partial');
  assert.equal(body.meta.modelUsed, null);
  assert.ok(Number.isInteger(body.data.resumeQualityScore));
  assert.ok(body.meta.warnings.some(w => w.code === 'AI_SERVICE_UNAVAILABLE'));
  assert.doesNotMatch(JSON.stringify(body), /private rate diagnostic/);
});
