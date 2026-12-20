const { legacyScores } = require('../services/scoring.service');
const { adaptKeywordArrays } = require('../services/keywordMatching.service');
const { resumeSkillEvidence } = require('../scoring/evidence.scorer');

// Keep array fields and the legacy score alias stable for existing consumers.
function legacyAnalysis(scoring, comparison, profile, coaching) {
  const data = coaching || {
    detectedRole: null,
    resumeSummary: null,
    strengths: [],
    weaknesses: [],
    matchedKeywords: [],
    missingKeywords: [],
    recommendedKeywords: [],
    skillsDetected: resumeSkillEvidence(profile).map(skill => skill.canonicalName),
    suggestedSkills: [],
    experienceAnalysis: null,
    educationAnalysis: null,
    grammarSuggestions: [],
    formattingSuggestions: [],
    atsIssues: [],
    sectionWiseFeedback: {},
    improvedBulletPoints: [],
    finalRecommendation: null
  };
  return adaptKeywordArrays({ ...data, ...legacyScores(scoring) }, comparison);
}

module.exports = { legacyAnalysis };
