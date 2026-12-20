const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider, logger } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');

test('provider failure keeps applicant details, filenames, prompts and diagnostics out of operational logs and responses', async () => {
  const buffer = await word(['Name: Synthetic Applicant', 'Email: privacy-fixture@example.invalid',
    'Experience', 'Software Engineer', '• Built React dashboards.', 'Skills: React, SQL']);
  provider.mock.mockImplementation(async () => {
    throw Object.assign(new Error('private-provider-diagnostic fixture-key-only'), { status: 401 });
  });
  const result = await client().post('/api/resume/analyze').field('analysisMode', 'ai_assisted')
    .field('jobDescription', 'Required skills: React\nEmail: recruiter-fixture@example.invalid')
    .attach('resume', buffer, 'private-file-name.docx').expect(200);
  assert.equal(result.body.meta.analysisMode, 'partial');
  assert.equal(provider.mock.callCount(), 1);
  const forbidden = /Synthetic Applicant|privacy-fixture|recruiter-fixture|private-file-name|private-provider-diagnostic|fixture-key-only/;
  assert.doesNotMatch(provider.mock.calls[0].arguments[2], forbidden);
  assert.doesNotMatch(JSON.stringify(result.body), forbidden);
  const logArguments = Object.values(logger).flatMap(method => method.mock.calls.map(call => call.arguments));
  assert.doesNotMatch(JSON.stringify(logArguments), forbidden);
  assert.doesNotMatch(JSON.stringify(logArguments), /Built React dashboards|Required skills: React|SOURCE REFERENCES JSON/);
  assert.ok(logger.extraction.mock.callCount() > 0);
  assert.ok(logger.warn.mock.calls.some(call => call.arguments[1]?.category === 'authentication'));
  assert.equal(result.headers['cache-control'], 'no-store');
});
