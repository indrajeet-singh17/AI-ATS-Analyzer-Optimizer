const { test } = require('node:test');
const assert = require('node:assert/strict');
const { provider } = require('../helpers/testApp');
const { analyzeDocument } = require('../../src/services/analysis.service');
const { buildAnalysisResponse } = require('../../src/adapters/analysisResponse.adapter');
const { analysisResponseSchema } = require('../../src/schemas/analysisResponse.schema');
const { technical } = require('../fixtures/resumeProfiles');

test('public contract rejects contradictory metadata, scores and invented unavailable coaching', async () => {
  provider.mock.resetCalls();
  const document = { format: 'docx', text: technical, warnings: [], metadata: { pageCount: null } };
  const analysis = await analyzeDocument(document, { analysisMode: 'local', jobDescription: 'Required skills: SQL' });
  const response = buildAnalysisResponse({ ...analysis, processingTimeMs: 1 });
  assert.equal(provider.mock.callCount(), 0);
  for (const change of [
    value => { value.data.atsScore = 0; },
    value => { value.data.jobMatchBreakdown.categories[0].numerator = 99; },
    value => { value.meta.modelUsed = 'fictional-model'; },
    value => { value.meta.aiStatus = 'available'; },
    value => { value.data.improvedBulletPoints.push({ original: 'x', improved: 'invented' }); },
    value => { value.data.sourceText = technical; },
    value => { value.meta.jobDescriptionProvided = false; }
  ]) {
    const copy = structuredClone(response);
    change(copy);
    assert.equal(analysisResponseSchema.safeParse(copy).success, false);
  }
});
