const { matchesTerm } = require('./tokenization');
const { evidence } = require('./evidence');

function phraseMatches(line, phrase) {
  // Keep offsets stable while omitting contact URLs, emails and direct negations.
  const masked = line.value.replace(/https?:\/\/\S+|www\.\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, value => ' '.repeat(value.length));
  return matchesTerm(masked, phrase).filter(match => {
    const prefix = masked.slice(Math.max(0, match.index - 160), match.index).split(/[.!?;:\n]/).pop();
    return !/\b(?:no|without|lack(?:ing)?|not familiar with|no experience with|not experienced in|learning|want to learn|interested in)\s*(?:[\w +#.-]{1,50}(?:,\s*|\s+(?:or|and)\s+))?$/i.test(prefix);
  }).map(match => evidence(line, match.index, match.index + match[0].length));
}

module.exports = { phraseMatches };
