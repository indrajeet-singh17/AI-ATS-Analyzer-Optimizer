const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, env, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { makePdf } = require('../fixtures/resumeSamples');
const { technical } = require('../fixtures/resumeProfiles');
const valid = require('../fixtures/validAnalysis.json');
const { mockCoaching } = require('../fixtures/validCoaching');
const { analysisResponseSchema } = require('../../src/schemas/analysisResponse.schema');

const api = client({ ANALYSIS_MAX_REQUESTS: 50 });
const jd = 'Required skills: React, SQL, Kotlin\nPreferred skills: Docker';
const upload = (buffer, description, mode) => {
  const req = api.post('/api/resume/analyze');
  if (description) req.field('jobDescription', description);
  if (mode) req.field('analysisMode', mode);
  return req.attach('resume', buffer, 'cv.docx');
};

test('complete, partial and local modes preserve identical verified scores and comparisons', async () => {
  const buffer = await word(technical.split('\n'));
  provider.mock.mockImplementation(mockCoaching);
  const complete = (await upload(buffer, jd).expect(200)).body;
  provider.mock.mockImplementation(async () => { throw new Error('secret upstream diagnostic'); });
  const partial = (await upload(buffer, jd).expect(200)).body;
  provider.mock.resetCalls();
  const local = (await upload(buffer, jd, 'local').expect(200)).body;
  assert.equal(provider.mock.callCount(), 0);
  assert.equal(complete.meta.analysisMode, 'complete');
  assert.equal(complete.meta.aiStatus, 'available');
  assert.equal(partial.meta.analysisMode, 'partial');
  assert.equal(partial.meta.aiStatus, 'unavailable');
  assert.equal(local.meta.analysisMode, 'local');
  assert.equal(local.meta.aiStatus, 'not_requested');
  for (const result of [complete, partial, local]) {
    assert.equal(result.meta.schemaVersion, '2.0');
    assert.equal(result.data.resumeQualityScore, 86);
    assert.equal(result.data.jobMatchScore, 61);
    assert.equal(result.data.atsScore, result.data.resumeQualityScore);
    assert.deepEqual(result.data.qualityBreakdown, complete.data.qualityBreakdown);
    assert.deepEqual(result.data.jobMatchBreakdown, complete.data.jobMatchBreakdown);
    assert.deepEqual(result.data.sectionScores, complete.data.sectionScores);
    assert.deepEqual(result.data.keywordEvidence, complete.data.keywordEvidence);
    assert.deepEqual(result.data.matchedKeywords, ['React','SQL']);
    assert.deepEqual(result.data.missingKeywords, ['Kotlin','Docker']);
    assert.equal(analysisResponseSchema.safeParse(result).success, true);
    assert.doesNotMatch(JSON.stringify(result), /sourceText|matchedText|resumeEvidence":|José García|fixture@example.org|secret upstream diagnostic/);
  }
  for (const result of [partial, local]) {
    assert.equal(result.meta.modelUsed, null);
    assert.equal(result.data.resumeSummary, null);
    assert.equal(result.data.finalRecommendation, null);
    assert.deepEqual(result.data.improvedBulletPoints, []);
    assert.deepEqual(result.data.strengths, []);
    assert.ok(result.data.skillsDetected.includes('React'));
    assert.ok(result.data.deterministicFeedback.length > 0);
  }
  assert.ok(partial.meta.warnings.some(w => w.code === 'AI_SERVICE_UNAVAILABLE'));
  assert.equal(local.meta.warnings.some(w => w.code.startsWith('AI_')), false);
});

test('no JD and unassessable JD remain distinct, with no fabricated keyword findings', async () => {
  const buffer = await word(technical.split('\n'));
  provider.mock.resetCalls();
  for (const [description, expected] of [['', 'absent'], ['Join our team!', 'insufficient']]) {
    const { body } = await upload(buffer, description, 'local').expect(200);
    assert.equal(body.data.resumeQualityScore, 86);
    assert.equal(body.data.jobMatchScore, null);
    assert.equal(body.data.jobMatchBreakdown.status, expected);
    assert.equal(body.meta.jobDescriptionProvided, !!description);
    assert.deepEqual(body.data.matchedKeywords, []);
    assert.deepEqual(body.data.missingKeywords, []);
    assert.equal(body.data.sectionScores.keywords, null);
  }
  assert.equal(provider.mock.callCount(), 0);
});

test('local mode returns an honest error for insufficient local evidence and validates request mode', async () => {
  provider.mock.resetCalls();
  const { body } = await api.post('/api/resume/analyze').field('analysisMode','local')
    .attach('resume', makePdf('Unrelated text without a recognized section or supported resume fact.'), 'cv.pdf').expect(422);
  assert.equal(body.error.code, 'INSUFFICIENT_ANALYSIS');
  const buffer = await word(technical.split('\n'));
  await upload(buffer, jd, 'invalid').expect(400);
  await api.post('/api/resume/analyze').field('analysisMode','local').field('analysisMode','ai_assisted')
    .attach('resume', buffer, 'cv.docx').expect(400);
  assert.equal(provider.mock.callCount(), 0);
});

test('missing key preserves zero job match as a genuine score', async t => {
  const previous = env.OPENROUTER_API_KEY;
  t.after(() => { env.OPENROUTER_API_KEY = previous; });
  env.OPENROUTER_API_KEY = '';
  provider.mock.resetCalls();
  const buffer = await word(technical.split('\n'));
  const { body } = await upload(buffer, 'Required skills: Patient care, Clinical documentation').expect(200);
  assert.equal(body.data.jobMatchScore, 0);
  assert.equal(body.data.jobMatchBreakdown.status, 'available');
  assert.equal(body.meta.analysisMode, 'partial');
  assert.equal(provider.mock.callCount(), 0);
});

test('partial analysis remains honest when job match is zero and resume quality cannot be assessed', async () => {
  provider.mock.resetCalls();
  provider.mock.mockImplementation(async () => { throw Object.assign(new Error('private diagnostic'), { status: 401 }); });
  const buffer = makePdf('Unrelated text without a recognized section or supported resume fact.');
  const { body } = await api.post('/api/resume/analyze').field('jobDescription', 'Required skills: React')
    .attach('resume', buffer, 'fixture.pdf').expect(200);
  assert.equal(body.meta.analysisMode, 'partial');
  assert.equal(body.data.resumeQualityScore, null);
  assert.equal(body.data.jobMatchScore, 0);
  assert.equal(body.data.sectionScores.keywords, 0);
  assert.deepEqual(body.data.missingKeywords, ['React']);
  assert.equal(body.data.resumeSummary, null);
  assert.equal(analysisResponseSchema.safeParse(body).success, true);
  assert.doesNotMatch(JSON.stringify(body), /private diagnostic/);
});
