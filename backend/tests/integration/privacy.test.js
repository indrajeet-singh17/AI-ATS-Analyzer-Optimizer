const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider, env } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { mockCoaching } = require('../fixtures/validCoaching');

test('explicit local mode avoids AI and explicit AI mode receives filtered content with unchanged scores', async () => {
  const buffer = await word(['Name: Priya Sharma', 'Email: private@example.org', 'Phone: 555-123-4567',
    'Experience', 'Software Engineer', '• Reviewed React reports.', 'Skills: React, SQL']);
  const api = client();
  const jd = 'Required skills: React\nContact: recruiter@example.org';
  const upload = mode => api.post('/api/resume/analyze').field('analysisMode', mode)
    .field('jobDescription', jd).attach('resume', buffer, 'private-name.docx');
  provider.mock.resetCalls();
  const local = await upload('local').expect(200);
  assert.equal(local.body.meta.analysisMode, 'local');
  assert.equal(provider.mock.callCount(), 0);
  assert.equal(local.headers['cache-control'], 'no-store');
  provider.mock.mockImplementation(mockCoaching);
  const ai = await upload('ai_assisted').expect(200);
  assert.equal(ai.body.meta.analysisMode, 'complete');
  assert.equal(provider.mock.callCount(), 1);
  const prompt = provider.mock.calls[0].arguments[2];
  assert.doesNotMatch(prompt, /Priya Sharma|private@example|recruiter@example|555-123-4567|private-name\.docx/);
  assert.match(prompt, /Required skills: React/);
  assert.equal(ai.body.data.resumeQualityScore, local.body.data.resumeQualityScore);
  assert.equal(ai.body.data.jobMatchScore, local.body.data.jobMatchScore);
  assert.doesNotMatch(JSON.stringify(ai.body), /Priya Sharma|private@example|private-name\.docx/);
  provider.mock.mockImplementation(async () => { throw Object.assign(new Error('key: ' + env.OPENROUTER_API_KEY), { status: 401 }); });
  const failed = await upload('ai_assisted').expect(200);
  assert.equal(failed.body.meta.analysisMode, 'partial');
  assert.ok(!JSON.stringify(failed.body).includes(env.OPENROUTER_API_KEY));
});
