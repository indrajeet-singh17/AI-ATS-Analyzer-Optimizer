const DEFAULTS = Object.freeze({
  ANALYSIS_DEADLINE_MS: 60000,
  AI_TOTAL_TIMEOUT_MS: 40000,
  AI_MODEL_TIMEOUT_MS: 15000,
  AI_MAX_RETRIES_PER_MODEL: 1,
  AI_RETRY_DELAY_MS: 250
});

function getAiRuntime(config = {}) {
  return {
    enabled: config.AI_COACHING_ENABLED !== false,
    requestTimeoutMs: config.ANALYSIS_DEADLINE_MS ?? DEFAULTS.ANALYSIS_DEADLINE_MS,
    totalTimeoutMs: config.AI_TOTAL_TIMEOUT_MS ?? DEFAULTS.AI_TOTAL_TIMEOUT_MS,
    modelTimeoutMs: config.AI_MODEL_TIMEOUT_MS ?? DEFAULTS.AI_MODEL_TIMEOUT_MS,
    maxRetriesPerModel: config.AI_MAX_RETRIES_PER_MODEL ?? DEFAULTS.AI_MAX_RETRIES_PER_MODEL,
    retryDelayMs: config.AI_RETRY_DELAY_MS ?? DEFAULTS.AI_RETRY_DELAY_MS
  };
}

module.exports = { DEFAULTS, getAiRuntime };
