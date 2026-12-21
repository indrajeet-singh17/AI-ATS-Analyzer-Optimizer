const express = require('express');

module.exports = function healthRoutes(isReady) {
  const router = express.Router();
  router.get('/health', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      status: 'ok', service: 'AI Resume Analyzer API', timestamp: new Date().toISOString()
    });
  });
  router.get('/ready', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const ready = isReady();
    res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not_ready' });
  });
  return router;
};
