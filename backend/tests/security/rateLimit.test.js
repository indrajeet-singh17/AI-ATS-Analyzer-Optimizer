const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider } = require('../helpers/testApp');
const { docx } = require('../fixtures/resumeSamples');

test('the analysis quota returns browser-readable retry guidance without requesting AI', async () => {
  const origin = 'https://resume.example.invalid';
  const path = '/api/resume/analyze';
  const api = client({ NODE_ENV: 'production', FRONTEND_URL: origin, ANALYSIS_MAX_REQUESTS: 1, ANALYSIS_WINDOW_MS: 60000 });
  await api.post(path).set('Origin', origin).expect(400);
  const limited = await api.post(path).set('Origin', origin).field('analysisMode', 'local')
    .attach('resume', docx, 'fixture.docx').expect(429);
  assert.equal(limited.body.error.code, 'RATE_LIMIT_EXCEEDED');
  assert.equal(limited.body.error.requestId, limited.headers['x-request-id']);
  assert.ok(Number(limited.headers['retry-after']) > 0);
  assert.equal(limited.headers['access-control-allow-origin'], origin);
  assert.deepEqual(new Set(limited.headers['access-control-expose-headers'].toLowerCase().split(',').map(v => v.trim())),
    new Set(['retry-after', 'x-request-id']));
  await api.get('/health').expect(200);
  assert.equal(provider.mock.callCount(), 0);
});
