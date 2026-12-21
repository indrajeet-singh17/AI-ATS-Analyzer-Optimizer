const { test, mock } = require('node:test');
const assert = require('node:assert/strict');

test('installed SDK sends the expected request only through mocked fetch', async t => {
  require.cache[require.resolve('../../src/config/env')] = {
    loaded: true,
    exports: { OPENROUTER_API_KEY: 'fixture-only', OPENROUTER_BASE_URL: 'https://example.invalid/v1', FRONTEND_URL: 'https://frontend.example.invalid' }
  };
  const fetch = mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({
    choices: [{ message: { content: '{}' }, finish_reason: 'stop' }]
  }), { status: 200, headers: { 'content-type': 'application/json' } }));
  t.after(() => fetch.mock.restore());
  const { callOpenRouterModel } = require('../../src/services/openrouter.client');
  assert.equal(await callOpenRouterModel('fixture-model', 'fixture system', 'fixture user', 1200), '{}');
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(String(url), 'https://example.invalid/v1/chat/completions');
  const headers = new Headers(options.headers);
  assert.equal(headers.get('authorization'), 'Bearer fixture-only');
  assert.equal(headers.get('http-referer'), 'https://frontend.example.invalid');
  assert.deepEqual(JSON.parse(options.body).provider, { allow_fallbacks: false, require_parameters: true });
});
