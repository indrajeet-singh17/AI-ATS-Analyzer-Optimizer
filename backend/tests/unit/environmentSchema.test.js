const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseEnvironment } = require('../../src/schemas/environment.schema');
const prod = { NODE_ENV: 'production', FRONTEND_URL: 'https://app.example/', OPENROUTER_API_KEY: 'fixture-only' };

test('local defaults require no secrets and production normalizes exact origins', () => {
  assert.equal(parseEnvironment({}).PORT, 5000);
  const env = parseEnvironment({ ...prod, ADDITIONAL_ORIGINS: 'https://one.example, https://two.example/' });
  assert.equal(env.FRONTEND_URL, 'https://app.example');
  assert.deepEqual(env.ADDITIONAL_ORIGINS, ['https://one.example', 'https://two.example']);
});

test('production requires explicit frontend and usable credentials', () => {
  assert.throws(() => parseEnvironment({ NODE_ENV: 'production' }), /FRONTEND_URL.*OPENROUTER_API_KEY/);
  assert.throws(() => parseEnvironment({ ...prod, OPENROUTER_API_KEY: 'dummy_key' }), /OPENROUTER_API_KEY/);
});

test('invalid settings fail with field names only', () => {
  for (const [key, value] of [
    ['PORT', '65536'], ['NODE_ENV', 'prod'], ['FRONTEND_URL', 'https://app.example/path'],
    ['ADDITIONAL_ORIGINS', '*'], ['API_MAX_REQUESTS', '0'], ['ANALYSIS_WINDOW_MS', '-1'],
    ['ANALYSIS_MAX_CONCURRENT', '1.5'], ['TRUST_PROXY_HOPS', 'true'],
    ['OPENROUTER_BASE_URL', 'private-invalid'], ['OPENROUTER_BASE_URL', 'http://example.com']
  ]) {
    assert.throws(() => parseEnvironment({ ...prod, [key]: value }), error => {
      assert.ok(error.message.includes(key));
      assert.doesNotMatch(error.message, /fixture-only|private-invalid/);
      return true;
    });
  }
});
