const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, env, provider } = require('../helpers/testApp');
const { docx } = require('../fixtures/resumeSamples');

async function expectFailure(status, code) {
  const { body, headers } = await api.post('/api/resume/analyze')
    .attach('resume', docx, 'resume.docx').expect(status);
  assert.deepEqual(body, { success: false, error: { code, message: body.error.message, requestId: headers['x-request-id'] } });
  assert.ok(body.error.message);
  assert.doesNotMatch(body.error.message, /private|synthesized/);
}

test('no credentials produce a controlled error without an AI call', async t => {
  const previous = env.OPENROUTER_API_KEY;
  t.after(() => { env.OPENROUTER_API_KEY = previous; });
  for (const key of ['', '   ', 'dummy_key', 'your_openrouter_api_key_here']) {
    env.OPENROUTER_API_KEY = key;
    await expectFailure(503, 'AI_SERVICE_UNAVAILABLE');
  }
  assert.equal(provider.mock.callCount(), 0);
});

for (const [name, status, code, mock] of [
  ['provider outage', 503, 'AI_SERVICE_UNAVAILABLE', () => { throw new Error('private outage'); }],
  ['incomplete JSON', 502, 'AI_RESPONSE_INVALID', () => '{}'],
  ['malformed JSON', 502, 'AI_RESPONSE_INVALID', () => 'private invalid response'],
  ['empty completion', 502, 'AI_RESPONSE_INVALID', () => { throw new Error('Empty response returned from model [private]'); }],
  ['timeout', 504, 'ANALYSIS_TIMEOUT', () => { throw new Error('Request to model [private] timed out'); }]
]) {
  test(name + ' returns only a safe error envelope', async () => {
    provider.mock.mockImplementation(mock);
    await expectFailure(status, code);
  });
}
