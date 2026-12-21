const { MODEL_PRIORITY_LIST } = require('../config/aiModels.config');
const { getAiRuntime } = require('../config/aiRuntime.config');
const { SYSTEM_PROMPT, buildUserPrompt } = require('../prompts/resumeAnalysis.prompt');
const { callOpenRouterModel } = require('./openrouter.client');
const { parseAndValidateAIResponse, validateCalculatedScores } = require('../utils/jsonValidator');
const env = require('../config/env');
const AnalysisError = require('../errors/AnalysisError');
const { extractResumeProfile } = require('./resumeExtraction.service');
const { prepareProviderContent } = require('./privacy.service');
const { runModelFallback } = require('./modelFallback.service');

/**
 * Analyzes resume text against optional job description using OpenRouter multi-model fallback.
 * @param {string} resumeText 
 * @param {string} jobDescription
 * @param {Object} calculatedScores Trusted backend-calculated scores
 * @returns {Promise<{ data: Object, modelUsed: string }>} Normalized analysis result
 */
async function analyzeResumeText(resumeText, jobDescription = '', calculatedScores, resumeProfile, options = {}) {
  options.deadline?.check();
  const key = env.OPENROUTER_API_KEY?.trim();
  if ((options.runtime?.enabled ?? env.AI_COACHING_ENABLED) === false ||
      !key || key === 'your_openrouter_api_key_here' || key === 'dummy_key') {
    throw new AnalysisError('AI_SERVICE_UNAVAILABLE');
  }

  const scores = validateCalculatedScores(calculatedScores);
  const profile = resumeProfile || extractResumeProfile({ text: resumeText, warnings: [] });
  const { resumeText: providerText, jobDescription: providerJob, sources } = prepareProviderContent(profile, jobDescription);
  if (!sources.size) throw new AnalysisError('AI_RESPONSE_INVALID');
  const userPrompt = buildUserPrompt(providerText, providerJob, [...sources.values()]);
  return runModelFallback({
    models: options.models || env.OPENROUTER_MODELS || MODEL_PRIORITY_LIST,
    runtime: options.runtime || getAiRuntime(env),
    parentDeadline: options.deadline,
    requestId: options.requestId,
    requestModel: (model, timeout, signal) => callOpenRouterModel(model, SYSTEM_PROMPT, userPrompt, timeout, signal),
    validate: raw => parseAndValidateAIResponse(raw, scores, profile, sources)
  });
}

module.exports = { analyzeResumeText };
