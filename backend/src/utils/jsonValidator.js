/**
 * Cleans markdown fences, parses JSON, and normalizes output schema.
 */
function requireScore(value) {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    throw new Error('Expected an integer score between 0 and 100');
  }
  return value;
}

function validateCalculatedScores(scores) {
  return {
    atsScore: requireScore(scores?.atsScore),
    sectionScores: Object.fromEntries(['skills', 'projects', 'experience', 'education', 'keywords', 'formatting']
      .map(key => [key, requireScore(scores?.sectionScores?.[key])]))
  };
}

function ensureArray(val) {
  if (Array.isArray(val)) return val.map(item => String(item).trim()).filter(Boolean);
  if (typeof val === 'string' && val.trim()) return [val.trim()];
  return [];
}

function parseAndValidateAIResponse(rawText, calculatedScores) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from AI model');
  }

  // Strip markdown code fences if present
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();

  // Try parsing JSON
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    // Attempt extract substring between first { and last }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const extracted = cleaned.substring(firstBrace, lastBrace + 1);
      parsed = JSON.parse(extracted);
    } else {
      throw new Error(`JSON parse failure: ${err.message}`);
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Parsed response is not an object');
  }

  // Missing keyword evidence must not be normalized to a finding of zero gaps.
  for (const field of ['matchedKeywords', 'missingKeywords']) {
    if (!Array.isArray(parsed[field]) || !parsed[field].every(item => typeof item === 'string' && item.trim())) {
      throw new Error('Invalid keyword list: ' + field);
    }
  }
  for (const field of ['resumeSummary', 'finalRecommendation']) {
    if (typeof parsed[field] !== 'string' || !parsed[field].trim()) {
      throw new Error('Missing coaching field: ' + field);
    }
  }
  const scores = validateCalculatedScores(calculatedScores);
  const normalized = {
    atsScore: scores.atsScore,
    detectedRole: String(parsed.detectedRole || '').trim(),
    resumeSummary: String(parsed.resumeSummary || '').trim(),
    strengths: ensureArray(parsed.strengths),
    weaknesses: ensureArray(parsed.weaknesses),
    missingKeywords: ensureArray(parsed.missingKeywords),
    matchedKeywords: ensureArray(parsed.matchedKeywords),
    recommendedKeywords: ensureArray(parsed.recommendedKeywords),
    skillsDetected: ensureArray(parsed.skillsDetected),
    suggestedSkills: ensureArray(parsed.suggestedSkills),
    sectionScores: scores.sectionScores,
    experienceAnalysis: String(parsed.experienceAnalysis || '').trim(),
    educationAnalysis: String(parsed.educationAnalysis || '').trim(),
    grammarSuggestions: ensureArray(parsed.grammarSuggestions),
    formattingSuggestions: ensureArray(parsed.formattingSuggestions),
    atsIssues: ensureArray(parsed.atsIssues),
    sectionWiseFeedback: {
      summary: String(parsed.sectionWiseFeedback?.summary || '').trim(),
      experience: String(parsed.sectionWiseFeedback?.experience || '').trim(),
      education: String(parsed.sectionWiseFeedback?.education || '').trim(),
      skills: String(parsed.sectionWiseFeedback?.skills || '').trim(),
      projects: String(parsed.sectionWiseFeedback?.projects || '').trim()
    },
    improvedBulletPoints: Array.isArray(parsed.improvedBulletPoints)
      ? parsed.improvedBulletPoints.map(bp => ({
          original: String(bp?.original || '').trim(),
          improved: String(bp?.improved || '').trim()
        })).filter(bp => bp.original && bp.improved)
      : [],
    finalRecommendation: String(parsed.finalRecommendation || '').trim()
  };

  return normalized;
}

module.exports = {
  parseAndValidateAIResponse,
  validateCalculatedScores
};
