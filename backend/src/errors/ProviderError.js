const types = {
  authentication: { code: 'AI_SERVICE_UNAVAILABLE', terminal: true },
  context: { code: 'AI_SERVICE_UNAVAILABLE', terminal: true },
  unavailable: { code: 'AI_SERVICE_UNAVAILABLE' },
  transient: { code: 'AI_SERVICE_UNAVAILABLE', retryable: true },
  rate_limit: { code: 'AI_SERVICE_UNAVAILABLE', retryable: true },
  timeout: { code: 'ANALYSIS_TIMEOUT', retryable: true },
  invalid_response: { code: 'AI_RESPONSE_INVALID' },
  cancelled: { code: null, terminal: true }
};

class ProviderError extends Error {
  constructor(category, retryAfterMs = null) {
    const type = types[category];
    super('AI provider failure: ' + category);
    this.name = 'ProviderError';
    this.category = category;
    this.analysisCode = type.code;
    this.terminal = !!type.terminal;
    this.retryable = !!type.retryable;
    this.retryAfterMs = retryAfterMs;
  }
}

module.exports = ProviderError;
