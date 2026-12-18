const { test } = require('node:test');
const assert = require('node:assert/strict');
const { api, provider } = require('../helpers/testApp');
const { docx, makePdf } = require('../fixtures/resumeSamples');
const handler = require('../../src/middlewares/errorHandler.middleware');
const endpoint = '/api/resume/analyze';

test('unexpected exception fields are never copied to the browser', () => {
  const err = Object.assign(new Error('sensitive'), { code: 'PRIVATE', status: 401 });
  const res = {
    status(value) { assert.equal(value, 500); return this; },
    json(data) {
      assert.equal(data.error.code, 'INTERNAL_SERVER_ERROR');
      assert.equal(data.error.requestId, 'fixture');
      assert.doesNotMatch(JSON.stringify(data), /sensitive|PRIVATE|stack/);
    }
  };
  handler(err, { id: 'fixture' }, res);
});

test('short text receives a safe 422 without assuming a scan', async () => {
  const { body } = await api.post(endpoint).attach('resume', makePdf('Short'), 'blank.pdf').expect(422);
  assert.equal(body.error.code, 'INSUFFICIENT_TEXT');
  assert.match(body.error.message, /enough readable text/);
});

test('invalid fields and malformed requests never reach analysis', async () => {
  await api.post(endpoint).send({ resume: 'invalid' }).expect(400);
  await api.post(endpoint).set('Content-Type', 'multipart/form-data').send('broken').expect(400);
  await api.post(endpoint).field('other', 'x').attach('resume', docx, 'test.docx').expect(400);
  await api.post(endpoint).field('jobDescription', ['x','y']).attach('resume', docx, 'test.docx').expect(400);
  assert.equal(provider.mock.callCount(), 0);
});
