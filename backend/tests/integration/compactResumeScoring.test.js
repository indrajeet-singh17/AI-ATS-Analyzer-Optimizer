const { test } = require('node:test');
const assert = require('node:assert/strict');
const { client, provider } = require('../helpers/testApp');
const { word } = require('../fixtures/documents/multilingualFixtures');
const { parseDocument } = require('../../src/services/parser.service');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { extractJobProfile } = require('../../src/services/jobDescription.service');

const header = ['Contact', 'Email: applicant@example.invalid', 'Education', 'Example University, Example City Aug 2022 – May 2026',
  'Bachelor of Technology in Computer Science'];
const skills = ['Technical Skills', 'Languages: JavaScript, Python, Java',
  'Backend: Node.js, Express.js, MongoDB', 'AI: LLM API Integration, Prompt Engineering',
  'Tools: Git, GitHub, Postman'];
const projects = ['Projects', 'Booking Portal | React.js, Express.js, Node.js',
  '• Interface: Engineered a responsive reservation dashboard.',
  'Document Assistant | Next.js, OpenRouter',
  '• Service: Integrated a gateway with multiple LLMs and processed 12 reports.'];
const further = ['Internships', 'Example Analytics Virtual Experience - Tableau',
  '• Analysis: Analyzed records.', 'Languages: English – Fluent'];
const frontendJD = 'Required skills:\n- JavaScript\n- Express.js\n- React.js\n- MongoDB';
const otherJD = 'Required skills:\n- Core Java\n- Spring Boot\n- Hibernate\n- Maven';

test('compact resume subsections and titled project stacks preserve real evidence through the API', async () => {
  const lines = [...header, ...skills, ...projects, ...further];
  const file = await word(lines);
  const parsed = await parseDocument(file, 'docx');
  const profile = extractResumeProfile(parsed);
  for (const skill of ['JavaScript', 'Python', 'Java', 'Express.js', 'MongoDB', 'LLM integration', 'Prompt engineering', 'Git', 'Postman']) {
    assert.ok(profile.skills.some(item => item.canonicalName === skill), skill);
  }
  assert.equal(profile.languages[0].language.value, 'English');
  assert.deepEqual(profile.projects.map(item => item.fields.title.value), ['Booking Portal', 'Document Assistant']);
  assert.equal(profile.projects[0].achievements.length, 1);
  assert.equal(profile.projects[1].achievements.length, 1);
  assert.ok(profile.projects[1].skills.some(item => item.canonicalName === 'LLM integration'));
  assert.equal(profile.education[0].fields.institution.value, 'Example University, Example City');
  assert.equal(profile.experience[0].fields.title.value, 'Example Analytics Virtual Experience');
  assert.equal(profile.experience[0].fields.employer, null);
  assert.equal(profile.experience[0].fields.dates, null);
  const api = client({ANALYSIS_MAX_REQUESTS: 20});
  async function upload(buffer, jd = '') {
    const request = api.post('/api/resume/analyze').field('analysisMode', 'local');
    if (jd) request.field('jobDescription', jd);
    return (await request.attach('resume', buffer, 'fixture.docx').expect(200)).body.data;
  }
  const none = await upload(file);
  const web = await upload(file, frontendJD);
  const java = await upload(file, otherJD);
  const reduced = await upload(await word([...header, ...skills, ...further]), frontendJD);
  const withoutSkills = await upload(await word([...header, ...projects, ...further]), frontendJD);
  assert.equal(none.jobMatchScore, null);
  assert.equal(none.resumeQualityScore, web.resumeQualityScore);
  assert.equal(web.resumeQualityScore, java.resumeQualityScore);
  assert.ok(web.jobMatchScore > java.jobMatchScore);
  assert.ok(web.resumeQualityScore > reduced.resumeQualityScore);
  assert.ok(web.resumeQualityScore > withoutSkills.resumeQualityScore);
  assert.ok(web.keywordEvidence.some(row => row.term === 'Express.js' && row.evidenceStrength === 'contextual'));
  assert.ok(web.keywordEvidence.some(row => row.term === 'MongoDB' && row.evidenceStrength === 'mention'));
  const ai = await upload(file, 'Required skills: LLM integration');
  assert.equal(ai.keywordEvidence[0].evidenceStrength, 'contextual');
  assert.deepEqual(await upload(file, frontendJD), web);
  const withRepeats = await word([...header, ...skills, ...projects, ...further,
    'Skills: ' + Array(12).fill('COBOL, Kubernetes').join(', ')]);
  const repeated = await upload(withRepeats, frontendJD);
  assert.ok(repeated.resumeQualityScore <= web.resumeQualityScore);
  assert.equal(repeated.jobMatchScore, web.jobMatchScore);
  assert.equal(provider.mock.callCount(), 0);
});

test('explicit alternatives count once and wrapped skill lists retain complete terms', () => {
  const job = extractJobProfile('Required skills:\nPython or JavaScript\nCore Java\nPreferred skills:\nCloud deployment and\nthird-party API integration.');
  assert.deepEqual(job.requirements.map(item => item.term), ['JavaScript or Python', 'Java', 'Cloud deployment', 'Third-party API integration']);
  assert.deepEqual(job.requirements[0].alternatives, ['JavaScript', 'Python']);
});
