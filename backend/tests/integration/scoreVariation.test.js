const { test } = require('node:test');
const assert = require('node:assert/strict');
const scoringService = require('../../src/services/scoring.service');
const jobService = require('../../src/services/jobDescription.service');
const score = scoringService.scoreAnalysis;
const extractJob = jobService.extractJobProfile;
let observed;
let observedJob;
scoringService.scoreAnalysis = (profile, document, comparison) => {
  const result = score(profile, document, comparison);
  observed = { profile, document, comparison, result };
  return result;
};
jobService.extractJobProfile = description => {
  const profile = extractJob(description);
  observedJob = { description, profile };
  return profile;
};
const { client, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { resumes, jobs, repeatedStrong } = require('../fixtures/scoreVariation');
const { analysisResponseSchema } = require('../../src/schemas/analysisResponse.schema');

const expectedJob = (resume, job) => resume.matches[job.name] ||
  { matched: [], missing: [], contextual: null, score: null };
const categoryScores = breakdown => breakdown.categories.map(category => category.score);

test('each upload and job description reaches extraction, scoring and the independent API fields', async () => {
  const api = client({ ANALYSIS_MAX_REQUESTS: 30 });
  const requestIds = new Set();
  const results = new Map();
  async function upload(resume, job, lines = resume.lines) {
    const buffer = await word(lines);
    const request = api.post('/api/resume/analyze').field('analysisMode', 'local');
    if (job.description) request.field('jobDescription', job.description);
    const response = await request.attach('resume', buffer, 'synthetic.docx').expect(200);
    const { body, headers } = response;
    const { profile, document, comparison, result } = observed;
    const expected = expectedJob(resume, job);
    assert.equal(headers['cache-control'], 'no-store');
    assert.ok(headers['x-request-id'] && !requestIds.has(headers['x-request-id']));
    requestIds.add(headers['x-request-id']);
    assert.deepEqual(document.text.split(/\n+/), [...lines, 'Table text']);
    assert.equal(profile.sourceText, document.text);
    assert.deepEqual(profile.skills.map(skill => skill.canonicalName).sort(), [...resume.skills].sort());
    assert.equal(profile.achievements.length >= resume.achievements, true);
    if (lines === resume.lines) {
      assert.equal(profile.achievements.length, resume.achievements);
      assert.equal(profile.metrics.length, resume.metrics);
    }
    assert.equal(observedJob.description, job.description);
    assert.equal(observedJob.profile.sourceText, job.description);
    assert.deepEqual(observedJob.profile.requirements.map(item => item.term), job.skills);
    assert.ok(observedJob.profile.requirements.every(item => item.priority === 'required' && !item.ambiguous));
    assert.deepEqual(comparison.requirements.filter(item => item.status === 'matched').map(item => item.requirement.term), expected.matched);
    assert.deepEqual(comparison.requirements.filter(item => item.status === 'missing').map(item => item.requirement.term), expected.missing);
    const jobCategories = [job.skills.length ? 100 * expected.matched.length / job.skills.length : null,
      null, null, null, null, expected.contextual];
    assert.deepEqual(categoryScores(result.qualityBreakdown), resume.quality);
    assert.deepEqual(categoryScores(result.jobMatchBreakdown), jobCategories);
    assert.equal(result.qualityBreakdown.applicableWeight, 100);
    assert.equal(result.resumeQualityScore, resume.score);
    assert.equal(result.jobMatchScore, expected.score);
    assert.equal(analysisResponseSchema.safeParse(body).success, true);
    assert.equal(body.data.resumeQualityScore, resume.score);
    assert.equal(body.data.atsScore, resume.score);
    assert.equal(body.data.jobMatchScore, expected.score);
    assert.deepEqual(categoryScores(body.data.qualityBreakdown), resume.quality);
    assert.deepEqual(categoryScores(body.data.jobMatchBreakdown), jobCategories);
    assert.deepEqual(body.data.matchedKeywords, expected.matched);
    assert.deepEqual(body.data.missingKeywords, expected.missing);
    assert.equal(body.meta.extractedLength, document.text.length);
    assert.equal(body.meta.jobDescriptionProvided, Boolean(job.description));
    assert.equal(body.meta.scoringVersion, '1.1.0');
    assert.equal(body.meta.aiStatus, 'not_requested');
    assert.deepEqual(body.data.improvedBulletPoints, []);
    return body.data;
  }

  // Interleave files and job descriptions through the same application.
  for (const job of jobs) {
    for (const resume of resumes) results.set(resume.name + '/' + job.name, await upload(resume, job));
  }
  const baseline = results.get('strong/software');
  const duplicate = await upload(resumes[0], jobs[0], repeatedStrong());
  assert.equal(duplicate.resumeQualityScore, baseline.resumeQualityScore);
  assert.equal(duplicate.jobMatchScore, baseline.jobMatchScore);
  assert.deepEqual(duplicate.sectionScores, baseline.sectionScores);
  const again = await upload(resumes[0], jobs[0]);
  assert.deepEqual(again, baseline);
  assert.equal(provider.mock.callCount(), 0);
});
