const { parseDocument } = require('../services/parser.service');
const { analyzeDocument } = require('../services/analysis.service');
const { buildAnalysisResponse } = require('../adapters/analysisResponse.adapter');
const logger = require('../utils/logger');

async function analyzeResume(req, res, next) {
  const startTime = Date.now();

  try {
    const file = req.file;
    const jobDescription = req.body.jobDescription || '';

    // 1. Extract raw text from resume buffer (PDF or DOCX)
    req.analysisDeadline?.check();
    const document = await parseDocument(file.buffer, req.document.format, { signal: req.analysisDeadline?.signal, requestId: req.id });
    if (res.destroyed) return;
    req.analysisDeadline?.check();
    const analysis = await analyzeDocument(document, {
      jobDescription, analysisMode: req.body.analysisMode,
      deadline: req.analysisDeadline, runtime: req.aiRuntime, models: req.aiModels, requestId: req.id
    });
    if (res.destroyed) return;
    const processingTimeMs = Date.now() - startTime;
    const response = buildAnalysisResponse({ ...analysis, processingTimeMs });
    logger.info('Resume analysis completed', { requestId: req.id, format: document.format, byteSize: file.size, processingTimeMs, mode: analysis.mode });
    res.status(200).json(response);

  } catch (error) {
    if (!res.destroyed) next(error);
  }
}

module.exports = {
  analyzeResume
};
