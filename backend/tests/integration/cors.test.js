const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client } = require('../helpers/testApp');
const origin = 'https://resume.example';
const preview = 'https://approved.vercel.app';
const api = client({ NODE_ENV: 'production', FRONTEND_URL: origin, ADDITIONAL_ORIGINS: [preview] });

test('exact production origins are allowed without credentials', async () => {
  for (const site of [origin, preview]) {
    const { headers } = await api.get('/health').set('Origin', site).expect(200);
    assert.equal(headers['access-control-allow-origin'], site);
    assert.equal(headers['access-control-allow-credentials'], undefined);
  }
});

test('production rejects unlisted origins and preflights', async () => {
  for (const site of ['https://other.vercel.app', origin + '.example', 'http://localhost:5173', 'null']) {
    for (const method of ['get', 'options']) {
      const { headers } = await api[method]('/health').set('Origin', site).expect(403);
      assert.equal(headers['access-control-allow-origin'], undefined);
    }
  }
});

test('preflight permits only advertised methods and headers', async () => {
  const { headers } = await api.options('/api/resume/analyze').set('Origin', origin)
    .set('Access-Control-Request-Method', 'POST').expect(204);
  assert.equal(headers['access-control-allow-methods'], 'GET,POST');
  assert.equal(headers['access-control-allow-headers'], 'Content-Type,Accept');
});

test('originless clients and development localhost work', async () => {
  const { headers } = await api.get('/health').expect(200);
  assert.equal(headers['access-control-allow-origin'], undefined);
  await client({ NODE_ENV: 'development' }).get('/health').set('Origin', 'http://localhost:3000').expect(200);
});
