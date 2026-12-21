const patterns = require('../config/requirementPatterns.config');
const { extractSkills } = require('./skillExtraction.service');
const { evidence, sourceLines } = require('../utils/evidence');
const { canonicalSkill } = require('../utils/canonicalSkills');

const headingKinds = new Map(Object.entries(patterns.headings).flatMap(([kind, labels]) =>
  labels.map(label => [label, kind])));

function splitLine(line, separator) {
  let cursor = 0;
  return line.value.split(separator).flatMap(value => {
    const start = line.value.indexOf(value, cursor);
    cursor = start + value.length;
    const trimmed = value.trim();
    return trimmed ? [{ ...line, value: trimmed, startOffset: line.startOffset + start + value.indexOf(trimmed) }] : [];
  });
}

function classify(line, context) {
  if (patterns.preferred.test(line)) return 'preferred';
  if (patterns.required.test(line)) return 'required';
  return ['required', 'preferred'].includes(context) ? context : 'unspecified';
}

function requirementLines(text) {
  const lines = [];
  let context = null;
  let skillList = false;
  for (let line of sourceLines(text)) {
    const prefix = line.value.match(/^[•●▪*-]\s+/)?.[0] || '';
    line = { ...line, value: line.value.slice(prefix.length), startOffset: line.startOffset + prefix.length };
    const colon = line.value.indexOf(':');
    const label = (colon < 0 ? line.value : line.value.slice(0, colon)).trim().toLowerCase();
    const heading = headingKinds.get(label);
    if (heading) {
      context = heading;
      skillList = heading === 'skills' || /skills|must[- ]have|nice[- ]to[- ]have/.test(label);
      if (colon < 0) continue;
      const remainder = line.value.slice(colon + 1).trimStart();
      if (!remainder) continue;
      line = { ...line, value: remainder, startOffset: line.startOffset + line.value.length - remainder.length };
    }
    if (context === 'other') continue;
    // Split clear clauses, retaining punctuation within skill identifiers and dates.
    const mixedPriority = patterns.preferred.test(line.value) && patterns.required.test(line.value);
    const separators = mixedPriority ? /;\s*|\.\s+(?=[A-Z])|,\s*/ : /;\s*|\.\s+(?=[A-Z])|,\s*(?=(?:preferred|required|nice[- ]to[- ]have|must[- ]have)\s*:)/i;
    for (const clause of splitLine(line, separators)) {
      const marker = /^(preferred|required|nice[- ]to[- ]have|must[- ]have)\s*:\s*/i.exec(clause.value);
      const localContext = marker ? (/preferred|nice/i.test(marker[1]) ? 'preferred' : 'required') : context;
      if (marker) {
        clause.startOffset += marker[0].length;
        clause.value = clause.value.slice(marker[0].length);
      }
      if (clause.value) lines.push({ ...clause, section: localContext || 'unclassified', skillList, priority: classify(clause.value, localContext) });
    }
  }
  return lines;
}

