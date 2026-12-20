const { numericClaims } = require('../utils/numericEvidence');
const { resumeSkillEvidence } = require('../scoring/evidence.scorer');

const templates = {
  clarify_scope: 'Clarify the scope of this documented work if you can verify the details.',
  quantify_if_known: 'If you have a verified measurement for this work, consider adding it.',
  clarify_skill_context: 'Explain how you used this stated skill, where the details are supported.',
  review_wording: 'Review the wording for clarity while preserving the original facts.',
  clarify_qualification: 'Clarify the qualification or completion status if you can verify it.'
};

function validateRecommendations(proposals, sources) {
  const accepted = [];
  const seen = new Set();
  let rejected = 0;
  for (const proposal of proposals) {
    const source = sources.get(proposal.sourceId);
    const key = proposal.sourceId + ':' + proposal.category;
    const eligible = source && !seen.has(key) &&
      (proposal.category !== 'clarify_scope' || source.rewriteEligible) &&
      (proposal.category !== 'quantify_if_known' || source.rewriteEligible && !numericClaims(source.original).length) &&
      (proposal.category !== 'clarify_skill_context' || source.hasSkill && ['skills', 'experience', 'projects'].includes(source.section)) &&
      (proposal.category !== 'clarify_qualification' || ['education', 'certifications', 'training'].includes(source.section));
    if (!eligible) { rejected++; continue; }
    seen.add(key);
    accepted.push({ ...proposal, text: source.original + ' — ' + templates[proposal.category], section: source.section });
  }
  return { accepted, rejected };
}

function validatedCoaching(coaching, profile, sources, rewrites) {
  const role = coaching.roleSourceId === null ? null : sources.get(coaching.roleSourceId)?.role;
  const summarySources = [...new Set(coaching.summarySourceIds)].map(id => sources.get(id)).filter(Boolean);
  const { accepted, rejected } = validateRecommendations(coaching.recommendations, sources);
  const dropped = rejected + (coaching.roleSourceId !== null && !role ? 1 : 0) +
    [...new Set(coaching.summarySourceIds)].length - summarySources.length;
  if (!role && !summarySources.length && !accepted.length && !rewrites.length) throw new Error('No supported coaching evidence');
  const sectionWiseFeedback = {};
  for (const item of accepted) {
    if (!sectionWiseFeedback[item.section]) sectionWiseFeedback[item.section] = item.text;
  }
  return {
    data: {
      detectedRole: role || null,
      resumeSummary: summarySources.length ? summarySources.map(source => source.original).join('\n') : null,
      strengths: [], weaknesses: accepted.filter(item => item.category !== 'review_wording').map(item => item.text),
      missingKeywords: [], matchedKeywords: [], recommendedKeywords: [],
      skillsDetected: resumeSkillEvidence(profile).map(skill => skill.canonicalName),
      suggestedSkills: [],
      experienceAnalysis: null, educationAnalysis: null,
      grammarSuggestions: accepted.filter(item => item.category === 'review_wording').map(item => item.text),
      formattingSuggestions: [], atsIssues: [], sectionWiseFeedback,
      improvedBulletPoints: rewrites,
      finalRecommendation: accepted[0]?.text || null
    },
    dropped
  };
}

module.exports = { validateRecommendations, validatedCoaching };
