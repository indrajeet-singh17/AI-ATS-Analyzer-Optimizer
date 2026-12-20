const { test } = require('node:test');
const assert = require('node:assert/strict');
const { evaluate } = require('../helpers/calibration');

test('generated alias repetitions and duplicate accomplishment statements preserve all numerical scores', () => {
  const baseline = [
    'Experience', 'Software Engineer', 'Example Technologies', '2020–2024',
    '• Built React dashboards and supported 100 users.', 'Skills: React, SQL'
  ];
  const jd = 'Required skills: React, SQL\nPreferred skills: Docker';
  const original = evaluate(baseline.join('\n'), jd);
  for (const repetitions of [2, 5, 20, 80]) {
    const aliases = Array.from({ length: repetitions }, (_, i) => ['React.js', 'ReactJS', 'React'][i % 3]);
    const duplicated = baseline.slice(0, -1);
    duplicated.push(...Array(repetitions).fill('• Built React dashboards and supported 100 users.'), 'Skills: ' + aliases.join(', ') + ', SQL');
    const result = evaluate(duplicated.join('\n'), 'Required skills: ' + aliases.join(', ') + ', SQL\nPreferred skills: Docker, Docker');
    const numerical = value => ({
      quality: value.scoring.resumeQualityScore, match: value.scoring.jobMatchScore,
      sections: value.scoring.sectionScores,
      categories: [...value.scoring.qualityBreakdown.categories, ...value.scoring.jobMatchBreakdown.categories]
        .map(c => [c.key, c.weight, c.numerator, c.denominator, c.score])
    });
    assert.deepEqual(numerical(result), numerical(original));
    assert.deepEqual(result.comparison.requirements.map(r => [r.requirement.term, r.status, r.evidenceStrength]),
      original.comparison.requirements.map(r => [r.requirement.term, r.status, r.evidenceStrength]));
    if (repetitions >= 5) assert.ok(result.comparison.repetitionWarnings.some(w => w.term === 'React'));
  }
});

test('repeated uncontextual mentions do not become contextual evidence or turn missing skills into matches', () => {
  const jd = 'Required skills: React, Java, SQL, Python';
  const initial = evaluate('Skills: React, JavaScript, NoSQL\nSummary\nI want to learn Python.', jd);
  const repeated = evaluate('Skills: ' + Array(40).fill('ReactJS, JavaScript, NoSQL').join(', ') + '\nSummary\nI want to learn Python.', jd);
  assert.equal(initial.scoring.jobMatchScore, repeated.scoring.jobMatchScore);
  assert.equal(initial.scoring.resumeQualityScore, repeated.scoring.resumeQualityScore);
  const actual = Object.fromEntries(repeated.comparison.requirements.map(r => [r.requirement.term, [r.status, r.evidenceStrength]]));
  assert.deepEqual(actual, { React: ['matched', 'mention'], Java: ['missing', 'none'],
    SQL: ['missing', 'none'], Python: ['missing', 'none'] });
});
