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
    const document = await parseDocument(file.buffer, req.document.format);
    if (res.destroyed) return;
    const analysis = await analyzeDocument(document, { jobDescription, analysisMode: req.body.analysisMode });
    if (res.destroyed) return;
    const processingTimeMs = Date.now() - startTime;
    const response = buildAnalysisResponse({ ...analysis, processingTimeMs });
    logger.info(`Resume analysis completed in ${processingTimeMs}ms [${analysis.mode}]`);
    res.status(200).json(response);

  } catch (error) {
    next(error);
  }
}

module.exports = {
  analyzeResume
};
