const { mock } = require('node:test');
const request = require('supertest');

// Install the boundary before requiring Express or any analysis modules.
// Each test file runs in its own Node process. Never load dotenv or the SDK.
function substitute(id, exports) {
  const filename = require.resolve(id);
  if (require.cache[filename]) throw new Error('Test boundary loaded too late: ' + id);
  require.cache[filename] = { id: filename, filename, loaded: true, exports };
}

const { parseEnvironment } = require('../../src/schemas/environment.schema');
const env = parseEnvironment({ NODE_ENV: 'test', OPENROUTER_API_KEY: 'fixture-only' });
const provider = mock.fn(async () => { throw new Error('Unexpected test provider request'); });
const logger = Object.fromEntries(['info', 'warn', 'error', 'requestFailure', 'extraction'].map(method => [method, mock.fn()]));
substitute('../../src/config/env', env);
substitute('../../src/services/openrouter.client', { callOpenRouterModel: provider });
substitute('../../src/utils/logger', logger);

const app = require('../../src/app');
function client(settings = {}) {
  return request(app.createApp({ ...env, ...settings }));
}
module.exports = { api: request(app), provider, env, client, logger };
