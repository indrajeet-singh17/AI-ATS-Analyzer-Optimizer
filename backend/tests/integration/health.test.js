const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { api, env, client, provider } = require('../helpers/testApp');
const { createApp } = require('../../src/app');
const { docx } = require('../fixtures/resumeSamples');

test('health reports service and timestamp', async () => {
  const { body } = await api.get('/health').expect(200);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'AI Resume Analyzer API');
  assert.ok(Number.isFinite(Date.parse(body.timestamp)));
});

test('readiness is local, becomes unavailable while draining, and prevents new analyses', async () => {
  const app = createApp(env);
  const probe = request(app);
  await probe.get('/ready').expect('Cache-Control', 'no-store').expect(200, { status: 'ready' });
  app.locals.analysisReady = false;
  await probe.get('/health').expect(200);
  await probe.get('/ready').expect(503, { status: 'not_ready' });
  const { body } = await probe.post('/api/resume/analyze').expect(503);
  assert.equal(body.error.code, 'SERVICE_DRAINING');
  assert.equal(provider.mock.callCount(), 0);
});

test('explicitly disabled AI preserves local and honest partial results without provider requests', async () => {
  const local = client({ AI_COACHING_ENABLED: false });
  await local.get('/ready').expect(200);
  const post = () => local.post('/api/resume/analyze').attach('resume', docx, 'fixture.docx');
  const partial = (await post().expect(200)).body;
  const baseline = (await post().field('analysisMode', 'local').expect(200)).body;
  assert.equal(partial.meta.analysisMode, 'partial');
  assert.equal(baseline.meta.analysisMode, 'local');
  assert.equal(partial.data.resumeQualityScore, baseline.data.resumeQualityScore);
  assert.equal(provider.mock.callCount(), 0);
});
