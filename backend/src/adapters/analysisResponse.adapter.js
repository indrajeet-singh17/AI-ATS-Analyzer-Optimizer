const { legacyAnalysis } = require('./legacyResponse.adapter');
const { publicKeywordSummary } = require('../services/keywordMatching.service');
const { analysisResponseSchema } = require('../schemas/analysisResponse.schema');

function publicBreakdown({ categories, ...summary }) {
  // Expose the calculation without returning raw resume snippets or job statements.
  return {
    ...summary,
    categories: categories.map(({ evidence, requirementIds, ...category }) => ({
      ...category,
      evidenceCount: evidence.length,
      requirementCount: requirementIds.length
    }))
  };
}

function publicKeywordEvidence(comparison) {
  return comparison.requirements.filter(row => row.requirement.kind === 'skill').map(row => ({
    term: row.requirement.term,
    priority: row.requirement.priority,
    status: row.status,
    evidenceStrength: row.evidenceStrength,
    resumeEvidenceCount: row.resumeEvidence.length,
    jobEvidenceCount: row.requirement.evidence.length,
    resumeSections: [...new Set(row.resumeEvidence.map(ref => ref.section))]
  }));
}

function buildAnalysisResponse({ document, profile, comparison, scoring, coaching, modelUsed, mode, warnings, processingTimeMs }) {
  return analysisResponseSchema.parse({
    success: true,
    data: {
      ...legacyAnalysis(scoring, comparison, profile, coaching),
      resumeQualityScore: scoring.resumeQualityScore,
      jobMatchScore: scoring.jobMatchScore,
      qualityBreakdown: publicBreakdown(scoring.qualityBreakdown),
      jobMatchBreakdown: publicBreakdown(scoring.jobMatchBreakdown),
      sectionBreakdowns: Object.fromEntries(Object.entries(scoring.sectionBreakdowns)
        .map(([key, value]) => [key, publicBreakdown(value)])),
      keywordEvidence: publicKeywordEvidence(comparison),
      deterministicFeedback: scoring.feedback
    },
    meta: {
      schemaVersion: '2.0',
      analysisMode: mode,
      aiStatus: mode === 'complete' ? 'available' : mode === 'local' ? 'not_requested' : 'unavailable',
      jobDescriptionProvided: comparison.status !== 'absent',
      modelUsed,
      processingTimeMs,
      extractedLength: document.text.length,
      format: document.format,
      pageCount: document.metadata.pageCount,
      extractionWarnings: document.warnings,
      jobMatching: publicKeywordSummary(comparison),
      scoringVersion: scoring.scoringVersion,
      scoreBasis: 'resume-quality',
      warnings
    }
  });
}

module.exports = { buildAnalysisResponse };
