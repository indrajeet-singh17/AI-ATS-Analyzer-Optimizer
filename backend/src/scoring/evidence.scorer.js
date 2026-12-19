const { detectSections } = require('../services/sectionDetection.service');
const { phraseMatches } = require('../utils/phraseMatching');
const contextSections = new Set(['experience', 'projects', 'volunteer', 'achievements']);
const action = /\b(?:built|developed|implemented|managed|used|using|led|delivered|created|supported|analyzed|designed|prepared|provided|worked with|performed|deployed|maintained|trained|integrated|reduced|increased|improved|saved|achieved|resolved|optimized|reviewed|coordinated|taught|documented)\b/i;

function uniqueRefs(refs) {
  return [...new Map(refs.map(ref => [ref.startOffset + ':' + ref.endOffset, ref])).values()];
}

function uniqueStatements(refs) {
  return [...new Map(refs.map(ref => [ref.matchedText.trim().replace(/^[•●▪*-]\s*/, '').toLowerCase(), ref])).values()];
}

function resumeSkillEvidence(profile) {
  const lines = new Map(detectSections(profile.sourceText).content.map(line => [line.paragraphIndex, line]));
  const cache = new Map();
  return profile.skills.flatMap(skill => {
    const refs = uniqueRefs(skill.evidence).filter(ref => {
      const line = lines.get(ref.paragraphIndex);
      if (!line || /^(?:name|candidate name|location|address|phone|mobile|telephone|email)\s*:/i.test(line.value)) return false;
      const key = ref.paragraphIndex + ':' + ref.matchedText.toLowerCase();
      if (!cache.has(key)) cache.set(key, new Set(phraseMatches(line, ref.matchedText).map(match => match.startOffset)));
      return cache.get(key).has(ref.startOffset);
    });
    if (!refs.length) return [];
    const supported = refs.filter(ref => contextSections.has(ref.section) && action.test(lines.get(ref.paragraphIndex).value));
    return [{ canonicalName: skill.canonicalName, refs, supported }];
  });
}

function actionEvidence(refs) {
  return uniqueStatements(refs.filter(ref => action.test(ref.matchedText)));
}

module.exports = { uniqueRefs, uniqueStatements, resumeSkillEvidence, actionEvidence };
