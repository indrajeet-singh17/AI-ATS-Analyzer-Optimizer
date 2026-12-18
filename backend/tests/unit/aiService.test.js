const { test } = require('node:test');
const assert = require('node:assert/strict');
const { env, provider } = require('../helpers/testApp');
const { analyzeResumeText } = require('../../src/services/ai.service');
const { MODEL_PRIORITY_LIST } = require('../../src/config/aiModels.config');
const { text } = require('../fixtures/resumeSamples');
const { nursing, accounting } = require('../fixtures/jobDescriptions');
const valid = require('../fixtures/validAnalysis.json');

test('first valid response ends the chain without a JD', async () => {
  provider.mock.mockImplementation(async () => JSON.stringify(valid));
  const result = await analyzeResumeText(text);
  assert.deepEqual(result, { modelUsed: MODEL_PRIORITY_LIST[0], data: valid });
  assert.equal(provider.mock.callCount(), 1);
  assert.match(provider.mock.calls[0].arguments[2], /Not provided/);
});

test('KNOWN DEFECT: missing key synthesizes the same analysis for unrelated jobs', async (t) => {
  const previous = env.OPENROUTER_API_KEY;
  t.after(() => { env.OPENROUTER_API_KEY = previous; });
  env.OPENROUTER_API_KEY = '';
  provider.mock.resetCalls();
  const first = await analyzeResumeText(text, nursing);
  assert.deepEqual(first, await analyzeResumeText(text, accounting));
  assert.equal(first.data.atsScore, 70 + text.length % 20);
  assert.equal(first.modelUsed, 'openrouter/synthesized-fallback');
  assert.equal(provider.mock.callCount(), 0);
});

test('KNOWN DEFECT: exhausting all models returns synthetic achievements', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async () => { throw new Error('mock outage'); });
  const result = await analyzeResumeText(text, nursing);
  assert.deepEqual(provider.mock.calls.map(call => call.arguments[0]), MODEL_PRIORITY_LIST);
  assert.equal(result.modelUsed, 'openrouter/synthesized-fallback');
  assert.match(result.data.improvedBulletPoints[0].improved, /40\+ critical bugs/);
});
