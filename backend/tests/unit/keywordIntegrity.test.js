const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { detectRepetition } = require('../../src/services/keywordIntegrity.service');
const { document } = require('../fixtures/resumeProfiles');
test('repeated canonical skill is flagged once, legitimate context is retained', () => {
  const profile = extractResumeProfile(document('Skills: React, ReactJS, React.js, React, React\nExperience\n• Built a React dashboard.'));
  const warnings = detectRepetition(profile.skills);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].term, 'React');
  assert.equal(warnings[0].occurrences, 6);
  assert.ok(warnings[0].evidence.some(ref => ref.section === 'experience'));
  const distributed = extractResumeProfile(document('Experience\n• Built React apps\n• Created React sites\n• Developed React pages\n• Used React\n• Maintained React dashboard'));
  assert.deepEqual(detectRepetition(distributed.skills), []);
});
