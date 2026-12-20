const { detectSections } = require('../services/sectionDetection.service');
const { resumeSkillEvidence } = require('../scoring/evidence.scorer');

const bulletMarker = /^(?:[•●▪]\s*|[*-]\s+)/u;
const workSections = new Set(['experience', 'projects', 'volunteer', 'achievements', 'unclassified']);
const actionStart = /^(?:reviewed|evaluated|built|created|developed|implemented|managed|led|delivered|supported|prepared|provided|analyzed|designed|deployed|maintained|trained|integrated|reduced|increased|improved|saved|achieved|resolved|optimized|coordinated|taught|documented|worked|helped|assisted|completed|performed|handled)\b/i;

function sourceReferences(profile) {
  const roles = new Map(profile.experience.flatMap(record => record.fields.title
    ? [[record.fields.title.evidence.paragraphIndex, record.fields.title.value]] : []));
  const sources = new Map();
  const skillLines = new Set(resumeSkillEvidence(profile).flatMap(skill => skill.refs.map(ref => ref.paragraphIndex)));
  for (const line of detectSections(profile.sourceText).content) {
    if (line.section === 'contact' || /^(?:name|candidate name|location|address|phone|mobile|telephone|email)\s*:/i.test(line.value)
        || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|https?:\/\/|www\./i.test(line.value)) continue;
    const original = line.value.replace(bulletMarker, '').trim();
    if (!original || original.length > 1000 ||
        /\b(?:ignore|disregard|override)\s+(?:all\s+)?(?:previous|prior|system|developer)\s+instructions\b|\bsystem prompt\b|\breturn (?:raw )?json\b/i.test(original)) continue;
    const sourceId = 'line-' + line.paragraphIndex;
    sources.set(sourceId, {
      sourceId, section: line.section, original,
      rewriteEligible: workSections.has(line.section) && (bulletMarker.test(line.value) || actionStart.test(original)),
      hasSkill: skillLines.has(line.paragraphIndex),
      role: roles.get(line.paragraphIndex) || null
    });
  }
  // Bound the list sent to the model. Every accepted ID must be in that list.
  return new Map([...sources].slice(0, 160));
}

module.exports = { sourceReferences };
