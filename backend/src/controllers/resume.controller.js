const { parseDocument } = require('../services/parser.service');
const { analyzeResumeText } = require('../services/ai.service');
const { extractResumeProfile } = require('../services/resumeExtraction.service');
const logger = require('../utils/logger');

async function analyzeResume(req, res, next) {
  const startTime = Date.now();

  try {
    const file = req.file;
    const jobDescription = req.body.jobDescription || '';

    // 1. Extract raw text from resume buffer (PDF or DOCX)
    const document = await parseDocument(file.buffer, req.document.format);
    if (res.destroyed) return;
    const profile = extractResumeProfile(document);
    const resumeText = profile.sourceText;
    const { metadata, warnings } = document;

    // Only validated model output reaches the success envelope. Failures go to next(error).
    const { data: analysisResult, modelUsed } = await analyzeResumeText(resumeText, jobDescription);

    const processingTimeMs = Date.now() - startTime;

    logger.info(`Resume analysis completed successfully in ${processingTimeMs}ms using model [${modelUsed}]`);

    // 3. Return normalized ATS analysis response
    res.status(200).json({
      success: true,
      data: analysisResult,
      meta: {
        modelUsed: modelUsed,
        processingTimeMs: processingTimeMs,
        extractedLength: resumeText.length,
        format: req.document.format,
        pageCount: metadata.pageCount,
        extractionWarnings: warnings
      }
    });

  } catch (error) {
    next(error);
  }
}

module.exports = {
  analyzeResume
};
