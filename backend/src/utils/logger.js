const logger = {
  extraction({ format, metadata, warnings }) {
    logger.info('Document extracted', { format, ...metadata, warnings });
  },
  requestFailure(requestId, statusCode, code) {
    const level = statusCode >= 500 ? 'error' : 'warn';
    logger[level]('Request failed', { requestId, statusCode, code });
  },
  info: (msg, meta = {}) => {
    console.log(`[INFO] [${new Date().toISOString()}] ${msg}`, Object.keys(meta).length ? meta : '');
  },
  warn: (msg, meta = {}) => {
    console.warn(`[WARN] [${new Date().toISOString()}] ${msg}`, Object.keys(meta).length ? meta : '');
  },
  error: (msg, meta = {}) => {
    console.error(`[ERROR] [${new Date().toISOString()}] ${msg}`, Object.keys(meta).length ? meta : '');
  }
};

module.exports = logger;
