const express = require('express');
const upload = require('../middlewares/upload.middleware');
const { validateUploadRequest, verifyResume } = require('../middlewares/validate.middleware');
const { analyzeResume } = require('../controllers/resume.controller');
const { limit, capacity } = require('../middlewares/rateLimit.middleware');
const AppError = require('../errors/AppError');
const AnalysisError = require('../errors/AnalysisError');
const ProviderError = require('../errors/ProviderError');
const { createDeadline } = require('../utils/requestDeadline');
const { getAiRuntime } = require('../config/aiRuntime.config');

function receiveResume(req, res, next) {
  if (!req.is('multipart/form-data')) return next(new AppError('INVALID_REQUEST'));
  upload.single('resume')(req, res, err => {
    if (err && !err.code) return next(new AppError('INVALID_REQUEST'));
    next(err);
  });
}

module.exports = function resumeRoutes(env) {
  const router = express.Router();
  router.post('/analyze',
    (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); },
    limit(env.ANALYSIS_WINDOW_MS, env.ANALYSIS_MAX_REQUESTS),
    capacity(env.ANALYSIS_MAX_CONCURRENT),
    receiveResume,
    validateUploadRequest,
    (req, res, next) => {
      if (res.destroyed) return;
      const release = res.locals.startAnalysis();
      const disconnected = new AbortController();
      const onClose = () => {
        if (!res.writableFinished) disconnected.abort(new ProviderError('cancelled'));
      };
      res.once('close', onClose);
      req.aiRuntime = getAiRuntime(env);
      req.aiModels = env.OPENROUTER_MODELS;
      req.analysisDeadline = createDeadline(req.aiRuntime.requestTimeoutMs, {
        parentSignal: disconnected.signal, reason: new AnalysisError('ANALYSIS_TIMEOUT')
      });
      verifyResume(req)
        .then(() => {
          if (!res.destroyed) {
            req.analysisDeadline.check();
            return analyzeResume(req, res, next);
          }
        })
        .finally(() => {
          res.off('close', onClose);
          req.analysisDeadline.dispose();
          release();
        })
        .catch(error => { if (!res.destroyed) next(error); });
    }
  );
  return router;
};
