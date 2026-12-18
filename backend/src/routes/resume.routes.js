const express = require('express');
const upload = require('../middlewares/upload.middleware');
const { validateUploadRequest, verifyResume } = require('../middlewares/validate.middleware');
const { analyzeResume } = require('../controllers/resume.controller');
const { limit, capacity } = require('../middlewares/rateLimit.middleware');
const AppError = require('../errors/AppError');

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
    limit(env.ANALYSIS_WINDOW_MS, env.ANALYSIS_MAX_REQUESTS),
    capacity(env.ANALYSIS_MAX_CONCURRENT),
    receiveResume,
    validateUploadRequest,
    (req, res, next) => {
      if (res.destroyed) return;
      const release = res.locals.startAnalysis();
      verifyResume(req)
        .then(() => {
          if (!res.destroyed) return analyzeResume(req, res, next);
        })
        .finally(release)
        .catch(next);
    }
  );
  return router;
};
