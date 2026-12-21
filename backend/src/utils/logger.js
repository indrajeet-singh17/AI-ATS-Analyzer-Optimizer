const { MODEL_PRIORITY_LIST } = require('../config/aiModels.config');
const events = new Set(['Document extracted', 'Request failed', 'Resume analysis completed', 'Provider attempt failed',
  'Server running', 'Server draining', 'Server stopped', 'Shutdown deadline exceeded', 'Server startup failed']);
const safeCodes = new Set([
  'INSUFFICIENT_ANALYSIS', 'INSUFFICIENT_TEXT', 'SCANNED_DOCUMENT_UNSUPPORTED', 'PARSE_FAILED', 'PARSE_TIMEOUT',
  'EMPTY_FILE', 'FILE_TOO_LARGE', 'UNSUPPORTED_FILE_TYPE', 'FILE_TYPE_MISMATCH', 'INVALID_DOCUMENT',
  'DOCUMENT_LIMIT_EXCEEDED', 'ORIGIN_DENIED', 'RATE_LIMIT_EXCEEDED', 'ANALYSIS_BUSY', 'INVALID_REQUEST',
  'AI_SERVICE_UNAVAILABLE', 'AI_RESPONSE_INVALID', 'ANALYSIS_TIMEOUT', 'INTERNAL_SERVER_ERROR',
  'SERVICE_DRAINING', 'INVALID_CONFIGURATION', 'UNSUPPORTED_NODE', 'STARTUP_FAILED', 'LISTEN_FAILED'
]);
const extractionWarnings = new Set(['PAGES_WITHOUT_TEXT', 'DOCX_EXTRACTION_WARNING', 'REPLACEMENT_CHARACTERS']);
const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
const validators = {
  requestId: value => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value),
  format: value => ['pdf', 'docx'].includes(value),
  byteSize: nonnegative, characterCount: nonnegative, processingTimeMs: nonnegative,
  pageCount: value => value === null || nonnegative(value),
  port: value => nonnegative(value) && value <= 65535,
  statusCode: value => nonnegative(value) && value >= 100 && value <= 599,
  attempt: value => value === 1 || value === 2,
  code: value => safeCodes.has(value),
  category: value => ['authentication', 'context', 'unavailable', 'transient', 'rate_limit', 'timeout', 'invalid_response', 'cancelled'].includes(value),
  mode: value => ['local', 'partial', 'complete'].includes(value),
  model: value => MODEL_PRIORITY_LIST.includes(value),
  environment: value => ['development', 'production', 'test'].includes(value),
  configurationFields: value => Array.isArray(value) && value.length <= 32 &&
    value.every(field => typeof field === 'string' && /^[A-Z_0-9.]{1,64}$/.test(field)),
  warnings: value => Array.isArray(value) && value.length <= 3 && value.every(item => extractionWarnings.has(item))
};

// Only emit approved events and primitive operational metadata. Unknown fields
// (including nested objects, errors, buffers and credentials) never reach stdout.
function write(level, event, meta) {
  const safe = {};
  for (const [key, validate] of Object.entries(validators)) {
    if (validate(meta?.[key])) safe[key] = meta[key];
  }
  console[level](JSON.stringify({
    timestamp: new Date().toISOString(), level,
    event: events.has(event) ? event : 'Application event', ...safe
  }));
}

const logger = {
  extraction({ format, metadata, warnings }, context = {}) {
    logger.info('Document extracted', { ...context, format, characterCount: metadata.characterCount, pageCount: metadata.pageCount, warnings });
  },
  requestFailure(requestId, statusCode, code) {
    logger[statusCode >= 500 ? 'error' : 'warn']('Request failed', { requestId, statusCode, code });
  },
  info: (event, meta) => write('log', event, meta),
  warn: (event, meta) => write('warn', event, meta),
  error: (event, meta) => write('error', event, meta)
};

module.exports = logger;
