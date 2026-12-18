const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const securityConfig = require('./config/security.config');
const resumeRoutes = require('./routes/resume.routes');
const requestId = require('./middlewares/requestId.middleware');
const { limit } = require('./middlewares/rateLimit.middleware');
const errorHandler = require('./middlewares/errorHandler.middleware');

function createApp(config) {
  const app = express();
  const security = securityConfig(config);
  app.set('trust proxy', config.TRUST_PROXY_HOPS || false);
  app.use(requestId);
  app.use(helmet(security.helmet));
  app.use(cors(security.cors));
  app.use(limit(config.API_WINDOW_MS, config.API_MAX_REQUESTS));

  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'AI Resume Analyzer API',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/resume', resumeRoutes(config));
  app.use(errorHandler);
  return app;
}

module.exports = createApp(env);
module.exports.createApp = createApp;
