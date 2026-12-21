const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { prepareProviderContent } = require('../../src/services/privacy.service');
const logger = require('../../src/utils/logger');
const { runModelFallback } = require('../../src/services/modelFallback.service');
const { MODEL_PRIORITY_LIST } = require('../../src/config/aiModels.config');

const requestId = 'aabbccdd-1234-4234-9234-aabbccddeeff';

test('provider content omits contact details while original evidence and Unicode survive', () => {
  const sourceText = [
    'Contact information', 'Name: José García', 'Address: 12 Orchard Road',
    'Email: private@example.org', 'Phone: +1 555-123-4567', 'https://github.com/private-name',
    'Experience', 'Software Engineer', '• Reduced latency by 35% for 10,000 users.',
    '• Supported José García during a migration.',
    '• Contacted person@example.org about a project.',
    'Skills: React, C++, .NET', 'Projects', '• Created a Zürich dashboard.'
  ].join('\n');
  const profile = extractResumeProfile({ text: sourceText, warnings: [] });
  const original = structuredClone(profile);
  const filtered = prepareProviderContent(profile, 'Required skills: React\nEmail: recruiter@example.org\nJosé García');
  assert.deepEqual(profile, original);
  const transmitted = JSON.stringify({ ...filtered, sources: [...filtered.sources.values()] });
  assert.doesNotMatch(transmitted, /José García|Orchard Road|private@example|person@example|555-123-4567|github\.com|recruiter@example/);
  assert.match(transmitted, /Reduced latency by 35% for 10,000 users/);
  assert.match(transmitted, /React, C\+\+, .NET/);
  assert.match(transmitted, /Zürich dashboard/);
  assert.equal(filtered.sources.get('line-8').original, 'Reduced latency by 35% for 10,000 users.');
  assert.equal(filtered.sources.has('line-9'), false);
  assert.equal(filtered.jobDescription, 'Required skills: React');
});

test('unlabeled contact header and repeated name stay out of external text and sources', () => {
  const profile = extractResumeProfile({ text: 'Müller François\nname@example.org\nExperience\n• Built SQL reports.\n• Assisted Müller François.', warnings: [] });
  const result = prepareProviderContent(profile, '');
  assert.doesNotMatch(JSON.stringify([result.resumeText, ...result.sources.values()]), /Müller François|name@example/);
  assert.equal(result.sources.get('line-3').original, 'Built SQL reports.');
});

test('unlabeled name and city-region header above contact details stay out of provider prompts', () => {
  const profile = extractResumeProfile({ text: 'Example Candidate\nExample City, Example Region\ncontact@example.invalid\nProjects\n• Built SQL reports.', warnings: [] });
  const result = prepareProviderContent(profile, 'Required skills: SQL');
  assert.doesNotMatch(JSON.stringify([result.resumeText, ...result.sources.values()]), /Example Candidate|Example City|Example Region|contact@example/);
  assert.match(result.resumeText, /Built SQL reports/);
  assert.equal(result.jobDescription, 'Required skills: SQL');
});

test('structured logs drop raw messages, buffers, filenames and unapproved metadata values', t => {
  const records = [];
  for (const level of ['log', 'warn', 'error']) t.mock.method(console, level, value => records.push(JSON.parse(value)));
  logger.info('Resume analysis completed', {
    requestId, format: 'docx', byteSize: 3456, processingTimeMs: 90, mode: 'local',
    filename: 'private-name.docx', resumeText: 'private-text', jobDescription: 'private-job',
    apiKey: 'private-key', buffer: Buffer.from('private-buffer'), prompt: 'private-prompt',
    response: 'private-response', error: new Error('private-error')
  });
  logger.warn('private-free-form-message', { requestId: 'private-id', model: 'private-model', warnings: ['private-warning'] });
  logger.extraction({ format: 'pdf', text: 'private-document', metadata: { characterCount: 125, pageCount: 1, other: 'private-meta' }, warnings: [] });
  logger.requestFailure(requestId, 503, 'AI_SERVICE_UNAVAILABLE');
  assert.equal(records.length, 4);
  assert.doesNotMatch(JSON.stringify(records), /private-/);
  assert.equal(records[0].requestId, requestId);
  assert.equal(records[0].byteSize, 3456);
  assert.equal(records[0].processingTimeMs, 90);
  assert.equal(records[1].event, 'Application event');
  assert.equal(records[2].characterCount, 125);
  assert.equal(records[3].code, 'AI_SERVICE_UNAVAILABLE');
});

test('rejected provider response logs only safe request and failure metadata', async t => {
  const records = [];
  t.mock.method(console, 'warn', value => records.push(JSON.parse(value)));
  await assert.rejects(runModelFallback({
    models: MODEL_PRIORITY_LIST, requestId,
    runtime: { totalTimeoutMs: 500, modelTimeoutMs: 200, maxRetriesPerModel: 1, retryDelayMs: 0 },
    requestModel: async () => { throw Object.assign(new Error('private upstream prompt and key'), { status: 401 }); },
    validate: () => { throw new Error('unused'); }
  }), { code: 'AI_SERVICE_UNAVAILABLE' });
  assert.equal(records.length, 1);
  assert.equal(records[0].requestId, requestId);
  assert.equal(records[0].category, 'authentication');
  assert.doesNotMatch(JSON.stringify(records), /private upstream/);
});
