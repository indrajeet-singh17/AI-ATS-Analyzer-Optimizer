const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAndValidateAIResponse: parse } = require('../../src/utils/jsonValidator');
const valid = require('../fixtures/validAnalysis.json');
const invalid = require('../fixtures/invalidAnalysis.json');

test('complete provider JSON preserves contract', () => {
  assert.deepEqual(parse(JSON.stringify(valid)), valid);
});

test('malformed response is rejected', () => {
  assert.throws(() => parse(invalid.malformed), /JSON parse failure/);
});

for (const input of [invalid.emptyObject, invalid.array]) {
  test('KNOWN DEFECT: ' + input + ' receives default scores', () => {
    const result = parse(input);
    assert.equal(result.atsScore, 75);
    assert.deepEqual(result.sectionScores, {
      skills: 70, projects: 70, experience: 70, education: 80, keywords: 65, formatting: 80
    });
  });
}
