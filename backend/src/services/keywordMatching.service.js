const { detectSections } = require('./sectionDetection.service');
const { phraseMatches } = require('../utils/phraseMatching');
const { canonicalSkill } = require('../utils/canonicalSkills');
const { detectRepetition } = require('./keywordIntegrity.service');
const { matchSchema } = require('../schemas/keywordMatch.schema');

const relevantSections = new Set(['skills', 'experience', 'projects', 'summary', 'objective', 'education', 'training', 'volunteer', 'achievements', 'unclassified']);
const contextSections = new Set(['experience', 'projects', 'volunteer', 'achievements']);
const action = /\b(?:built|developed|implemented|managed|used|using|led|delivered|created|supported|analyzed|designed|prepared|provided|worked with|performed|deployed|maintained|trained|integrated)\b/i;

function matchJobRequirements(resume, job) {
  const lines = detectSections(resume.sourceText).content;
  const byParagraph = new Map(lines.map(line => [line.paragraphIndex, line]));
  const contactLine = line => /^(?:name|candidate name|location|address|phone|mobile|telephone|email)\s*:/i.test(line.value);
  const skills = new Map(resume.skills.map(skill => [skill.canonicalName, skill]));
  const jobSkills = new Map();
  const phraseCache = new Map();

  function skillEvidence(term) {
    const canonical = canonicalSkill(term);
    if (canonical) {
      const extracted = skills.get(canonical)?.evidence || [];
      // Recheck the matching phrase against contextual exclusions.
      return extracted.filter(ref => {
        const line = byParagraph.get(ref.paragraphIndex);
        if (!line || contactLine(line)) return false;
        const key = ref.paragraphIndex + ':' + ref.matchedText.toLowerCase();
        if (!phraseCache.has(key)) phraseCache.set(key, new Set(phraseMatches(line, ref.matchedText).map(match => match.startOffset)));
        return phraseCache.get(key).has(ref.startOffset);
      });
    }
    return lines.filter(line => relevantSections.has(line.section) && !contactLine(line))
      .flatMap(line => phraseMatches(line, term));
  }

  function result(requirement, status, resumeEvidence = [], evidenceStrength = 'none') {
    return { requirement, status, resumeEvidence, evidenceStrength };
  }

  const requirements = job.requirements.map(requirement => {
    if (requirement.kind === 'skill') {
      const refs = skillEvidence(requirement.term);
      jobSkills.set(requirement.term, { canonicalName: requirement.term, evidence: refs });
      if (requirement.ambiguous) return result(requirement, 'unassessable', refs, refs.length ? 'mention' : 'none');
      const contextual = refs.some(ref => contextSections.has(ref.section) && action.test(byParagraph.get(ref.paragraphIndex)?.value || ''));
      return result(requirement, refs.length ? 'matched' : 'missing', refs, contextual ? 'contextual' : refs.length ? 'mention' : 'none');
    }
    if (requirement.ambiguous) return result(requirement, 'unassessable');
    if (requirement.kind === 'experience' && requirement.minimumMonths != null) {
      const duration = resume.experienceDuration;
      if (!duration) return result(requirement, 'unassessable');
      return duration.months >= requirement.minimumMonths
        ? result(requirement, 'matched', duration.evidence, 'documented-duration')
        : result(requirement, 'unassessable', duration.evidence, 'documented-duration');
    }
    if (['education', 'certification'].includes(requirement.kind)) {
      const sections = requirement.kind === 'education' ? ['education'] : ['certifications'];
      const phrase = requirement.term.replace(/^(?:required|preferred|must have)\s*:\s*/i, '')
        .replace(/\s+(?:is\s+)?(?:required|preferred|essential)[.!]?$/i, '').replace(/[.!]$/, '').trim();
      const refs = lines.filter(line => sections.includes(line.section)).flatMap(line => phraseMatches(line, phrase));
      if (refs.length) return result(requirement, 'matched', refs, 'mention');
      // Match the stated degree level and exact field within the same education record.
      if (requirement.kind === 'education') {
        const degree = /^(bachelor|master)(?:'s)?\s+degree(?:\s+in\s+(.+))?$/i.exec(phrase);
        if (degree) {
          for (const record of resume.education) {
            const { fields } = record;
            if (fields.degree && new RegExp('^' + degree[1] + "\\b", 'i').test(fields.degree.value)
              && (!degree[2] || fields.field?.value.toLowerCase() === degree[2].toLowerCase())) {
              return result(requirement, 'matched', [fields.degree.evidence, ...(degree[2] ? [fields.field.evidence] : [])], 'mention');
            }
          }
        }
      }
    }
    // Literal text absence cannot establish lack of education, certification or other qualifications.
    return result(requirement, 'unassessable');
  });

  const repetitionWarnings = detectRepetition([...new Map([...skills, ...jobSkills]).values()]);
  const status = job.status === 'absent' ? 'absent' :
    requirements.some(item => item.status !== 'unassessable') ? 'available' : 'insufficient';
  return matchSchema.parse({ status, requirements, repetitionWarnings });
}

// Existing API clients expect arrays of simple strings. Expose only assessed skills
// here. Other requirement types remain in the evidence-based internal comparison.
function adaptKeywordArrays(data, comparison) {
  if (comparison.status === 'absent') return data;
  const assessed = comparison.requirements.filter(item => item.requirement.kind === 'skill');
  const matchedKeywords = assessed.filter(item => item.status === 'matched').map(item => item.requirement.term);
  const missingKeywords = assessed.filter(item => item.status === 'missing').map(item => item.requirement.term);
  return { ...data, matchedKeywords, missingKeywords, recommendedKeywords: [] };
}

function publicKeywordSummary(comparison) {
  const skills = comparison.requirements.filter(item => item.requirement.kind === 'skill');
  const count = (items, status) => items.filter(item => item.status === status).length;
  return {
    status: comparison.status,
    skillStatus: comparison.status === 'absent' ? 'absent' : skills.some(item => item.status !== 'unassessable') ? 'available' : 'insufficient',
    matchedRequirements: count(comparison.requirements, 'matched'),
    missingRequirements: count(comparison.requirements, 'missing'),
    unassessedRequirements: count(comparison.requirements, 'unassessable'),
    repetitionWarning: comparison.repetitionWarnings.length > 0
  };
}

module.exports = { matchJobRequirements, adaptKeywordArrays, publicKeywordSummary };
