const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile: extract } = require('../../src/services/resumeExtraction.service');
const { document, technical, roles } = require('../fixtures/resumeProfiles');
test('extracts supported facts with stable source spans and no duplicated tenure', () => {
  const result = extract(document(technical));
  assert.deepEqual(result, extract(document(technical)));
  assert.equal(result.contact.name.value, 'José García');
  assert.equal(result.contact.phone.value, '+1 555-123-4567');
  assert.equal(result.contact.email.value, 'fixture@example.org');
  assert.equal(result.contact.links[0].kind, 'github');
  assert.equal(result.contact.location.value, 'Zürich');
  assert.equal(result.experience.length, 2);
  assert.equal(result.experience[0].fields.employer.value, 'Example Technologies');
  assert.equal(result.experience[0].fields.dates.start.value, 'June 2022');
  assert.equal(result.experienceDuration.months, 34);
  assert.equal(result.education[0].fields.degree.value, 'Bachelor of Technology');
  assert.equal(result.education[0].fields.field.value, 'Computer Science');
  assert.equal(result.education[0].fields.grade.value, '8.5/10');
  assert.equal(result.projects[0].fields.title.value, 'Inventory Management System');
  assert.ok(result.projects[0].skills.some(s => s.canonicalName === 'React'));
  assert.equal(result.projects[0].links[0].matchedText, 'https://example.org/demo');
  assert.equal(result.certifications[0].year.value, '2024');
  assert.equal(result.languages[1].language.value, 'Hindi');
  assert.equal(result.languages[1].proficiency.value, 'Native');
});
test('a current role uses an explicit reference month and year-only dates remain unresolved', () => {
  const input = document('Work Experience\nIntern\n01/2024 - Present\n• Supported customers.');
  assert.equal(extract(input).experienceDuration, null);
  assert.equal(extract(input, { referenceDate: '2024-06' }).experienceDuration.months, 6);
  assert.equal(extract(document('Experience\nNurse\n2022–2025')).experienceDuration, null);
});
test('multiple professions extract actual terminology without default skills', () => {
  for (const [role, skills] of roles) {
    const result = extract(document('Experience\n'+role+'\nSkills: '+skills));
    assert.equal(result.skills.length, skills.split(', ').length);
    assert.equal(result.projects.length, 0);
    assert.equal(result.contact.name, null);
  }
  const unknown = extract(document('未知の経歴\nभारत में कार्य\nNo supported details.'));
  assert.equal(unknown.skills.length, 0);
  assert.equal(unknown.experience.length, 0);
  assert.equal(unknown.unclassifiedContent.length, 3);
});
test('student with projects and education needs no invented employment or achievements', () => {
  const result = extract(document('Academic Background\nB.Tech\nExample University\n2024\nProjects\nProject: Demo\nAn academic prototype.'));
  assert.equal(result.experience.length, 0);
  assert.equal(result.achievements.length, 0);
  assert.equal(result.projects.length, 1);
  assert.equal(result.education[0].fields.year.value, '2024');
});

test('international contact numbers and unsupported name remain separate from metrics', () => {
  const result = extract(document('Contact Information\n+91 98765 43210\nExperience\n• Delivered 12 customer projects.'));
  assert.equal(result.contact.phone.value, '+91 98765 43210');
  assert.equal(result.contact.name, null);
  assert.deepEqual(result.metrics.map(metric => metric.value), ['12 customer projects']);
});
