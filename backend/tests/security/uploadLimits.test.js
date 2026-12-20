const { test } = require('node:test');
const assert = require('node:assert/strict');
const JSZip = require('jszip');
const { client, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { multipart } = require('../../src/config/document.config');
const path = '/api/resume/analyze';

test('oversize transport, overlong JD and compressed expansion are rejected without exhausting analysis capacity', async () => {
  const api = client({ ANALYSIS_MAX_CONCURRENT: 1, ANALYSIS_MAX_REQUESTS: 20 });
  const valid = await word(['Skills: React, SQL', 'Experience', 'Software Engineer', '• Built React dashboards.']);
  const zip = await JSZip.loadAsync(valid);
  zip.file('word/media/synthetic-padding.txt', 'A'.repeat(250000));
  const compressed = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  assert.ok(compressed.length < multipart.fileSize);

  const oversized = await api.post(path).attach('resume', Buffer.alloc(multipart.fileSize + 1), 'fixture.pdf').expect(413);
  assert.equal(oversized.body.error.code, 'FILE_TOO_LARGE');
  const invalidJD = await api.post(path).field('jobDescription', 'x'.repeat(5001)).attach('resume', valid, 'fixture.docx').expect(400);
  assert.equal(invalidJD.body.error.code, 'INVALID_REQUEST');
  const expanded = await api.post(path).attach('resume', compressed, 'fixture.docx').expect(422);
  assert.equal(expanded.body.error.code, 'DOCUMENT_LIMIT_EXCEEDED');

  const result = await api.post(path).field('analysisMode', 'local').field('jobDescription', 'Required skills: React')
    .attach('resume', valid, 'fixture.docx').expect(200);
  assert.equal(result.body.meta.analysisMode, 'local');
  assert.equal(provider.mock.callCount(), 0);
});
