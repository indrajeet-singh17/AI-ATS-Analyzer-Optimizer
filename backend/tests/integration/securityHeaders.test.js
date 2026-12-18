const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, client } = require('../helpers/testApp');

test('success and denial include defensive headers and unique server IDs', async () => {
  const ok = await api.get('/health').set('X-Request-Id', 'untrusted').expect(200);
  const denied = await api.get('/health').set('Origin', 'https://unknown.example').expect(403);
  for (const { headers } of [ok, denied]) {
    assert.equal(headers['x-powered-by'], undefined);
    assert.equal(headers['x-content-type-options'], 'nosniff');
    assert.equal(headers['x-frame-options'], 'SAMEORIGIN');
    assert.ok(headers['referrer-policy']);
    assert.ok(headers['content-security-policy']);
    assert.match(headers['x-request-id'], /^[a-f0-9-]{36}$/);
  }
  assert.notEqual(ok.headers['x-request-id'], denied.headers['x-request-id']);
  assert.equal(denied.body.error.requestId, denied.headers['x-request-id']);
});

test('HSTS is production-only', async () => {
  const prod = await client({ NODE_ENV: 'production' }).get('/health');
  assert.ok(prod.headers['strict-transport-security']);
  assert.equal((await api.get('/health')).headers['strict-transport-security'], undefined);
});
