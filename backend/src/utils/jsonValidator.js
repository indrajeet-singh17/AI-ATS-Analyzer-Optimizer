const { aiCoachingSchema } = require('../schemas/aiCoaching.schema');
const { validateRewrites } = require('../services/rewriteValidation.service');
const { validatedCoaching } = require('../services/recommendationValidation.service');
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

function parseAndValidateAIResponse(rawText, calculatedScores, profile, sources) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from AI model');
  }

  // Accept one JSON document, optionally fenced for provider compatibility.
  let cleaned = rawText.trim();
  cleaned = cleaned.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();

  // Try parsing JSON
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error('JSON parse failure');
  }

  const scores = validateCalculatedScores(calculatedScores);
  const coaching = aiCoachingSchema.safeParse(parsed);
  if (!coaching.success) throw new Error('Invalid AI coaching schema');
  const { accepted, rejected } = validateRewrites(coaching.data.improvedBulletPoints, sources);
  const validated = validatedCoaching(coaching.data, profile, sources, accepted);
  const warnings = rejected + validated.dropped > 0 ? [{
    code: 'UNVERIFIED_COACHING_OMITTED',
    message: 'Some coaching suggestions were omitted because their supporting evidence could not be verified.'
  }] : [];
  return { data: { ...validated.data, ...scores }, warnings };
}

module.exports = {
  parseAndValidateAIResponse,
  validateCalculatedScores
};
