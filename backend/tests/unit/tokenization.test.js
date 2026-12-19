const { test } = require('node:test');
const assert = require('node:assert/strict');
const { matchesTerm } = require('../../src/utils/tokenization');
test('Unicode and technical separators distinguish standalone skill names', () => {
  for (const [text, term] of [['JavaScript','Java'],['NoSQL','SQL'],['Node.js','JS'],['C++','C'],['GitHub','Git'],['reacting','React'],['αSQL','SQL']]) {
    assert.equal(matchesTerm(text, term).length, 0);
  }
  for (const term of ['C++','C#','.NET','CI/CD','Node.js']) assert.equal(matchesTerm('Skills: '+term+'.', term).length, 1);
});
