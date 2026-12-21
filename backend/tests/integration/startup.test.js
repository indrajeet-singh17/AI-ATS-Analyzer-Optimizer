const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

test('invalid production configuration stops startup without logging credential values', () => {
  const result = spawnSync(process.execPath, ['src/server.js'], {
    cwd: path.resolve(__dirname, '../..'), encoding: 'utf8', timeout: 8000,
    env: { ...process.env, NODE_ENV: 'production', PORT: 'private-invalid-port',
      FRONTEND_URL: 'https://app.example.invalid', OPENROUTER_API_KEY: 'synthetic-private-token' }
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /INVALID_CONFIGURATION/);
  assert.match(result.stderr, /PORT/);
  assert.doesNotMatch(result.stderr + result.stdout, /private-invalid-port|synthetic-private-token/);
});
