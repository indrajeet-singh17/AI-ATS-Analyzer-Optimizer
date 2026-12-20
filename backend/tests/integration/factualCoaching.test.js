const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { mockCoaching } = require('../fixtures/validCoaching');
const api = client({ ANALYSIS_MAX_REQUESTS: 50 });

test('unsupported achievements are removed, safe rewrites and questions remain, scores unchanged', async () => {
  const buffer = await word(['Experience','Software Engineer','• Reviewed reports.','• Built Node.js APIs for Example Ltd in 2024.']);
  const upload = () => api.post('/api/resume/analyze').field('jobDescription','Required skills: Node.js, Python').attach('resume',buffer,'cv.docx').expect(200);
  const local = (await api.post('/api/resume/analyze').field('analysisMode','local')
    .field('jobDescription','Required skills: Node.js, Python').attach('resume',buffer,'cv.docx').expect(200)).body;
  provider.mock.mockImplementation(async (...args) => {
    const data = JSON.parse(await mockCoaching(...args));
    return JSON.stringify({ ...data,
      improvedBulletPoints: [
        { sourceId: 'line-2', original: 'Reviewed reports.', improved: 'Evaluated reports.', metricSuggestions: ['impact'] },
        { sourceId: 'line-3', original: 'Built Node.js APIs for Example Ltd in 2024.', improved: 'Built 50 Python APIs for Global Inc in 2025.', metricSuggestions: [] }
      ]
    });
  });
  const { body } = await upload();
  assert.equal(body.meta.analysisMode, 'complete');
  assert.equal(body.data.resumeQualityScore, local.data.resumeQualityScore);
  assert.equal(body.data.jobMatchScore, local.data.jobMatchScore);
  assert.equal(body.data.improvedBulletPoints.length, 1);
  assert.equal(body.data.improvedBulletPoints[0].verificationStatus, 'verified');
  assert.equal(body.data.improvedBulletPoints[0].improved, 'Evaluated reports.');
  assert.ok(body.data.improvedBulletPoints[0].metricSuggestions.length);
  assert.ok(body.meta.warnings.some(w => w.code === 'UNVERIFIED_COACHING_OMITTED'));
  assert.doesNotMatch(JSON.stringify(body.data.improvedBulletPoints), /50 Python|Global Inc|2025/);
});

test('exhausted invalid strict or semantic output yields verified partial results', async () => {
  const buffer = await word(['Skills: React','Experience','• Built React dashboards.']);
  for (const payload of [
    { roleSourceId: null, summarySourceIds: ['line-9999'], recommendations: [], improvedBulletPoints: [] },
    { roleSourceId: null, summarySourceIds: 'line-1', recommendations: [], improvedBulletPoints: [] }
  ]) {
    provider.mock.mockImplementation(async () => JSON.stringify(payload));
    const { body } = await api.post('/api/resume/analyze').attach('resume',buffer,'cv.docx').expect(200);
    assert.equal(body.meta.analysisMode, 'partial');
    assert.equal(body.meta.modelUsed, null);
    assert.deepEqual(body.data.improvedBulletPoints, []);
    assert.ok(body.meta.warnings.some(w => w.code === 'AI_RESPONSE_INVALID'));
    assert.notEqual(body.data.resumeQualityScore, null);
  }
});
