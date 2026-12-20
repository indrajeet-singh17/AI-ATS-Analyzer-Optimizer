const { extractResumeProfile } = require('./resumeExtraction.service');
const { extractJobProfile } = require('./jobDescription.service');
const { matchJobRequirements } = require('./keywordMatching.service');
const { scoreAnalysis, legacyScores } = require('./scoring.service');
const { analyzeResumeText } = require('./ai.service');
const AnalysisError = require('../errors/AnalysisError');
const AppError = require('../errors/AppError');

async function analyzeDocument(document, { jobDescription = '', analysisMode = 'ai_assisted', deadline, runtime, models, requestId } = {}) {
  const profile = extractResumeProfile(document);
  const job = extractJobProfile(jobDescription);
  const comparison = matchJobRequirements(profile, job);
  const scoring = scoreAnalysis(profile, document, comparison);
  const hasLocalResults = scoring.resumeQualityScore !== null || scoring.jobMatchScore !== null;
  const warnings = [];
  let coaching = null;
  let modelUsed = null;
  let mode = 'local';

  if (analysisMode === 'local') {
    deadline?.check();
    if (!hasLocalResults) throw new AppError('INSUFFICIENT_ANALYSIS');
  } else {
    try {
      const result = await analyzeResumeText(profile.sourceText, jobDescription, legacyScores(scoring), profile, { deadline, runtime, models, requestId });
      coaching = result.data;
      modelUsed = result.modelUsed;
      warnings.push(...result.warnings);
      mode = 'complete';
    } catch (error) {
      // Only recognized provider failures permit partial success.
      if (!(error instanceof AnalysisError) || !hasLocalResults) throw error;
      mode = 'partial';
      warnings.push({
        code: error.code,
        message: 'AI coaching could not be completed. Verified local analysis is available.'
      });
    }
  }

  if (scoring.resumeQualityScore === null) {
    warnings.push({ code: 'QUALITY_UNAVAILABLE', message: 'Insufficient recognizable resume evidence to calculate a quality score.' });
  }
  if (scoring.jobMatchBreakdown.status === 'insufficient') {
    warnings.push({ code: 'JOB_MATCH_UNAVAILABLE', message: 'The job description did not provide enough assessable requirements to calculate a job match score.' });
  }
  if (scoring.jobMatchBreakdown.status === 'partial') {
    warnings.push({ code: 'JOB_MATCH_PARTIAL', message: 'Some job requirements could not be reliably assessed.' });
  }

  return { document, profile, comparison, scoring, coaching, modelUsed, mode, warnings };
}

module.exports = { analyzeDocument };
