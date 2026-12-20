const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { sourceReferences } = require('../../src/utils/sourceReferences');
const { sameFacts } = require('../../src/services/factValidation.service');
const { numericClaims } = require('../../src/utils/numericEvidence');
const { validateRewrites } = require('../../src/services/rewriteValidation.service');

const text = 'Experience\n• Built Node.js APIs for Example Ltd in 2024, supporting 10,000 users and saving ₹2,50,000.\n• Reviewed reports.\n• Reviewed 40% of reports.';
const profile = extractResumeProfile({ text, warnings: [] });
const sources = sourceReferences(profile);
const proposal = (sourceId, improved, metrics = ['impact']) => ({
  sourceId, original: sources.get(sourceId).original, improved, metricSuggestions: metrics
});

test('safe verb paraphrases preserve original numerical, technical and employer facts', () => {
  const original = sources.get('line-1').original;
  assert.deepEqual(numericClaims(original), ['2024', '10,000', '₹2,50,000']);
  const accepted = validateRewrites([proposal('line-1', original.replace('Built', 'Created'))], sources).accepted;
  assert.equal(accepted.length, 1);
  assert.equal(accepted[0].verificationStatus, 'verified');
  assert.equal(accepted[0].sourceId, 'line-1');
  assert.deepEqual(accepted[0].metricSuggestions, []);
});

test('unsupported counts, money, dates, technologies, responsibilities, organizations and seniority are suppressed', () => {
  const original = sources.get('line-1').original;
  for (const improved of [
    original.replace('10,000', '50,000'),
    original.replace('₹2,50,000', '₹5,00,000'),
    original.replace('2024', '2025'),
    original.replace('Node.js', 'Python'),
    original.replace('Example Ltd', 'Other Ltd'),
    original.replace('Built', 'Architected'),
    original + ' Led a senior team.',
    original.replace('supporting', 'managing'),
    original.replace('saving', 'generating')
  ]) {
    const result = validateRewrites([proposal('line-1', improved)], sources);
    assert.equal(result.accepted.length, 0);
    assert.equal(result.rejected, 1);
  }
  assert.equal(sameFacts('Reviewed reports without access.', 'Evaluated reports with access.'), false);
  assert.equal(sameFacts('Reviewed two reports.', 'Evaluated three reports.'), false);
});

test('fake original, wrong ID, unrelated metric and duplicate sources cannot become verified rewrites', () => {
  const legitimate = proposal('line-2', 'Evaluated reports.');
  const result = validateRewrites([
    { ...legitimate, sourceId: 'line-9999' }, { ...legitimate, original: 'Fake reports.' },
    { ...legitimate, improved: 'Evaluated 40% of reports.' }, legitimate, legitimate
  ], sources);
  assert.equal(result.rejected, 4);
  assert.equal(result.accepted.length, 1);
  assert.match(result.accepted[0].metricSuggestions[0], /verify|substantiate/);
  assert.doesNotMatch(result.accepted[0].improved, /40%/);
});

test('unsupported source sections and unchanged statements cannot be copyable', () => {
  const p = extractResumeProfile({ text: 'Skills: Reviewed reports.\nEducation\nReviewed coursework.', warnings: [] });
  const refs = sourceReferences(p);
  assert.equal(validateRewrites([{
    sourceId: 'line-0', original: 'Reviewed reports.', improved: 'Evaluated reports.', metricSuggestions: []
  }], refs).accepted.length, 0);
  assert.equal(sameFacts('Reviewed reports.', 'Reviewed reports.'), false);
});

test('a leading minus sign is preserved as source content, not stripped as a bullet', () => {
  const p = extractResumeProfile({ text: 'Experience\n-5% change in revenue.\n- Reviewed reports.', warnings: [] });
  const refs = sourceReferences(p);
  assert.equal(refs.get('line-1').original, '-5% change in revenue.');
  assert.equal(refs.get('line-1').rewriteEligible, false);
  assert.equal(refs.get('line-2').original, 'Reviewed reports.');
});
