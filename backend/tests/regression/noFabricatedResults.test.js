const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, env, provider } = require('../helpers/testApp');
const { docx, makePdf } = require('../fixtures/resumeSamples');
const api = client({ ANALYSIS_MAX_REQUESTS: 50 });

async function expectPartial(code) {
  const { body } = await api.post('/api/resume/analyze')
    .attach('resume', docx, 'resume.docx').expect(200);
  assert.equal(body.success, true);
  assert.equal(body.meta.analysisMode, 'partial');
  assert.equal(body.meta.aiStatus, 'unavailable');
  assert.equal(body.meta.modelUsed, null);
  assert.equal(body.data.atsScore, body.data.resumeQualityScore);
  assert.equal(body.data.resumeQualityScore, body.data.qualityBreakdown.score);
  assert.ok(body.meta.warnings.some(warning => warning.code === code));
  for (const key of ['detectedRole','resumeSummary','finalRecommendation']) assert.equal(body.data[key], null);
  for (const key of ['strengths','weaknesses','matchedKeywords','missingKeywords','recommendedKeywords','improvedBulletPoints']) {
    assert.deepEqual(body.data[key], []);
  }
  assert.doesNotMatch(JSON.stringify(body), /private|synthesized/);
}

test('no credentials produce verified partial results without an AI call', async t => {
  const previous = env.OPENROUTER_API_KEY;
  t.after(() => { env.OPENROUTER_API_KEY = previous; });
  for (const key of ['', '   ', 'dummy_key', 'your_openrouter_api_key_here']) {
    env.OPENROUTER_API_KEY = key;
    await expectPartial('AI_SERVICE_UNAVAILABLE');
  }
  assert.equal(provider.mock.callCount(), 0);
});

for (const [name, code, mock] of [
  ['provider outage', 'AI_SERVICE_UNAVAILABLE', () => { throw new Error('private outage'); }],
  ['incomplete JSON', 'AI_RESPONSE_INVALID', () => '{}'],
  ['malformed JSON', 'AI_RESPONSE_INVALID', () => 'private invalid response'],
  ['empty completion', 'AI_RESPONSE_INVALID', () => { throw new Error('Empty response returned from model [private]'); }],
  ['timeout', 'ANALYSIS_TIMEOUT', () => { throw new Error('Request to model [private] timed out'); }]
]) {
  test(name + ' returns only verified results and a safe warning', async () => {
    provider.mock.mockImplementation(mock);
    await expectPartial(code);
  });
}

test('provider failure still returns a controlled error when neither local score is available', async () => {
  provider.mock.mockImplementation(async () => { throw new Error('private outage'); });
  const { body, headers } = await api.post('/api/resume/analyze')
    .attach('resume', makePdf('Unrelated text without a recognized section or supported resume fact.'), 'resume.pdf').expect(503);
  assert.deepEqual(body, { success: false, error: {
    code: 'AI_SERVICE_UNAVAILABLE', message: body.error.message, requestId: headers['x-request-id']
  } });
  assert.doesNotMatch(body.error.message, /private|synthesized/);
});
