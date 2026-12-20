const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assertScoredAnalysis } = require('../helpers/scoringAssertions');
const { client, provider } = require('../helpers/testApp');
const { word, lines, pdf, first } = require('../fixtures/documents/multilingualFixtures');
const valid = require('../fixtures/validAnalysis.json');
const { mockCoaching } = require('../fixtures/validCoaching');
const { extraction } = require('../../src/config/document.config');
const server = client({ ANALYSIS_MAX_CONCURRENT: 1 });
const post = buffer => server.post('/api/resume/analyze').attach('resume', buffer, 'sample.pdf');

test('image-only, blank and over-limit PDFs stop before AI and free the slot', async () => {
  for (const [pages, code] of [
    [[null], 'SCANNED_DOCUMENT_UNSUPPORTED'], [[''], 'INSUFFICIENT_TEXT'],
    [Array(extraction.maxPages + 1).fill(first), 'DOCUMENT_LIMIT_EXCEEDED']
  ]) {
    const { body, headers } = await post(pdf(pages)).expect(422);
    assert.equal(body.error.code, code);
    assert.equal(body.error.requestId, headers['x-request-id']);
  }
  assert.equal(provider.mock.callCount(), 0);
});

test('timeout kills extraction before provider and releases capacity', async t => {
  const previous = extraction.timeoutMs;
  t.after(() => { extraction.timeoutMs = previous; });
  extraction.timeoutMs = 1;
  const { body } = await post(pdf()).expect(504);
  assert.equal(body.error.code, 'PARSE_TIMEOUT');
  assert.equal(provider.mock.callCount(), 0);
  extraction.timeoutMs = previous;
  provider.mock.mockImplementation(mockCoaching);
  await post(pdf()).expect(200);
});

test('multilingual DOCX reaches mocked provider without raw text in metadata', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(mockCoaching);
  const { body } = await server.post('/api/resume/analyze').field('jobDescription', 'Analyst – Zürich')
    .attach('resume', await word(), 'cv.docx').expect(200);
  const prompt = provider.mock.calls[0].arguments[2];
  for (const value of [...lines, 'Analyst – Zürich']) assert.ok(prompt.includes(value));
  assertScoredAnalysis(body, { ...valid, matchedKeywords: [], missingKeywords: [], recommendedKeywords: [] });
  assert.equal(body.meta.jobMatching.status, 'insufficient');
  assert.equal(body.meta.pageCount, null);
  assert.equal(body.meta.format, 'docx');
  assert.doesNotMatch(JSON.stringify(body.meta), /José|paragraphs|Table text/);
});
