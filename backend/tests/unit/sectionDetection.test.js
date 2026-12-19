const { test } = require('node:test');
const assert = require('node:assert/strict');
const { detectSections } = require('../../src/services/sectionDetection.service');
test('recognizes aliases, inline and repeated headings across arbitrary order', () => {
  const result = detectSections('Intro unknown\nACADEMIC BACKGROUND:\nUniversity\nWork History\nMy experience is meaningful\nSkills: SQL\nCore Competencies:\nExcel');
  assert.deepEqual(result.sections.map(s => s.kind), ['education','experience','skills','skills']);
  assert.equal(result.sections[1].lines[0].value, 'My experience is meaningful');
  assert.equal(result.sections[2].lines[0].value, 'SQL');
  assert.equal(result.content[0].section, 'unclassified');
});
