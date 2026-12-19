const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sourceLines, evidence } = require('../../src/utils/evidence');
test('source spans support blank lines, Unicode and UTF-16 offsets', () => {
  const text = 'José 😀\n\nReact';
  const lines = sourceLines(text);
  const ref = evidence(lines[1]);
  assert.equal(ref.paragraphIndex, 1);
  assert.equal(text.slice(ref.startOffset, ref.endOffset), 'React');
  assert.throws(() => evidence(lines[1], 1, 90));
});
