const { fork } = require('node:child_process');
const AppError = require('../errors/AppError');
const { extraction } = require('../config/document.config');
const schema = require('../schemas/parsedDocument.schema');
const { cleanExtractedText } = require('../utils/textNormalization');
const logger = require('../utils/logger');

async function parseDocument(buffer, format, options = {}) {
  if (!['pdf', 'docx'].includes(format)) throw new AppError('UNSUPPORTED_FILE_TYPE');
  const { signal, requestId, ...limitOptions } = options;
  signal?.throwIfAborted();
  const limits = { ...extraction, ...limitOptions };
  const worker = fork(require.resolve('../parsers/extraction.worker'), [], {
    execArgv: ['--max-old-space-size=' + limits.heapMiB],
    serialization: 'advanced',
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    env: { SystemRoot: process.env.SystemRoot || '' }
  });
  const closed = new Promise(resolve => worker.once('close', resolve));
  let timer;
  let abort;
  try {
    const result = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new AppError('PARSE_TIMEOUT')), limits.timeoutMs);
      abort = () => reject(signal.reason);
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) return abort();
      worker.once('message', resolve);
      const failed = () => reject(new AppError('PARSE_FAILED'));
      worker.on('error', failed);
      worker.once('exit', failed);
      worker.send({ bytes: buffer, format, limits });
    });
    if (result.error) throw new AppError(result.error);
    const parsed = schema.safeParse(result.document);
    if (!parsed.success) throw new AppError('PARSE_FAILED');
    logger.extraction({ format: parsed.data.format, metadata: parsed.data.metadata, warnings: parsed.data.warnings }, { requestId, byteSize: buffer.length });
    return parsed.data;
  } finally {
    clearTimeout(timer);
    if (abort) signal?.removeEventListener('abort', abort);
    // Keep the analysis slot reserved until the parser has actually stopped.
    if (worker.pid && worker.exitCode === null) worker.kill('SIGKILL');
    await closed;
  }
}

// Retain the string interface for existing callers with verified documents.
async function parseResumeBuffer(buffer, originalName) {
  const format = originalName.split('.').pop().toLowerCase();
  return (await parseDocument(buffer, format)).text;
}

module.exports = { parseDocument, parseResumeBuffer, cleanExtractedText };
