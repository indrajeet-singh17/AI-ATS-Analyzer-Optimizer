const { test, mock } = require('node:test');
const assert = require('node:assert/strict');

const create = mock.fn();
let constructorOptions;
class MockOpenAI {
  constructor(options) {
    constructorOptions = options;
    this.chat = { completions: { create } };
  }
}
require.cache[require.resolve('openai')] = { loaded: true, exports: MockOpenAI };
require.cache[require.resolve('../../src/config/env')] = {
  loaded: true,
  exports: { OPENROUTER_API_KEY: 'fixture-only', OPENROUTER_BASE_URL: 'https://example.invalid', FRONTEND_URL: 'http://localhost:5173' }
};
process.env.OPENAI_LOG = 'debug';
const { callOpenRouterModel } = require('../../src/services/openrouter.client');

test('client disables SDK retries and forwards model deadline, signal and JSON mode', async () => {
  assert.equal(constructorOptions.logLevel, 'off');
  const controller = new AbortController();
  create.mock.mockImplementation(async () => ({ choices: [{ message: { content: ' {} ' }, finish_reason: 'stop' }] }));
  assert.equal(await callOpenRouterModel('fixture-model', 'system', 'user', 1200, controller.signal), '{}');
  const [body, options] = create.mock.calls[0].arguments;
  assert.equal(constructorOptions.maxRetries, 0);
  assert.equal(options.maxRetries, 0);
  assert.equal(options.timeout, 1200);
  assert.equal(options.signal, controller.signal);
  assert.deepEqual(body.provider, { allow_fallbacks: false, require_parameters: true });
  assert.deepEqual(body.response_format, { type: 'json_object' });
});

test('SDK diagnostics are classified without retaining raw provider payloads', async () => {
  create.mock.mockImplementation(async () => {
    throw Object.assign(new Error('private request containing fixture-only'), { status: 429, headers: { 'retry-after': '1', authorization: 'fixture-only' } });
  });
  await assert.rejects(callOpenRouterModel('m', 's', 'u', 100), error => {
    assert.equal(error.category, 'rate_limit');
    assert.equal(error.retryAfterMs, 1000);
    assert.doesNotMatch(error.message + JSON.stringify(error), /private request|fixture-only|authorization/);
    return true;
  });
});

test('client rejects empty, truncated and embedded upstream failures', async () => {
  for (const response of [
    { choices: [] },
    { choices: [{ message: { content: '{}' }, finish_reason: 'length' }] },
    { choices: [{ message: { content: '{}' }, finish_reason: 'content_filter' }] }
  ]) {
    create.mock.mockImplementation(async () => response);
    await assert.rejects(callOpenRouterModel('m', 's', 'u', 100), { category: 'invalid_response' });
  }
  create.mock.mockImplementation(async () => ({ error: { code: 429, message: 'private provider data' } }));
  await assert.rejects(callOpenRouterModel('m', 's', 'u', 100), { status: 429, message: 'Upstream response error' });
});
