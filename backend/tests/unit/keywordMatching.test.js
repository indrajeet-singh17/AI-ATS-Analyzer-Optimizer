const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { extractJobProfile } = require('../../src/services/jobDescription.service');
const { matchJobRequirements, adaptKeywordArrays, publicKeywordSummary } = require('../../src/services/keywordMatching.service');
const { document, technical } = require('../fixtures/resumeProfiles');
const compare = (text, jd) => matchJobRequirements(extractResumeProfile(document(text)), extractJobProfile(jd));

test('same candidate against unrelated job descriptions produces different verified gaps', () => {
  const text = 'Skills: React.js, ReactJS, SQL\nExperience\n• Built React dashboards using SQL.';
  const dev = compare(text, 'Required skills: React, SQL\nPreferred skills: Docker');
  const healthcare = compare(text, 'Required skills: Patient care, Clinical documentation');
  assert.deepEqual(adaptKeywordArrays({}, dev), { matchedKeywords: ['React', 'SQL'], missingKeywords: ['Docker'], recommendedKeywords: [] });
  assert.deepEqual(adaptKeywordArrays({}, healthcare).missingKeywords, ['Patient care','Clinical documentation']);
  assert.equal(dev.requirements[0].evidenceStrength, 'contextual');
  for (const row of dev.requirements) for (const ref of row.resumeEvidence) assert.equal(text.slice(ref.startOffset, ref.endOffset), ref.matchedText);
});

test('unknown explicitly listed terms use bounded literal matches and known ambiguous skills avoid false positives', () => {
  const text = 'Skills: JavaScript, NoSQL, Node.js, C++, C#, GitHub, COBOL\nSummary\nReacting to complaints. I want to learn Python.';
  const result = compare(text, 'Required skills: Java, SQL, C, Git, React, Python, COBOL, Rust');
  const arrays = adaptKeywordArrays({}, result);
  assert.deepEqual(arrays.matchedKeywords, ['COBOL']);
  assert.deepEqual(new Set(arrays.missingKeywords), new Set(['Java','SQL','C','Git','React','Python','Rust']));
});

test('duplicate aliases and repetition do not change coverage or manufacture contextual evidence', () => {
  const plain = compare('Skills: React', 'Required skills: React, ReactJS');
  const stuffed = compare('Skills: ' + Array(30).fill('React.js').join(', '), 'Required skills: React, ReactJS');
  assert.deepEqual(adaptKeywordArrays({}, plain), adaptKeywordArrays({}, stuffed));
  assert.equal(stuffed.requirements[0].evidenceStrength, 'mention');
  assert.equal(stuffed.repetitionWarnings[0].occurrences, 30);
  assert.equal(plain.repetitionWarnings.length, 0);
});

test('explicit alternatives count once, while ambiguous and absent descriptions do not invent gaps', () => {
  const alternative = compare('Skills: React', 'Required skills: React or Vue');
  assert.equal(alternative.status, 'available');
  assert.equal(alternative.requirements.length, 1);
  assert.equal(alternative.requirements[0].status, 'matched');
  assert.equal(compare('Skills: SQL', 'Required skills: React or Vue').requirements[0].status, 'missing');
  assert.equal(compare('Skills: React, Vue', 'Required skills: React or Vue').requirements.length, 1);
  assert.equal(compare('Skills: React', 'React or Vue').status, 'insufficient');
  assert.deepEqual(adaptKeywordArrays({}, alternative).missingKeywords, []);
  const absent = compare('Skills: React', '');
  assert.equal(absent.status, 'absent');
  assert.equal(absent.requirements.length, 0);
  const old = { matchedKeywords: ['AI-general'] };
  assert.equal(adaptKeywordArrays(old, absent), old);
});

test('duration, education and certification can use explicit supported evidence without inferring specialized tenure', () => {
  const result = compare(technical, "Requirements:\n2 years of experience\n5 years of React experience\nBachelor's degree in Computer Science\nAWS Certified Cloud Practitioner");
  const rows = result.requirements.filter(r => r.requirement.kind !== 'skill');
  assert.deepEqual(rows.map(r => r.status), ['matched', 'unassessable', 'matched', 'matched']);
  assert.equal(rows[0].evidenceStrength, 'documented-duration');
  assert.equal(rows[2].resumeEvidence.length, 2);
  assert.equal(publicKeywordSummary(result).unassessedRequirements, 1);
});
