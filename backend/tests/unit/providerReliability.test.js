const { test } = require('node:test');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
require('../helpers/testApp');
const { runModelFallback } = require('../../src/services/modelFallback.service');
const { retryAfter } = require('../../src/utils/retryPolicy');
const { createDeadline } = require('../../src/utils/requestDeadline');
const ProviderError = require('../../src/errors/ProviderError');

const models = ['first', 'second', 'third'];
const runtime = { totalTimeoutMs: 1000, modelTimeoutMs: 400, maxRetriesPerModel: 1, retryDelayMs: 5 };
function run(requestModel, overrides = {}, parentDeadline) {
  return runModelFallback({
    models, runtime: { ...runtime, ...overrides }, parentDeadline, requestModel,
    validate(raw) {
      if (raw !== 'valid') throw new Error('invalid fixture');
      return { data: raw };
    }
  });
}
const failure = (status, headers) => Object.assign(new Error('private detail'), { status, headers });

test('retryable failures retry once per model, invalid output and missing models advance', async () => {
  const calls = [];
  const result = await run(async model => {
    calls.push(model);
    if (calls.length === 1) throw failure(503);
    if (model === 'first') return 'invalid';
    if (model === 'second') throw failure(404);
    return 'valid';
  });
  assert.deepEqual(calls, ['first', 'first', 'second', 'third']);
  assert.equal(result.modelUsed, 'third');
});

test('auth, payment, forbidden and oversized requests stop immediately', async () => {
  for (const status of [401, 402, 403, 413]) {
    let calls = 0;
    await assert.rejects(run(async () => { calls++; throw failure(status); }), { code: 'AI_SERVICE_UNAVAILABLE' });
    assert.equal(calls, 1);
  }
});

test('retry-after supports seconds, milliseconds and HTTP dates', () => {
  assert.equal(retryAfter({ 'Retry-After': '1.25' }), 1250);
  assert.equal(retryAfter(new Headers({ 'retry-after-ms': '50' })), 50);
  const now = Date.parse('2026-01-01T00:00:00Z');
  assert.equal(retryAfter({ 'retry-after': 'Thu, 01 Jan 2026 00:00:03 GMT' }, now), 3000);
  assert.equal(retryAfter({ 'retry-after': 'unknown' }), null);
});

test('rate-limit delay is honored before changing models and excessive delays stop the chain', async () => {
  const calls = [];
  let firstAttempt;
  const result = await run(async model => {
    calls.push(model);
    if (model === 'first') {
      firstAttempt = performance.now();
      throw failure(429, { 'retry-after-ms': '50' });
    }
    assert.ok(performance.now() - firstAttempt >= 45);
    return 'valid';
  }, { maxRetriesPerModel: 0 });
  assert.equal(result.modelUsed, 'second');
  assert.deepEqual(calls, ['first', 'second']);

  let count = 0;
  await assert.rejects(run(async () => {
    count++;
    throw failure(429, { 'retry-after': '60' });
  }), { code: 'AI_SERVICE_UNAVAILABLE' });
  assert.equal(count, 1);
});

test('model deadline aborts stalled transport and advances within shared budget', async () => {
  const calls = [];
  const result = await run(async (model, timeout, signal) => {
    calls.push({ model, timeout, signal });
    return model === 'first' ? new Promise(() => {}) : 'valid';
  }, { modelTimeoutMs: 45, totalTimeoutMs: 400 });
  assert.equal(result.modelUsed, 'second');
  assert.equal(calls.length, 2);
  assert.ok(calls[0].signal.aborted);
  assert.ok(calls.every(call => call.timeout > 0 && call.timeout <= 45));
});

test('shared deadline terminates a non-cooperative provider and prevents further attempts', async () => {
  const signals = [];
  await assert.rejects(run(async (_model, _timeout, signal) => {
    signals.push(signal);
    return new Promise(() => {});
  }, { totalTimeoutMs: 40, modelTimeoutMs: 200 }), { code: 'ANALYSIS_TIMEOUT' });
  assert.equal(signals.length, 1);
  assert.equal(signals[0].aborted, true);
});

test('disconnect cancels an in-flight request and prevents retry', async () => {
  const controller = new AbortController();
  const parent = createDeadline(1000, { parentSignal: controller.signal });
  let calls = 0;
  try {
    await assert.rejects(run(async (_model, _timeout, signal) => {
      calls++;
      controller.abort(new ProviderError('cancelled'));
      assert.ok(signal.aborted);
      return new Promise(() => {});
    }, {}, parent), { category: 'cancelled' });
    assert.equal(calls, 1);
  } finally {
    parent.dispose();
  }
});

test('disconnect interrupts retry-after sleep', async () => {
  const controller = new AbortController();
  const parent = createDeadline(1000, { parentSignal: controller.signal });
  let calls = 0;
  let timer;
  try {
    await assert.rejects(run(async () => {
      calls++;
      timer = setTimeout(() => controller.abort(new ProviderError('cancelled')), 10);
      throw failure(429, { 'retry-after-ms': '200' });
    }, {}, parent), { category: 'cancelled' });
    assert.equal(calls, 1);
  } finally {
    clearTimeout(timer);
    parent.dispose();
  }
});
