const OpenAI = require('openai');
const env = require('../config/env');
const ProviderError = require('../errors/ProviderError');
const { classifyProviderError } = require('../utils/retryPolicy');

// The installed SDK v4 debug switch can dump request bodies and responses.
// This process handles personal documents, so disable that SDK debug output.
if (process.env.DEBUG === 'true') process.env.DEBUG = 'false';

const openaiClient = new OpenAI({
  baseURL: env.OPENROUTER_BASE_URL,
  apiKey: env.OPENROUTER_API_KEY || 'dummy_key',
  maxRetries: 0,
  defaultHeaders: {
    'HTTP-Referer': env.FRONTEND_URL,
    'X-Title': 'AI Resume Analyzer & ATS Optimizer'
  }
});

async function callOpenRouterModel(modelName, systemPrompt, userPrompt, timeoutMs, signal) {
  signal?.throwIfAborted();
  const response = await openaiClient.chat.completions.create({
    model: modelName,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.2,
    max_tokens: 3000,
    response_format: { type: 'json_object' },
    provider: { allow_fallbacks: false, require_parameters: true }
  }, {
    timeout: timeoutMs,
    maxRetries: 0,
    signal
  }).catch(error => { throw classifyProviderError(error); });
  // Some upstream failures arrive in a successful HTTP response.
  if (response.error) {
    const error = new Error('Upstream response error');
    error.status = Number(response.error.code);
    throw error;
  }
  const choice = response.choices?.[0];
  const content = choice?.message?.content;
  if (['length', 'content_filter', 'error'].includes(choice?.finish_reason) ||
      typeof content !== 'string' || !content.trim()) {
    throw new ProviderError('invalid_response');
  }
  return content.trim();
}

module.exports = { callOpenRouterModel };
