const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractJobProfile } = require('../../src/services/jobDescription.service');
const { jobProfileSchema } = require('../../src/schemas/jobProfile.schema');

test('job profile separates required and preferred, with stable normalized evidence', () => {
  const job = extractJobProfile('Required skills: React, ReactJS, SQL\nPreferred: Docker, React.js\nNice-to-have skills: COBOL, Adobe Photoshop');
  assert.equal(job.status, 'available');
  assert.deepEqual(job.requirements.map(item => [item.term, item.priority]), [
    ['React', 'required'], ['SQL', 'required'], ['Docker', 'preferred'], ['COBOL', 'preferred'], ['Adobe Photoshop', 'preferred']
  ]);
  assert.equal(job.requirements[0].evidence.length, 3);
  assert.deepEqual(job, extractJobProfile(job.sourceText));
  for (const item of job.requirements) for (const ref of item.evidence) {
    assert.equal(job.sourceText.slice(ref.startOffset, ref.endOffset), ref.matchedText);
  }
  job.requirements[0].evidence[0].endOffset = 99999;
  assert.equal(jobProfileSchema.safeParse(job).success, false);
});

test('empty and unusable descriptions are distinguished from actual requirements', () => {
  for (const text of ['', ' \r\n ']) assert.equal(extractJobProfile(text).status, 'absent');
  for (const text of ['Join our team!', 'Benefits:\nDocker training', 'React or Vue']) assert.equal(extractJobProfile(text).status, 'insufficient');
  assert.equal(extractJobProfile('Follow our company on GitHub.').status, 'insufficient');
  assert.throws(() => extractJobProfile('x'.repeat(5001)));
  assert.equal(extractJobProfile('x'.repeat(5000)).status, 'insufficient');
});

test('credentials, tenure, responsibilities and domain constraints retain their category without duplicating skills', () => {
  const job = extractJobProfile("Minimum qualifications:\nBachelor's degree in Computer Science\nAWS Certified Cloud Practitioner\n3+ years of experience\n5 years of Python experience\nResponsibilities:\nPrepare financial reports\nExperience in healthcare industry");
  assert.deepEqual(job.requirements.map(r => r.kind), ['education', 'certification', 'experience', 'skill', 'experience', 'skill', 'responsibility', 'domain']);
  const general = job.requirements.find(r => r.kind === 'experience');
  assert.equal(general.minimumMonths, 36);
  assert.equal(general.ambiguous, false);
  assert.equal(job.requirements.filter(r => r.kind === 'experience')[1].ambiguous, true);
  assert.ok(!job.requirements.some(r => r.term === 'AWS'));
});

test('mixed priorities, alternatives and waived skills are handled conservatively', () => {
  const job = extractJobProfile('React required, Python preferred\nRequired skills: Java or Kotlin\nNo SQL experience required\nPreferred skills: Java');
  assert.equal(job.requirements.find(r => r.term === 'React').priority, 'required');
  assert.equal(job.requirements.find(r => r.term === 'Python').priority, 'preferred');
  assert.equal(job.requirements.find(r => r.term === 'Java').priority, 'preferred');
  assert.deepEqual(job.requirements.find(r => r.term === 'Java or Kotlin').alternatives, ['Java', 'Kotlin']);
  assert.ok(!job.requirements.some(r => r.term === 'SQL'));
});

test('candidate requirement headings end employer context without treating employer skills as requirements', () => {
  for (const heading of ['Qualifications', 'What we are looking for', "What we're looking for",
    'What we’re looking for', 'What you bring', 'What you will need', "What you'll need", 'What you’ll need']) {
    const description = 'About us:\nOur company uses Python.\n' + heading +
      ':\nReact, SQL\nDocker preferred\nBenefits:\nTraining with Java.';
    const job = extractJobProfile(description);
    assert.equal(job.status, 'available', heading);
    assert.deepEqual(job.requirements.map(item => [item.term, item.priority]),
      [['React', 'required'], ['SQL', 'required'], ['Docker', 'preferred']], heading);
    for (const item of job.requirements) for (const ref of item.evidence) {
      assert.equal(job.sourceText.slice(ref.startOffset, ref.endOffset), ref.matchedText);
    }
  }
});
