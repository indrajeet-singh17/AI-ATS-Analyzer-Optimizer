const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractSkills } = require('../../src/services/skillExtraction.service');
const { detectSections } = require('../../src/services/sectionDetection.service');
const extract = text => extractSkills(detectSections(text).content);
test('aliases consolidate and retain occurrences', () => {
  const result = extract('Skills: React, React.js, ReactJS\nExperience\nBuilt a React dashboard.');
  assert.equal(result.length, 1);
  assert.equal(result[0].evidence.length, 4);
  assert.equal(result[0].canonicalName, 'React');
});
test('avoids substrings, ordinary words, negated and contact URL mentions', () => {
  const result = extract('Summary\nReacting to complaints, we excel at delivery. No Java.\nhttps://github.com/example/SQL\nSkills: JavaScript, NoSQL, Node.js, C++, C#');
  assert.deepEqual(new Set(result.map(s => s.canonicalName)), new Set(['JavaScript','NoSQL','Node.js','C++','C#']));
});
