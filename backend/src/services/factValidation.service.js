const { numericClaims } = require('../utils/numericEvidence');

// Small, deliberately conservative set of equivalent action verbs. Every other
// character must be retained, including names, negation, role, dates and units.
const equivalents = [
  ['reviewed', 'evaluated'],
  ['built', 'created']
];
function normalize(text) {
  return text.trim().replace(/[ \t]+/g, ' ');
}

function optionalPeriod(text) {
  // A single terminal sentence period is the only punctuation edit permitted.
  return text.endsWith('.') && !text.endsWith('..') ? text.slice(0, -1) : text;
}

function sameFacts(original, improved) {
  const before = normalize(original);
  const after = normalize(improved);
  if (!before || !after || before === after) return false;
  const numbers = numericClaims(optionalPeriod(before));
  if (JSON.stringify(numbers) !== JSON.stringify(numericClaims(optionalPeriod(after)))) return false;
  const left = /^([A-Za-z]+)(.*)$/s.exec(optionalPeriod(before));
  const right = /^([A-Za-z]+)(.*)$/s.exec(optionalPeriod(after));
  if (!left || !right || left[2] !== right[2]) return false;
  const first = left[1].toLowerCase();
  const second = right[1].toLowerCase();
  // Capitalization edits to unknown leading words can alter proper nouns or
  // case-sensitive identifiers, so allow only unchanged case or known verbs.
  const known = equivalents.some(group => group.includes(first) && group.includes(second));
  return left[1] === right[1] || known;
}

module.exports = { sameFacts };
