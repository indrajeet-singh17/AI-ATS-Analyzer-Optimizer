const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assertScoredAnalysis } = require('../helpers/scoringAssertions');
const { docx, makePdf, renamed, generic } = require('../fixtures/documents/documentFixtures');
const { client, provider } = require('../helpers/testApp');
const valid = require('../fixtures/validAnalysis.json');
const { mockCoaching } = require('../fixtures/validCoaching');
const api = client({ ANALYSIS_MAX_REQUESTS: 50, ANALYSIS_MAX_CONCURRENT: 1 });
const post = () => api.post('/api/resume/analyze');

for (const [filename, buffer, type, status, code] of [
  ['cv.pdf', Buffer.alloc(0), generic, 400, 'EMPTY_FILE'],
  ['cv.doc', docx, 'application/msword', 415, 'UNSUPPORTED_FILE_TYPE'],
  ['cv.txt', makePdf(), 'application/pdf', 415, 'UNSUPPORTED_FILE_TYPE'],
  ['cv.docx', makePdf(), generic, 415, 'FILE_TYPE_MISMATCH'],
  ['cv.pdf', docx, generic, 415, 'FILE_TYPE_MISMATCH'],
  ['cv.pdf', makePdf(), 'text/plain', 415, 'FILE_TYPE_MISMATCH'],
  ['cv.pdf', Buffer.from('private'), 'application/pdf', 422, 'INVALID_DOCUMENT'],
  ['cv.docx', renamed('word/document.bin'), generic, 422, 'INVALID_DOCUMENT']
]) {
  test(filename + ' ' + type + ' returns ' + code, async () => {
    provider.mock.resetCalls();
    const { body, headers } = await post().attach('resume', buffer, { filename, contentType: type }).expect(status);
    assert.equal(body.error.code, code);
    assert.equal(body.error.requestId, headers['x-request-id']);
    assert.doesNotMatch(body.error.message, /private|zipfile|stack/i);
    assert.equal(provider.mock.callCount(), 0);
  });
}

test('multipart restrictions reject extra files, wrong field and excessive fields before AI', async () => {
  provider.mock.resetCalls();
  await post().attach('resume', docx, 'a.docx').attach('resume', docx, 'b.docx').expect(400);
  await post().attach('other', docx, 'a.docx').expect(400);
  await post().field('jobDescription', 'x'.repeat(20001)).attach('resume', docx, 'a.docx').expect(400);
  await post().field('jobDescription', 'a').field('other', 'b').attach('resume', docx, 'a.docx').expect(400);
  assert.equal(provider.mock.callCount(), 0);
});

test('rejections release capacity for valid uppercase files without a JD', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(mockCoaching);
  for (const [filename, buffer] of [['cv.PDF', makePdf()], ['cv.DOCX', docx]]) {
    const { body } = await post().attach('resume', buffer, { filename, contentType: generic }).expect(200);
    assertScoredAnalysis(body, valid);
  }
  assert.equal(provider.mock.callCount(), 2);
});
