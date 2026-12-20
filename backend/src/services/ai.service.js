const { MODEL_PRIORITY_LIST, MODEL_TIMEOUT_MS } = require('../config/aiModels.config');
const { SYSTEM_PROMPT, buildUserPrompt } = require('../prompts/resumeAnalysis.prompt');
const { callOpenRouterModel } = require('./openrouter.client');
const { parseAndValidateAIResponse, validateCalculatedScores } = require('../utils/jsonValidator');
const env = require('../config/env');
const logger = require('../utils/logger');
const AnalysisError = require('../errors/AnalysisError');
const { extractResumeProfile } = require('./resumeExtraction.service');
const { sourceReferences } = require('../utils/sourceReferences');

/**
 * Analyzes resume text against optional job description using OpenRouter multi-model fallback.
 * @param {string} resumeText 
 * @param {string} jobDescription
 * @param {Object} calculatedScores Trusted backend-calculated scores
 * @returns {Promise<{ data: Object, modelUsed: string }>} Normalized analysis result
 */
async function analyzeResumeText(resumeText, jobDescription = '', calculatedScores, resumeProfile) {
  const key = env.OPENROUTER_API_KEY?.trim();
  if (!key || key === 'your_openrouter_api_key_here' || key === 'dummy_key') {
    throw new AnalysisError('AI_SERVICE_UNAVAILABLE');
  }

  const scores = validateCalculatedScores(calculatedScores);
  const profile = resumeProfile || extractResumeProfile({ text: resumeText, warnings: [] });
  const sources = sourceReferences(profile);
  const userPrompt = buildUserPrompt(resumeText, jobDescription, [...sources.values()]);
  let failure = 'AI_SERVICE_UNAVAILABLE';

  for (const model of MODEL_PRIORITY_LIST) {
    let raw;
    try {
      raw = await callOpenRouterModel(model, SYSTEM_PROMPT, userPrompt, MODEL_TIMEOUT_MS);
    } catch (err) {
      // The client also throws on empty completions and uses the SDK abort signal for timeouts.
      if (/^Empty response returned from model/.test(err.message)) {
        failure = 'AI_RESPONSE_INVALID';
      } else if (err.name === 'AbortError' || ['APIUserAbortError', 'APIConnectionTimeoutError'].includes(err.constructor.name)
          || err.code === 'ETIMEDOUT' || /timed out/i.test(err.message)) {
        failure = 'ANALYSIS_TIMEOUT';
      } else {
        failure = 'AI_SERVICE_UNAVAILABLE';
      }
      logger.warn('Model [' + model + '] failed: ' + failure);
      continue;
    }

    try {
      return { ...parseAndValidateAIResponse(raw, scores, profile, sources), modelUsed: model };
    } catch {
      failure = 'AI_RESPONSE_INVALID';
      logger.warn('Invalid analysis from model [' + model + ']');
    }
  }

  throw new AnalysisError(failure);
}

module.exports = { analyzeResumeText };
