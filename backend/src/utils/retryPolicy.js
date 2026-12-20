const ProviderError = require('../errors/ProviderError');

function header(headers, name) {
  if (typeof headers?.get === 'function') return headers.get(name);
  const key = Object.keys(headers || {}).find(key => key.toLowerCase() === name);
  return key ? headers[key] : undefined;
}

function retryAfter(headers, now = Date.now()) {
  const milliseconds = header(headers, 'retry-after-ms');
  if (typeof milliseconds === 'string' && /^\d+(\.\d+)?$/.test(milliseconds.trim())) {
    const value = Number(milliseconds);
    if (Number.isFinite(value)) return Math.ceil(value);
  }
  const value = header(headers, 'retry-after');
  if (typeof value !== 'string' || !value.trim()) return null;
  if (/^\d+(\.\d+)?$/.test(value.trim())) {
    const ms = Number(value) * 1000;
    return Number.isFinite(ms) ? Math.ceil(ms) : null;
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? Math.max(0, timestamp - now) : null;
}

function classifyProviderError(error) {
  if (error instanceof ProviderError) return error;
  const status = Number(error?.status);
  const code = String(error?.code || '');
  const name = error?.constructor?.name || '';
  const message = typeof error?.message === 'string' ? error.message : '';
  if ([401, 402, 403].includes(status)) return new ProviderError('authentication');
  if (status === 429) return new ProviderError('rate_limit', retryAfter(error.headers));
  if (status === 413 || /context_length|too_many_tokens/i.test(code) ||
      status === 400 && /context length|maximum context/i.test(message)) return new ProviderError('context');
  if (status === 404 || status === 400 || status === 422) return new ProviderError('unavailable');
  if (status === 408 || ['APIUserAbortError', 'APIConnectionTimeoutError'].includes(name) ||
      error?.name === 'AbortError' || code === 'ETIMEDOUT' || /timed out/i.test(message)) return new ProviderError('timeout');
  if (status >= 500 || status === 409 || name === 'APIConnectionError' ||
      ['ECONNRESET', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'EPIPE'].includes(code)) {
    return new ProviderError('transient', retryAfter(error?.headers));
  }
  if (/^Empty response returned from model/.test(message)) return new ProviderError('invalid_response');
  return new ProviderError('unavailable');
}

module.exports = { classifyProviderError, retryAfter };
