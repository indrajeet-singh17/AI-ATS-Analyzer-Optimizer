const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractResumeProfile } = require('../../src/services/resumeExtraction.service');
const { schema } = require('../../src/schemas/resumeProfile.schema');
const { document, technical } = require('../fixtures/resumeProfiles');
test('schema rejects invented or misplaced evidence and missing matches', () => {
  const make = () => extractResumeProfile(document(technical));
  const invalid = [
    p => { p.skills[0].evidence[0].matchedText = 'invented'; },
    p => { p.skills[0].evidence[0].paragraphIndex = 0; },
    p => { p.skills[0].evidence[0].endOffset = 999999; },
    p => { p.skills[0].evidence = []; },
    p => { p.contact.name.value = 'unsupported'; }
  ];
  for (const change of invalid) { const profile = make(); change(profile); assert.equal(schema.safeParse(profile).success, false); }
});
