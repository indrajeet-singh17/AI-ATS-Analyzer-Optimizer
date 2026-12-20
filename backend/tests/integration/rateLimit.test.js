const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const { client, provider } = require('../helpers/testApp');
const { docx } = require('../fixtures/resumeSamples');
const { mockCoaching } = require('../fixtures/validCoaching');
const endpoint = '/api/resume/analyze';
const upload = api => api.post(endpoint).attach('resume', docx, 'fixture.docx');

test('general quota ignores spoofed forwarded addresses and expires', async () => {
  const api = client({ API_MAX_REQUESTS: 1, API_WINDOW_MS: 500 });
  await api.get('/health').set('X-Forwarded-For', '192.0.2.1').expect(200);
  const { headers, body } = await api.get('/health').set('X-Forwarded-For', '192.0.2.2').expect(429);
  assert.ok(headers['retry-after']);
  assert.equal(body.error.code, 'RATE_LIMIT_EXCEEDED');
  assert.equal(body.error.requestId, headers['x-request-id']);
  await delay(550);
  await api.get('/health').expect(200);
});

test('one configured proxy hop uses the nearest forwarded client', async () => {
  const api = client({ TRUST_PROXY_HOPS: 1, API_MAX_REQUESTS: 1 });
  await api.get('/health').set('X-Forwarded-For', '192.0.2.1').expect(200);
  await api.get('/health').set('X-Forwarded-For', '192.0.2.2').expect(200);
  await api.get('/health').set('X-Forwarded-For', '192.0.2.3, 192.0.2.2').expect(429);
});

test('analysis quota acts before parsing and does not exhaust health quota', async () => {
  const api = client({ ANALYSIS_MAX_REQUESTS: 1 });
  await api.post(endpoint).expect(400);
  await upload(api).expect(429);
  await api.get('/health').expect(200);
  assert.equal(provider.mock.callCount(), 0);
});

test('busy requests skip the provider and slots recover after success and errors', { timeout: 10000 }, async () => {
  const api = client({ ANALYSIS_MAX_CONCURRENT: 1 });
  const started = Promise.withResolvers();
  const pending = Promise.withResolvers();
  provider.mock.resetCalls();
  let valid;
  provider.mock.mockImplementation(async (...args) => {
    valid = await mockCoaching(...args);
    started.resolve();
    return pending.promise;
  });
  const first = upload(api).expect(200).then(result => result);
  await started.promise;
  try {
    const { body } = await upload(api).expect(503);
    assert.equal(body.error.code, 'ANALYSIS_BUSY');
    assert.equal(provider.mock.callCount(), 1);
  } finally {
    pending.resolve(valid);
    await first;
  }
  await api.post(endpoint).expect(400);
  provider.mock.mockImplementation(async () => { throw new Error('private failure'); });
  await upload(api).expect(200).expect(res => {
    assert.equal(res.body.meta.analysisMode, 'partial');
    assert.ok(res.body.meta.warnings.some(warning => warning.code === 'AI_SERVICE_UNAVAILABLE'));
  });
  provider.mock.mockImplementation(mockCoaching);
  await upload(api).expect(200);
});

test('disconnect releases pending uploads but cannot free active model slots early', () => {
  const { EventEmitter } = require('node:events');
  const reserve = require('../../src/middlewares/rateLimit.middleware').capacity(1);
  function acquire(expected) {
    const res = Object.assign(new EventEmitter(), { locals: {} });
    reserve({}, res, err => assert.equal(err?.code, expected));
    return res;
  }
  acquire().emit('close');
  const running = acquire();
  const release = running.locals.startAnalysis();
  running.emit('close');
  acquire('ANALYSIS_BUSY');
  release();
  acquire().emit('finish');
});
