const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider, env } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { makePdf } = require('../fixtures/resumeSamples');
const { fixtures } = require('../fixtures/scoringCalibration');
const { analysisResponseSchema } = require('../../src/schemas/analysisResponse.schema');

test('local-only analysis evaluates PDF, entry-level and multilingual DOCX without credentials or provider calls', async t => {
  const old = env.OPENROUTER_API_KEY;
  env.OPENROUTER_API_KEY = '';
  t.after(() => { env.OPENROUTER_API_KEY = old; });
  const api = client();
  const student = fixtures.find(f => f.id === 'student');
  const multilingual = fixtures.find(f => f.id === 'multilingual-applicant');
  const cases = [
    ['fixture.pdf', makePdf('Skills: React, SQL, Python. Documented experience in database reporting and web development.'), 'Required skills: React, SQL', 78],
    ['student.docx', await word(student.lines), student.jd, student.matchScore],
    ['multilingual.docx', await word(multilingual.lines), multilingual.jd, multilingual.matchScore]
  ];
  for (const [filename, buffer, jd, matchScore] of cases) {
    const { body } = await api.post('/api/resume/analyze').field('analysisMode', 'local').field('jobDescription', jd)
      .attach('resume', buffer, filename).expect(200);
    assert.equal(analysisResponseSchema.safeParse(body).success, true);
    assert.equal(body.meta.analysisMode, 'local');
    assert.equal(body.meta.aiStatus, 'not_requested');
    assert.equal(body.meta.modelUsed, null);
    assert.equal(body.data.jobMatchScore, matchScore);
    assert.ok(Number.isInteger(body.data.resumeQualityScore));
    assert.deepEqual(body.data.improvedBulletPoints, []);
    assert.equal(body.data.resumeSummary, null);
  }
  assert.equal(provider.mock.callCount(), 0);
});
