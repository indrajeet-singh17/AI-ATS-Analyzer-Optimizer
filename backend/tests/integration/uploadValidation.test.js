const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, provider } = require('../helpers/testApp');

for (const [name, status, code, file] of [
  ['missing resume', 400, 'INVALID_REQUEST'],
  ['unsupported format', 415, 'UNSUPPORTED_FILE_TYPE', ['sample.txt', Buffer.from('plain')]],
  ['oversize returns 413', 413, 'FILE_TOO_LARGE',
    ['large.pdf', Buffer.alloc(5 * 1024 * 1024 + 1)]]
]) {
  test(name, async () => {
    const req = api.post('/api/resume/analyze').field('jobDescription', 'Analyst');
    if (file) req.attach('resume', file[1], file[0]);
    const { body } = await req.expect(status);
    assert.equal(body.success, false);
    assert.equal(body.error.code, code);
    assert.ok(body.error.message);
    assert.equal(provider.mock.callCount(), 0);
  });
}
