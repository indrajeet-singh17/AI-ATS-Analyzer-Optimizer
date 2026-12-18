const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api } = require('../helpers/testApp');

test('health reports service and timestamp', async () => {
  const { body } = await api.get('/health').expect(200);
  assert.equal(body.status, 'ok');
  assert.equal(body.service, 'AI Resume Analyzer API');
  assert.ok(Number.isFinite(Date.parse(body.timestamp)));
});
