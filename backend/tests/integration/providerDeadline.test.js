const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');
const request = require('supertest');
const { client, env, provider } = require('../helpers/testApp');
const { createApp } = require('../../src/app');
const { docx } = require('../fixtures/resumeSamples');
const { mockCoaching } = require('../fixtures/validCoaching');
const endpoint = '/api/resume/analyze';
const upload = api => api.post(endpoint).attach('resume', docx, 'fixture.docx');

test('provider deadline preserves local scoring, returns timeout warning, and releases capacity', async () => {
  const api = client({ AI_TOTAL_TIMEOUT_MS: 120, AI_MODEL_TIMEOUT_MS: 60, ANALYSIS_MAX_CONCURRENT: 1 });
  const local = (await upload(api).field('analysisMode', 'local').expect(200)).body;
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async (_model, _system, _user, _timeout, signal) => {
    return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  });
  const partial = (await upload(api).expect(200)).body;
  assert.equal(partial.meta.analysisMode, 'partial');
  assert.equal(partial.meta.aiStatus, 'unavailable');
  assert.equal(partial.meta.modelUsed, null);
  assert.ok(partial.meta.warnings.some(w => w.code === 'ANALYSIS_TIMEOUT'));
  assert.equal(partial.data.resumeQualityScore, local.data.resumeQualityScore);
  assert.deepEqual(partial.data.qualityBreakdown, local.data.qualityBreakdown);
  assert.ok(provider.mock.callCount() >= 1 && provider.mock.callCount() <= 3);
  assert.ok(provider.mock.calls.every(call => call.arguments[4].aborted));
  provider.mock.mockImplementation(mockCoaching);
  await upload(client({ ANALYSIS_MAX_CONCURRENT: 1 })).expect(200);
  await upload(api).field('analysisMode', 'local').expect(200);
});

test('terminal authentication failures do not cycle through models', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async () => { throw Object.assign(new Error('private key detail'), { status: 401 }); });
  const { body } = await upload(client()).expect(200);
  assert.equal(provider.mock.callCount(), 1);
  assert.equal(body.meta.analysisMode, 'partial');
  assert.ok(body.meta.warnings.some(w => w.code === 'AI_SERVICE_UNAVAILABLE'));
  assert.doesNotMatch(JSON.stringify(body), /private key detail/);
});

test('the overall deadline applies to document verification and extraction', async () => {
  provider.mock.resetCalls();
  const { body } = await upload(client({ ANALYSIS_DEADLINE_MS: 1 })).expect(504);
  assert.equal(body.error.code, 'ANALYSIS_TIMEOUT');
  assert.equal(provider.mock.callCount(), 0);
});

test('HTTP disconnect aborts provider work and frees the analysis slot', { timeout: 10000 }, async () => {
  const server = createApp({ ...env, ANALYSIS_MAX_CONCURRENT: 1 }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const started = Promise.withResolvers();
  const aborted = Promise.withResolvers();
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async (_model, _system, _user, _timeout, signal) => {
    started.resolve();
    return new Promise((resolve, reject) => signal.addEventListener('abort', () => {
      aborted.resolve(signal.reason);
      reject(signal.reason);
    }, { once: true }));
  });
  const boundary = 'fixture-boundary';
  const multipart = Buffer.concat([
    Buffer.from('--' + boundary + '\r\nContent-Disposition: form-data; name="resume"; filename="fixture.docx"\r\nContent-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document\r\n\r\n'),
    docx, Buffer.from('\r\n--' + boundary + '--\r\n')
  ]);
  const req = http.request({
    host: '127.0.0.1', port: server.address().port, method: 'POST', path: endpoint,
    headers: { 'Content-Type': 'multipart/form-data; boundary=' + boundary, 'Content-Length': multipart.length }
  });
  req.on('error', () => {});
  try {
    req.end(multipart);
    await started.promise;
    req.destroy();
    assert.equal((await aborted.promise).category, 'cancelled');
    let result;
    for (let attempt = 0; attempt < 20; attempt++) {
      result = await upload(request(server)).field('analysisMode', 'local');
      if (result.status === 200) break;
      assert.equal(result.body.error.code, 'ANALYSIS_BUSY');
      await delay(20);
    }
    assert.equal(result.status, 200);
    assert.equal(provider.mock.callCount(), 1);
  } finally {
    req.destroy();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
