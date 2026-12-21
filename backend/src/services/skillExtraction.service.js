const aliases = require('../config/skillAliases.config');
const { matchesTerm } = require('../utils/tokenization');
const { evidence } = require('../utils/evidence');

const ambiguous = new Set(['C', 'R', 'JS', 'TS']);
const contextualSections = new Set(['skills', 'experience', 'projects', 'summary', 'objective', 'education', 'training', 'volunteer', 'achievements', 'unclassified']);
const integrationAction = /\b(?:integrated|integrating|integrate)\b[^,;.!?\n]{0,80}\b(?:LLMs?|large language models?)\b/gi;

function isExplicitLlmIntegration(value) {
  return [...value.matchAll(integrationAction)].some(match => match[0] === value) &&
    !/\b(?:no|not|without)\b/i.test(value);
}

function extractSkills(lines) {
  const skills = new Map();
  for (const line of lines) {
    if (!contextualSections.has(line.section)) continue;
    // Profile links beside contact information are not technical skill claims.
    if (line.section === 'unclassified' && /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(line.value)) continue;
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
    // Recognize an explicitly stated integration action even when the object
    // is separated from the verb by a provider or model description.
    if (['projects', 'experience'].includes(line.section)) {
      for (const match of masked.matchAll(integrationAction)) {
        const prefix = masked.slice(0, match.index);
        if (/\b(?:no|not|never|without|want to|learning to)\s*$/i.test(prefix) || !isExplicitLlmIntegration(match[0])) continue;
        const ref = evidence(line, match.index, match.index + match[0].length);
        const name = 'LLM integration';
        if (!skills.has(name)) skills.set(name, { canonicalName: name, matchedTerms: [], evidence: [] });
        const skill = skills.get(name);
        if (!skill.matchedTerms.includes(ref.matchedText)) skill.matchedTerms.push(ref.matchedText);
        if (!skill.evidence.some(item => item.startOffset === ref.startOffset && item.endOffset === ref.endOffset)) skill.evidence.push(ref);
      }
    }
  }
  return [...skills.values()];
}

module.exports = { extractSkills, isExplicitLlmIntegration };
