const { test } = require('node:test');
const assert = require('node:assert/strict');
const schema = require('../../src/schemas/request.schema');

test('optional description accepts empty, trimmed and boundary values', () => {
  assert.equal(schema.parse({}).jobDescription, '');
  assert.equal(schema.parse({}).analysisMode, 'ai_assisted');
  assert.equal(schema.parse({ analysisMode: 'local' }).analysisMode, 'local');
  for (const value of ['', '  analyst ', 'a'.repeat(5000)]) {
    assert.equal(schema.parse({ jobDescription: value }).jobDescription, value.trim());
  }
});

test('invalid types, unknown fields and overlong descriptions fail validation', () => {
  for (const value of [null, 42, {}, [], 'x'.repeat(5001)]) {
    assert.equal(schema.safeParse({ jobDescription: value }).success, false);
  }
  assert.equal(schema.safeParse({ extra: 'unrecognized' }).success, false);
  assert.equal(schema.safeParse({ analysisMode: 'unknown' }).success, false);
  assert.equal(schema.safeParse({ analysisMode: ['local', 'ai_assisted'] }).success, false);
});
