const { z } = require('zod');
const { score } = require('./scoring.schema');
const { verifiedRewriteSchema } = require('./bulletRewrite.schema');

const count = z.number().int().nonnegative();
const strings = z.array(z.string());
const category = z.object({
  key: z.string().min(1), weight: z.number().positive(),
  numerator: z.number().nonnegative(), denominator: z.number().nonnegative(),
  score: z.number().min(0).max(100).nullable(), explanation: z.string().min(1),
  evidenceCount: count, requirementCount: count
}).strict().refine(c => c.numerator <= c.denominator &&
  c.score === (c.denominator ? 100 * c.numerator / c.denominator : null));

const breakdown = z.object({
  score, applicableWeight: z.number().nonnegative(), categories: z.array(category)
}).strict();
function reconciles(value) {
  const eligible = value.categories.filter(c => c.score !== null);
  const weight = eligible.reduce((sum, c) => sum + c.weight, 0);
  return value.applicableWeight === weight &&
    value.score === (weight ? Math.round(eligible.reduce((sum, c) => sum + c.score * c.weight, 0) / weight) : null);
}

const keys = ['skills', 'projects', 'experience', 'education', 'keywords', 'formatting'];
const nullableString = z.string().nullable();
const data = z.object({
  atsScore: score, resumeQualityScore: score, jobMatchScore: score,
  qualityBreakdown: breakdown,
  jobMatchBreakdown: breakdown.extend({
    status: z.enum(['absent', 'insufficient', 'partial', 'available']),
    requirementCount: count, assessedCount: count, unassessedCount: count
  }),
  sectionScores: z.object(Object.fromEntries(keys.map(key => [key, score]))).strict(),
  sectionBreakdowns: z.object(Object.fromEntries(keys.map(key => [key, breakdown]))).strict(),
  detectedRole: nullableString, resumeSummary: nullableString,
  experienceAnalysis: nullableString, educationAnalysis: nullableString, finalRecommendation: nullableString,
  strengths: strings, weaknesses: strings, matchedKeywords: strings, missingKeywords: strings,
  recommendedKeywords: strings, skillsDetected: strings, suggestedSkills: strings,
  grammarSuggestions: strings, formattingSuggestions: strings, atsIssues: strings,
  sectionWiseFeedback: z.record(z.string(), z.string()),
  improvedBulletPoints: z.array(verifiedRewriteSchema),
  deterministicFeedback: strings,
  keywordEvidence: z.array(z.object({
    term: z.string().min(1), priority: z.enum(['required', 'preferred', 'unspecified']),
    status: z.enum(['matched', 'missing', 'unassessable']),
    evidenceStrength: z.enum(['none', 'mention', 'contextual', 'documented-duration']),
    resumeEvidenceCount: count, jobEvidenceCount: count, resumeSections: strings
  }).strict())
}).strict();
const comparisonStatus = z.enum(['absent', 'insufficient', 'available']);
const meta = z.object({
  schemaVersion: z.literal('2.0'), analysisMode: z.enum(['complete', 'partial', 'local']),
  aiStatus: z.enum(['available', 'unavailable', 'not_requested']),
  jobDescriptionProvided: z.boolean(), modelUsed: z.string().min(1).nullable(),
  processingTimeMs: count, extractedLength: count, format: z.enum(['pdf', 'docx']),
  pageCount: count.nullable(), extractionWarnings: strings,
  jobMatching: z.object({
    status: comparisonStatus, skillStatus: comparisonStatus,
    matchedRequirements: count, missingRequirements: count, unassessedRequirements: count,
    repetitionWarning: z.boolean()
  }).strict(),
  scoringVersion: z.string().min(1), scoreBasis: z.literal('resume-quality'),
  warnings: z.array(z.object({ code: z.string().min(1), message: z.string().min(1) }).strict())
}).strict();

const analysisResponseSchema = z.object({ success: z.literal(true), data, meta }).strict()
  .superRefine(({ data, meta }, ctx) => {
    const expectedStatus = { complete: 'available', partial: 'unavailable', local: 'not_requested' }[meta.analysisMode];
    const job = data.jobMatchBreakdown;
    const expectedComparisonStatus = job.status === 'partial' ? 'available' : job.status;
    const keywordRows = data.keywordEvidence;
    const matches = keywordRows.filter(row => row.status === 'matched').map(row => row.term);
    const missing = keywordRows.filter(row => row.status === 'missing').map(row => row.term);
    const same = (left, right) => left.length === right.length && left.every((value, index) => value === right[index]);
    const localResult = data.resumeQualityScore !== null || data.jobMatchScore !== null;
    const unavailableCoaching = ['detectedRole', 'resumeSummary', 'experienceAnalysis', 'educationAnalysis', 'finalRecommendation']
      .every(key => data[key] === null) && ['strengths', 'weaknesses', 'grammarSuggestions', 'formattingSuggestions',
      'atsIssues', 'improvedBulletPoints', 'suggestedSkills', 'recommendedKeywords'].every(key => !data[key].length)
      && !Object.keys(data.sectionWiseFeedback).length;
    if (data.atsScore !== data.resumeQualityScore || data.qualityBreakdown.score !== data.resumeQualityScore ||
        job.score !== data.jobMatchScore || !reconciles(data.qualityBreakdown) || !reconciles(job) ||
        keys.some(key => data.sectionScores[key] !== data.sectionBreakdowns[key].score || !reconciles(data.sectionBreakdowns[key])) ||
        job.requirementCount !== job.assessedCount + job.unassessedCount ||
        meta.jobMatching.status !== expectedComparisonStatus ||
        meta.jobMatching.matchedRequirements + meta.jobMatching.missingRequirements !== job.assessedCount ||
        meta.jobMatching.unassessedRequirements !== job.unassessedCount ||
        (['absent', 'insufficient'].includes(job.status) !== (job.score === null)) ||
        meta.jobDescriptionProvided !== (job.status !== 'absent') ||
        meta.aiStatus !== expectedStatus || (meta.modelUsed !== null) !== (meta.analysisMode === 'complete') ||
        (meta.analysisMode !== 'complete' && (!localResult || !unavailableCoaching)) ||
        (meta.analysisMode === 'partial' && !meta.warnings.some(w => ['AI_SERVICE_UNAVAILABLE', 'AI_RESPONSE_INVALID', 'ANALYSIS_TIMEOUT'].includes(w.code))) ||
        (meta.jobDescriptionProvided && (!same(data.matchedKeywords, matches) || !same(data.missingKeywords, missing) ||
          data.recommendedKeywords.length > 0)) ||
        (!meta.jobDescriptionProvided && (data.keywordEvidence.length || data.jobMatchScore !== null ||
          (meta.analysisMode !== 'complete' && (data.matchedKeywords.length || data.missingKeywords.length))))) {
      ctx.addIssue({ code: 'custom', message: 'Inconsistent analysis response' });
    }
  });

module.exports = { analysisResponseSchema };
