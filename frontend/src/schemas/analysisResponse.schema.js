const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const score = value => value === null || Number.isInteger(value) && value >= 0 && value <= 100;
const strings = value => Array.isArray(value) && value.every(item => typeof item === 'string');
const nullableString = value => value === null || typeof value === 'string';
const count = value => Number.isInteger(value) && value >= 0;
const keys = ['skills', 'projects', 'experience', 'education', 'keywords', 'formatting'];
const arrayFields = ['strengths', 'weaknesses', 'matchedKeywords', 'missingKeywords', 'recommendedKeywords',
  'skillsDetected', 'suggestedSkills', 'grammarSuggestions', 'formattingSuggestions', 'atsIssues'];
const textFields = ['detectedRole', 'resumeSummary', 'experienceAnalysis', 'educationAnalysis', 'finalRecommendation'];

function validBreakdown(value) {
  if (!object(value) || !score(value.score) || !Array.isArray(value.categories)) return false;
  const valid = value.categories.every(c => object(c) && typeof c.key === 'string' &&
    Number.isFinite(c.weight) && c.weight > 0 &&
    Number.isFinite(c.numerator) && c.numerator >= 0 && Number.isFinite(c.denominator) &&
    c.denominator >= c.numerator && c.score === (c.denominator ? 100 * c.numerator / c.denominator : null) &&
    typeof c.explanation === 'string' && count(c.evidenceCount) && count(c.requirementCount));
  if (!valid) return false;
  const eligible = value.categories.filter(c => c.score !== null);
  const weight = eligible.reduce((total, c) => total + c.weight, 0);
  return value.applicableWeight === weight &&
    value.score === (weight ? Math.round(eligible.reduce((total, c) => total + c.score * c.weight, 0) / weight) : null);
}

function validCoaching(data, legacy) {
  const field = (name, validator) => legacy && data[name] === undefined || validator(data[name]);
  return arrayFields.every(key => field(key, strings)) &&
    textFields.every(key => field(key, nullableString)) &&
    field('sectionWiseFeedback', value => object(value) && Object.values(value).every(item => typeof item === 'string')) &&
    field('improvedBulletPoints', value => Array.isArray(value) && value.every(bp =>
      object(bp) && typeof bp.original === 'string' && typeof bp.improved === 'string' &&
      (bp.verificationStatus === undefined ||
        typeof bp.sourceId === 'string' && /^line-\d{1,4}$/.test(bp.sourceId) &&
        bp.verificationStatus === 'verified' && strings(bp.metricSuggestions))));
}

export function isValidAnalysisResponse(response) {
  if (!object(response) || response.success !== true || !object(response.data)) return false;
  const { data } = response;
  const meta = response.meta ?? {};
  if (!object(meta)) return false;
  if (meta.schemaVersion === undefined) {
    return score(data.atsScore) && validCoaching(data, true) &&
      (data.sectionScores == null || object(data.sectionScores) &&
        keys.every(key => data.sectionScores[key] === undefined || score(data.sectionScores[key])));
  }
  if (meta.schemaVersion !== '2.0' || !validCoaching(data, false)) return false;
  const modeStatus = { complete: 'available', partial: 'unavailable', local: 'not_requested' };
  const job = data.jobMatchBreakdown;
  const comparison = meta.jobMatching;
  const keywordEvidence = data.keywordEvidence;
  const keywordTerms = status => keywordEvidence.filter(row => row.status === status).map(row => row.term);
  const sameTerms = (actual, expected) => actual.length === expected.length && actual.every((term, index) => term === expected[index]);
  return score(data.resumeQualityScore) && score(data.jobMatchScore) && data.atsScore === data.resumeQualityScore &&
    validBreakdown(data.qualityBreakdown) && data.qualityBreakdown.score === data.resumeQualityScore &&
    validBreakdown(job) && job.score === data.jobMatchScore &&
    ['absent', 'insufficient', 'partial', 'available'].includes(job.status) &&
    ['requirementCount', 'assessedCount', 'unassessedCount'].every(key => Number.isInteger(job[key]) && job[key] >= 0) &&
    job.requirementCount === job.assessedCount + job.unassessedCount &&
    (['absent', 'insufficient'].includes(job.status) === (job.score === null)) &&
    typeof meta.jobDescriptionProvided === 'boolean' && meta.jobDescriptionProvided === (job.status !== 'absent') &&
    object(comparison) && ['absent', 'insufficient', 'available'].includes(comparison.status) &&
    ['absent', 'insufficient', 'available'].includes(comparison.skillStatus) &&
    ['matchedRequirements', 'missingRequirements', 'unassessedRequirements'].every(key => count(comparison[key])) &&
    typeof comparison.repetitionWarning === 'boolean' &&
    comparison.status === (job.status === 'partial' ? 'available' : job.status) &&
    comparison.matchedRequirements + comparison.missingRequirements === job.assessedCount &&
    comparison.unassessedRequirements === job.unassessedCount &&
    object(data.sectionScores) && object(data.sectionBreakdowns) &&
    keys.every(key => score(data.sectionScores[key]) && validBreakdown(data.sectionBreakdowns[key]) &&
      data.sectionBreakdowns[key].score === data.sectionScores[key]) &&
    Array.isArray(keywordEvidence) && keywordEvidence.every(row => object(row) && typeof row.term === 'string' && row.term.trim() &&
      ['required', 'preferred', 'unspecified'].includes(row.priority) && ['matched', 'missing', 'unassessable'].includes(row.status) &&
      ['none', 'mention', 'contextual', 'documented-duration'].includes(row.evidenceStrength) &&
      count(row.resumeEvidenceCount) && count(row.jobEvidenceCount) && strings(row.resumeSections)) &&
    (meta.jobDescriptionProvided ? sameTerms(data.matchedKeywords, keywordTerms('matched')) &&
      sameTerms(data.missingKeywords, keywordTerms('missing')) && !data.recommendedKeywords.length : !keywordEvidence.length) &&
    strings(data.deterministicFeedback) &&
    Object.hasOwn(modeStatus, meta.analysisMode) && meta.aiStatus === modeStatus[meta.analysisMode] &&
    (meta.analysisMode === 'complete' ? typeof meta.modelUsed === 'string' && !!meta.modelUsed :
      meta.modelUsed === null && (data.resumeQualityScore !== null || data.jobMatchScore !== null) &&
      textFields.every(key => data[key] === null) && ['strengths','weaknesses','grammarSuggestions','formattingSuggestions','atsIssues',
        'improvedBulletPoints','suggestedSkills','recommendedKeywords'].every(key => !data[key].length) &&
      !Object.keys(data.sectionWiseFeedback).length) &&
    Array.isArray(meta.warnings) && meta.warnings.every(w => object(w) && typeof w.code === 'string' && typeof w.message === 'string') &&
    (meta.analysisMode !== 'partial' || meta.warnings.some(w => ['AI_SERVICE_UNAVAILABLE','AI_RESPONSE_INVALID','ANALYSIS_TIMEOUT'].includes(w.code))) &&
    typeof meta.scoringVersion === 'string' && meta.scoreBasis === 'resume-quality' &&
    count(meta.processingTimeMs) && count(meta.extractedLength) &&
    ['pdf', 'docx'].includes(meta.format) && (meta.pageCount === null || count(meta.pageCount)) &&
    strings(meta.extractionWarnings);
}
