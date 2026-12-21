const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const logger = require('./utils/logger');

function verifyLocalDependencies() {
  require.resolve('./parsers/extraction.worker');
  require.resolve('mammoth');
  require.resolve('pdfjs-dist/legacy/build/pdf.mjs');
  const assets = path.dirname(require.resolve('pdfjs-dist/package.json'));
  for (const directory of ['cmaps', 'standard_fonts']) {
    fs.accessSync(path.join(assets, directory), fs.constants.R_OK);
  }
}

function startServer(config, { host = '0.0.0.0' } = {}) {
  verifyLocalDependencies();
  const { createApp } = require('./app');
  const app = createApp(config);
  app.locals.analysisReady = false;

  const receiveTimeout = config.REQUEST_RECEIVE_TIMEOUT_MS;
  const server = http.createServer({
    requestTimeout: receiveTimeout,
    headersTimeout: Math.min(10000, receiveTimeout),
    connectionsCheckingInterval: 1000
  }, app);
  let shutdownPromise;
  server.listen(config.PORT, host, () => {
    if (shutdownPromise) return;
    app.locals.analysisReady = true;
    logger.info('Server running', { port: server.address().port, environment: config.NODE_ENV });
  });

  function shutdown() {
    if (shutdownPromise) return shutdownPromise;
    app.locals.analysisReady = false;
    logger.info('Server draining');
    shutdownPromise = new Promise(resolve => {
      let forced = false;
      const timer = setTimeout(() => {
        forced = true;
        logger.warn('Shutdown deadline exceeded');
        // Closing active HTTP connections propagates cancellation to the parser and provider.
        server.closeAllConnections();
      }, config.SHUTDOWN_GRACE_MS);
      timer.unref();
      server.close(() => {
        clearTimeout(timer);
        logger.info('Server stopped');
        resolve({ forced });
      });
    });
    return shutdownPromise;
  }

  return { app, server, shutdown };
}

if (require.main === module) {
  try {
    const config = require('./config/env');
    const { server, shutdown } = startServer(config);
    server.once('error', () => {
      logger.error('Server startup failed', { code: 'LISTEN_FAILED' });
      process.exitCode = 1;
    });
    const stop = async () => {
      const { forced } = await shutdown();
      if (forced) {
        process.exitCode = 1;
        // Give disconnect handlers a final cleanup window, then bound process exit.
        setTimeout(() => process.exit(1), 1000).unref();
      }
    };
    process.once('SIGTERM', stop);
    process.once('SIGINT', stop);
  } catch (error) {
    logger.error('Server startup failed', {
      code: ['INVALID_CONFIGURATION', 'UNSUPPORTED_NODE'].includes(error.code) ? error.code : 'STARTUP_FAILED',
      configurationFields: error.fields
    });
    process.exitCode = 1;
  }
}

module.exports = { startServer };
