const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const securityConfig = require('./config/security.config');
const resumeRoutes = require('./routes/resume.routes');
const healthRoutes = require('./routes/health.routes');
const AppError = require('./errors/AppError');
const requestId = require('./middlewares/requestId.middleware');
const { limit } = require('./middlewares/rateLimit.middleware');
const errorHandler = require('./middlewares/errorHandler.middleware');

function createApp(config) {
  const app = express();
  app.locals.analysisReady = true;
  const security = securityConfig(config);
  app.set('trust proxy', config.TRUST_PROXY_HOPS || false);
  app.use(requestId);
  app.use(helmet(security.helmet));
  app.use(cors(security.cors));
  app.use(limit(config.API_WINDOW_MS, config.API_MAX_REQUESTS));

  app.use(healthRoutes(() => app.locals.analysisReady));
  app.use('/api/resume', (req, res, next) => {
    if (!app.locals.analysisReady) {
      res.setHeader('Cache-Control', 'no-store');
      return next(new AppError('SERVICE_DRAINING'));
    }
    next();
  }, resumeRoutes(config));
  app.use(errorHandler);
  return app;
}

module.exports = createApp(env);
module.exports.createApp = createApp;
