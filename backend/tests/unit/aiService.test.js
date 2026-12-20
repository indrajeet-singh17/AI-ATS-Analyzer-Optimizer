const { test } = require('node:test');
const assert = require('node:assert/strict');
const { env, provider } = require('../helpers/testApp');
const { analyzeResumeText } = require('../../src/services/ai.service');
const { MODEL_PRIORITY_LIST } = require('../../src/config/aiModels.config');
const { text } = require('../fixtures/resumeSamples');
const { nursing, accounting } = require('../fixtures/jobDescriptions');
const { mockCoaching } = require('../fixtures/validCoaching');
const calculatedScores = { atsScore: 62, sectionScores: { skills: 50, projects: null, experience: 75, education: null, keywords: null, formatting: 100 } };
function assertVerified(result, model) {
  assert.equal(result.modelUsed, model);
  assert.equal(result.data.resumeSummary, text);
  assert.deepEqual(result.data.sectionScores, calculatedScores.sectionScores);
  assert.equal(result.data.atsScore, calculatedScores.atsScore);
  assert.deepEqual(result.data.improvedBulletPoints, []);
  assert.deepEqual(result.warnings, []);
}

test('first valid response ends the chain without a JD', async () => {
  provider.mock.mockImplementation(mockCoaching);
  const result = await analyzeResumeText(text, '', calculatedScores);
  assertVerified(result, MODEL_PRIORITY_LIST[0]);
  assert.equal(provider.mock.callCount(), 1);
  assert.match(provider.mock.calls[0].arguments[2], /Not provided/);
});

test('missing key rejects both job descriptions without provider calls', async (t) => {
  const previous = env.OPENROUTER_API_KEY;
  t.after(() => { env.OPENROUTER_API_KEY = previous; });
  env.OPENROUTER_API_KEY = '';
  provider.mock.resetCalls();
  for (const jd of [nursing, accounting]) {
    await assert.rejects(analyzeResumeText(text, jd, calculatedScores), { code: 'AI_SERVICE_UNAVAILABLE', statusCode: 503 });
  }
  assert.equal(provider.mock.callCount(), 0);
});

test('exhausting all models rejects the analysis', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async () => { throw new Error('mock outage'); });
  await assert.rejects(analyzeResumeText(text, nursing, calculatedScores), { code: 'AI_SERVICE_UNAVAILABLE' });
  assert.deepEqual(provider.mock.calls.map(call => call.arguments[0]), MODEL_PRIORITY_LIST);
});

test('invalid first result advances to the next valid model', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(mockCoaching);
  provider.mock.mockImplementationOnce(async () => '{}');
  const result = await analyzeResumeText(text, nursing, calculatedScores);
  assert.equal(provider.mock.callCount(), 2);
  assertVerified(result, MODEL_PRIORITY_LIST[1]);
});
