const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { extractJobProfile } = require('../../src/services/jobDescription.service');
const { matchJobRequirements } = require('../../src/services/keywordMatching.service');
const { scoreAnalysis } = require('../../src/services/scoring.service');
const { category, aggregate } = require('../../src/scoring/scoreAggregator');
const { scoringSchema } = require('../../src/schemas/scoring.schema');
const { technical, roles, document } = require('../fixtures/resumeProfiles');

function calculate(text, description = '', warnings = [], format = 'docx') {
  const doc = { ...document(text), warnings, format };
  const profile = extractResumeProfile(doc);
  const comparison = matchJobRequirements(profile, extractJobProfile(description));
  return scoreAnalysis(profile, doc, comparison);
}

const jd = 'Required skills: React, SQL, Kotlin\nPreferred skills: Docker';

test('golden fixture independently reconciles approved quality and match weights', () => {
  const result = calculate(technical, jd);
  const quality = result.qualityBreakdown;
  const job = result.jobMatchBreakdown;
  assert.deepEqual(quality.categories.map(c => [c.weight, c.numerator, c.denominator]),
    [[20,3,3],[20,6,6],[20,8,10],[15,4,11],[15,7,7],[10,2,2]]);
  assert.equal(result.resumeQualityScore, Math.round((20 + 20 + 16 + 15*4/11 + 15 + 10)));
  assert.deepEqual(job.categories.map(c => [c.weight, c.numerator, c.denominator]),
    [[35,2,3],[25,0,0],[10,0,1],[10,0,0],[10,0,0],[10,2,2]]);
  assert.equal(result.jobMatchScore, Math.round(100 * (35*2/3 + 10) / 55));
  assert.equal(result.sectionScores.keywords, 50);
  assert.equal(result.scoringVersion, '1.1.0');
  assert.deepEqual(result, calculate(technical, jd));
  assert.equal(scoringSchema.safeParse(result).success, true);
  for (const c of [...quality.categories, ...job.categories]) {
    for (const ref of c.evidence) assert.equal(technical.slice(ref.startOffset, ref.endOffset), ref.matchedText);
  }
});

test('aggregate normalizes eligible weights, handles true zero and rounds once', () => {
  assert.equal(aggregate([category('a', 35, 0, 1, 'Absent'), category('b', 65, 0, 0, 'Unavailable')]).score, 0);
  assert.equal(aggregate([category('a', 100, 0, 0, 'Unavailable')]).score, null);
  const raw = aggregate([category('a', 1, 1, 3, 'One of three'), category('b', 2, 2, 3, 'Two of three')]);
  assert.equal(raw.score, 56);
  assert.throws(() => category('a', 1, 2, 1, 'Invalid'));
});

test('resume quality stays independent of the supplied job and job score tracks actual requirements', () => {
  const good = calculate(technical, 'Required skills: React, SQL');
  const unrelated = calculate(technical, 'Required skills: Patient care, Clinical documentation');
  const none = calculate(technical);
  assert.equal(good.resumeQualityScore, unrelated.resumeQualityScore);
  assert.equal(good.resumeQualityScore, none.resumeQualityScore);
  assert.equal(good.jobMatchScore, 100);
  assert.equal(unrelated.jobMatchScore, 0);
  assert.equal(none.jobMatchScore, null);
  assert.equal(none.jobMatchBreakdown.status, 'absent');
  assert.equal(none.sectionScores.keywords, null);
});

test('unknown or ambiguous job requirements remain unavailable and partially assessed jobs are labelled', () => {
  for (const jd of ['Join us!', 'Required skills: React or Vue', 'Required qualifications: 5 years of Java experience']) {
    const result = calculate(technical, jd);
    if (jd.includes('Java experience')) {
      // The standalone Java mention may be measured while specialized tenure remains unassessed.
      assert.equal(result.jobMatchBreakdown.status, 'partial');
      assert.equal(result.jobMatchBreakdown.unassessedCount, 1);
    } else {
      assert.equal(result.jobMatchScore, null);
      assert.equal(result.jobMatchBreakdown.status, 'insufficient');
    }
  }
});

test('alias repetition and duplicated accomplishment statements cannot increase either score', () => {
  const first = 'Skills: React\nExperience\nSoftware Engineer\nExample Technologies\n2021–2024\n• Built React dashboards and supported 100 users.';
  const stuffed = first.replace('Skills: React', 'Skills: ' + Array(30).fill('React.js').join(', ')) + '\n• Built React dashboards and supported 100 users.';
  const baseline = calculate(first, 'Required skills: React, SQL');
  const duplicate = calculate(stuffed, 'Required skills: ReactJS, React, SQL');
  assert.equal(baseline.resumeQualityScore, duplicate.resumeQualityScore);
  assert.equal(baseline.jobMatchScore, duplicate.jobMatchScore);
  assert.deepEqual(baseline.sectionScores, duplicate.sectionScores);
});

test('entry-level and non-technical evidence remains eligible without projects or numeric achievements', () => {
  const student = calculate('Education\nBachelor of Science\nExample University\n2024\nSkills: Excel');
  assert.ok(student.resumeQualityScore !== null);
  assert.equal(student.sectionScores.projects, null);
  assert.equal(student.sectionScores.experience, null);
  assert.equal(student.qualityBreakdown.categories.find(c => c.key === 'backgroundEvidence').score, 100);
  assert.equal(student.qualityBreakdown.categories.find(c => c.key === 'achievementSpecificity').score, 0);
  for (const [role, skills] of roles) {
    const result = calculate('Experience\n'+role+'\nSkills: '+skills, 'Required skills: '+skills);
    assert.ok(result.resumeQualityScore >= 0 && result.resumeQualityScore <= 100);
    assert.equal(result.jobMatchScore, 78);
    assert.equal(result.sectionScores.projects, null);
  }
});

test('unclassifiable text is not awarded a score solely because it parsed', () => {
  const result = calculate('Unrelated text without a recognized section or supported resume fact.');
  assert.equal(result.resumeQualityScore, null);
  assert.equal(result.sectionScores.formatting, null);
  assert.equal(result.qualityBreakdown.applicableWeight, 0);
});

test('recognizable resume evidence cannot earn more quality by omitting missing categories', () => {
  const sparse = calculate('Contact\nEmail: sparse@example.invalid\nSummary\nSeeking an opportunity.\nEducation\nBachelor of Science\nExample University');
  assert.equal(sparse.resumeQualityScore, 65);
  assert.equal(sparse.qualityBreakdown.applicableWeight, 100);
  const unstructured = calculate('React developer seeking opportunities in software development.');
  assert.ok(unstructured.resumeQualityScore !== null);
  const categories = Object.fromEntries(unstructured.qualityBreakdown.categories.map(item => [item.key, item.score]));
  assert.equal(categories.backgroundEvidence, 0);
  assert.equal(categories.achievementSpecificity, 0);
  assert.equal(categories.structuralReadability, 0);
  assert.equal(unstructured.qualityBreakdown.applicableWeight, 100);
});

test('parsing warning effects are transparent and schema detects tampering', () => {
  const clean = calculate(technical, jd);
  const warned = calculate(technical, jd, ['DOCX_EXTRACTION_WARNING']);
  assert.equal(warned.sectionScores.formatting, 50);
  assert.equal(clean.resumeQualityScore - warned.resumeQualityScore, 5);
  assert.equal(clean.jobMatchScore, warned.jobMatchScore);
  const tampered = structuredClone(clean);
  tampered.resumeQualityScore = 100;
  assert.equal(scoringSchema.safeParse(tampered).success, false);
});