function extractRequirements(text) {
  const requirements = new Map();
  const unclassified = [];
  const rank = { unspecified: 0, preferred: 1, required: 2 };

  function add(kind, term, line, ref = evidence(line), options = {}) {
    const id = kind + ':' + term.toLowerCase();
    const { minimumMonths = null, ambiguous = false, alternatives } = options;
    const next = { id, kind, term, priority: line.priority, ambiguous, minimumMonths, evidence: [ref],
      ...(alternatives ? { alternatives } : {}) };
    const previous = requirements.get(id);
    if (!previous) return requirements.set(id, next);
    // A clear required occurrence takes precedence over preferred mentions.
    // An ambiguous alternative cannot turn a clear preferred mention into a mandatory one.
    if (previous.ambiguous && !ambiguous || previous.ambiguous === ambiguous && rank[next.priority] > rank[previous.priority]) {
      next.evidence = [...previous.evidence, ref];
      requirements.set(id, next);
    } else {
      previous.evidence.push(ref);
    }
  }

  for (const line of requirementLines(text)) {
    // Waived qualifications should never become gaps.
    if (patterns.negative.test(line.value)) {
      unclassified.push(evidence(line));
      continue;
    }
    const explicitList = ['skills', 'required', 'preferred'].includes(line.section);
    // An explicitly listed "X or Y" of known skills is a single requirement,
    // not two mandatory skills or an automatically unassessable condition.
    const options = explicitList ? line.value.replace(/\.$/, '').split(/\s+or\s+/i) : [];
    const alternatives = options.map(canonicalSkill);
    if (alternatives.length >= 2 && alternatives.length <= 20 && alternatives.every(Boolean) &&
        new Set(alternatives).size === alternatives.length) {
      const unique = [...alternatives].sort((a, b) => a.localeCompare(b, 'en'));
      add('skill', unique.join(' or '), line, evidence(line), { alternatives: unique });
      continue;
    }
    const certification = /\b(?:certification|certified|certificate|licen[cs]e)\b/i.test(line.value) || line.section === 'certification';
    const education = /\b(?:bachelor|master|doctorate|degree|diploma|PhD|MBA)\b/i.test(line.value) || line.section === 'education';
    // A credential name is not an independent skill requirement.
    const candidates = certification || education ? [] : extractSkills([{ ...line, section: explicitList ? 'skills' : 'summary' }]);
    const requirementContext = line.section !== 'unclassified' ||
      /\b(?:required|preferred|must|need|seeking|looking for|qualifications?|experience|proficiency|knowledge|skills?|familiarity|ability|responsibilit(?:y|ies)|develop(?:ing)?|build(?:ing)?|prepar(?:e|ing)|provid(?:e|ing)|manag(?:e|ing)|support(?:ing)?|deliver(?:ing)?|accountant|nurse|analyst|engineer|developer|teacher)\b/i.test(line.value);
    const standaloneTerms = candidates.length && line.value.split(/\s*(?:,|\/|\band\b|\bor\b)\s*/i)
      .every(term => canonicalSkill(term.replace(/\.$/, '').trim()));
    const skills = requirementContext || standaloneTerms ? candidates : [];
    const alternative = patterns.alternative.test(line.value) || (skills.length > 1 && /\//.test(line.value) && !/\bCI\/CD\b/i.test(line.value));
    if (alternative) unclassified.push(evidence(line));
    for (const skill of skills) {
      for (const ref of skill.evidence) add('skill', skill.canonicalName, line, { ...ref, section: line.section }, { ambiguous: alternative });
    }
    // Explicit compact skill lists can include terms outside the vocabulary.
    if (explicitList && (line.skillList || /,|\band\b/i.test(line.value)) && !certification && !education && !alternative && !/\b(?:years?|experience|degree|certificate|certification|license|responsible|proficiency|knowledge|ability)\b/i.test(line.value)) {
      for (const part of splitLine(line, /,\s*|\s+\band\b\s+/i)) {
        const term = part.value.replace(/[.]$/, '').replace(/\s+and$/i, '').trim();
        if (!canonicalSkill(term) && /^[\p{L}\p{N}.+#/-]+(?: [\p{L}\p{N}.+#/-]+){0,3}$/u.test(term)
          && !/\b(?:required|preferred|must|skills?|optional|benefits|team|work|you|we|no|without|not)\b/i.test(term)) {
          add('skill', term, part, evidence(part, 0, term.length));
        }
      }
    }

    const duration = /\b(?:at least\s+|minimum(?: of)?\s+)?(\d{1,2})\s*\+?\s*(years?|months?)\s+(?:of\s+)?(?:[\p{L} -]+\s+)?experience\b/iu.exec(line.value);
    if (duration && Number(duration[1]) > 0) {
      const minimumMonths = Number(duration[1]) * (/^year/i.test(duration[2]) ? 12 : 1);
      const general = /^\s*(?:at least\s+|minimum(?: of)?\s+)?\d{1,2}\s*\+?\s*(?:years?|months?)\s+(?:of\s+)?experience(?:\s+(?:required|preferred))?[.!]?\s*$/i.test(line.value);
      // A total career duration cannot establish domain-specific tenure.
      add('experience', line.value, line, undefined, { minimumMonths, ambiguous: !general || alternative });
    } else if (education) {
      add('education', line.value, line, undefined, { ambiguous: alternative });
    } else if (certification) {
      add('certification', line.value, line, undefined, { ambiguous: alternative });
    } else if (/\b(?:industry|domain|sector|experience in|knowledge of)\b/i.test(line.value)) {
      add('domain', line.value, line, undefined, { ambiguous: true });
    } else if (line.section === 'responsibilities' || /^(?:manage|develop|build|support|lead|maintain|deliver|coordinate|design|prepare|provide|analyze)\b/i.test(line.value)) {
      add('responsibility', line.value, line, undefined, { ambiguous: true });
    } else if (/\b(?:qualification|proficiency|ability|authorization|eligibility)\b/i.test(line.value)) {
      add('qualification', line.value, line, undefined, { ambiguous: true });
    } else if (!skills.length && ![...requirements.values()].some(item => item.evidence.some(ref => ref.paragraphIndex === line.paragraphIndex))) {
      unclassified.push(evidence(line));
    }
  }
  return { requirements: [...requirements.values()], unclassified };
}

module.exports = { extractRequirements };
