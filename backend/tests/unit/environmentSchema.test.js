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

test('production can explicitly disable coaching but still requires secure origins', () => {
  const config = parseEnvironment({ ...prod, OPENROUTER_API_KEY: '', AI_COACHING_ENABLED: 'false' });
  assert.equal(config.AI_COACHING_ENABLED, false);
  assert.equal(config.REQUEST_RECEIVE_TIMEOUT_MS, 25000);
  assert.equal(config.SHUTDOWN_GRACE_MS, 65000);
  assert.throws(() => parseEnvironment({ ...prod, FRONTEND_URL: 'http://app.example' }), /FRONTEND_URL/);
  assert.throws(() => parseEnvironment({ ...prod, ADDITIONAL_ORIGINS: 'http://app.example' }), /ADDITIONAL_ORIGINS/);
  for (const [key, value] of [['AI_COACHING_ENABLED', 'yes'], ['REQUEST_RECEIVE_TIMEOUT_MS', '30001'], ['SHUTDOWN_GRACE_MS', '999']]) {
    assert.throws(() => parseEnvironment({ ...prod, [key]: value }), new RegExp(key));
  }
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

test('AI deadlines, retry counts and model chain are bounded and configurable', () => {
  const defaults = parseEnvironment({});
  assert.equal(defaults.ANALYSIS_DEADLINE_MS, 60000);
  assert.equal(defaults.AI_TOTAL_TIMEOUT_MS, 40000);
  assert.equal(defaults.AI_MODEL_TIMEOUT_MS, 15000);
  assert.equal(defaults.AI_MAX_RETRIES_PER_MODEL, 1);
  assert.equal(defaults.OPENROUTER_MODELS.length, 3);
  assert.deepEqual(parseEnvironment({ OPENROUTER_MODELS: defaults.OPENROUTER_MODELS[1] }).OPENROUTER_MODELS,
    [defaults.OPENROUTER_MODELS[1]]);
  for (const [key, value] of [
    ['AI_TOTAL_TIMEOUT_MS', '45001'], ['AI_MODEL_TIMEOUT_MS', '15001'],
    ['AI_MAX_RETRIES_PER_MODEL', '2'], ['ANALYSIS_DEADLINE_MS', '60001'],
    ['OPENROUTER_MODELS', 'unverified/model'], ['OPENROUTER_MODELS', Array(2).fill(defaults.OPENROUTER_MODELS[0]).join(',')]
  ]) assert.throws(() => parseEnvironment({ [key]: value }), new RegExp(key));
  assert.throws(() => parseEnvironment({ AI_TOTAL_TIMEOUT_MS: '10000' }), /AI_MODEL_TIMEOUT_MS/);
  assert.throws(() => parseEnvironment({ ANALYSIS_DEADLINE_MS: '30000' }), /AI_TOTAL_TIMEOUT_MS/);
});
