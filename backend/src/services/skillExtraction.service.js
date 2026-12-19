const aliases = require('../config/skillAliases.config');
const { matchesTerm } = require('../utils/tokenization');
const { evidence } = require('../utils/evidence');

const ambiguous = new Set(['C', 'R', 'JS', 'TS']);
const contextualSections = new Set(['skills', 'experience', 'projects', 'summary', 'objective', 'education', 'training', 'volunteer', 'achievements', 'unclassified']);

function extractSkills(lines) {
  const skills = new Map();
  for (const line of lines) {
    if (!contextualSections.has(line.section)) continue;
    // URLs and emails are contact evidence, not skill evidence.
    const masked = line.value.replace(/https?:\/\/\S+|www\.\S+|(?:github|linkedin)\.com\/\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, value => ' '.repeat(value.length));
    for (const [canonicalName, terms] of Object.entries(aliases)) {
      const lineMatches = [];
      for (const term of terms) {
        for (const match of matchesTerm(masked, term)) {
          if (ambiguous.has(term) && (line.section !== 'skills' || match[0] !== term)) continue;
          if (canonicalName === 'React' && term === 'React' && match[0] !== 'React' && line.section !== 'skills') continue;
          if (canonicalName === 'Excel' && term === 'Excel' && match[0] !== 'Excel' && line.section !== 'skills') continue;
          if (/\b(?:no|without|lack(?:ing)?|not familiar with)\s*$/i.test(masked.slice(0, match.index))) continue;
          lineMatches.push(evidence(line, match.index, match.index + match[0].length));
        }
      }
      lineMatches.sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset);
      let lastEnd = -1;
      for (const ref of lineMatches) {
          if (ref.startOffset < lastEnd) continue;
          lastEnd = ref.endOffset;
          if (!skills.has(canonicalName)) skills.set(canonicalName, { canonicalName, matchedTerms: [], evidence: [] });
          const skill = skills.get(canonicalName);
          if (!skill.matchedTerms.includes(ref.matchedText)) skill.matchedTerms.push(ref.matchedText);
          skill.evidence.push(ref);
      }
    }
  }
  return [...skills.values()];
}

module.exports = { extractSkills };
