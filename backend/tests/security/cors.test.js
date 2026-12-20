const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const path = '/api/resume/analyze';

test('production origin checks and preflights protect the actual multipart endpoint before quota or processing', async () => {
  const origin = 'https://resume.example.invalid';
  const api = client({ NODE_ENV: 'production', FRONTEND_URL: origin, API_MAX_REQUESTS: 1 });
  const fixture = await word(['Skills: React, SQL', 'Experience', 'Software Engineer', '• Built React dashboards.']);
  await api.options(path).set('Origin', origin).set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'content-type').expect(204);
  const denied = await api.post(path).set('Origin', 'https://resume.example.invalid.attacker.invalid')
    .attach('resume', fixture, 'fixture.docx').expect(403);
  assert.equal(denied.body.error.code, 'ORIGIN_DENIED');
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
  const approved = await api.post(path).set('Origin', origin).field('analysisMode', 'local')
    .attach('resume', fixture, 'fixture.docx').expect(200);
  assert.equal(approved.headers['access-control-allow-origin'], origin);
  assert.equal(approved.headers['access-control-allow-credentials'], undefined);
  assert.equal(approved.headers['cache-control'], 'no-store');
  assert.equal(approved.body.meta.analysisMode, 'local');
  assert.equal(provider.mock.callCount(), 0);
});
