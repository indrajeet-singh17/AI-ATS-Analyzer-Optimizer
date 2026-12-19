const { scoreResumeQuality } = require('../scoring/resumeQuality.scorer');
const { scoreJobMatch } = require('../scoring/jobMatch.scorer');
const { category, aggregate } = require('../scoring/scoreAggregator');
const { deterministicFeedback } = require('./deterministicFeedback.service');
const { scoringSchema } = require('../schemas/scoring.schema');
const { version } = require('../config/scoring.config');

function scoreAnalysis(profile, document, comparison) {
  const { sections, ...quality } = scoreResumeQuality(profile, document);
  const job = scoreJobMatch(comparison);
  const qualityCategory = key => quality.categories.find(item => item.key === key);
  const keywordRows = comparison.requirements.filter(row =>
    row.requirement.kind === 'skill' && row.status !== 'unassessable');
  const matched = keywordRows.filter(row => row.status === 'matched');
  const sectionBreakdowns = {
    skills: aggregate([qualityCategory('skillPresentation')]),
    projects: sections.projects,
    experience: sections.experience,
    education: sections.education,
    keywords: aggregate([category('keywordCoverage', 1, matched.length, keywordRows.length,
      'Distinct matched skills divided by assessed job skill requirements.',
      matched.flatMap(row => row.resumeEvidence), keywordRows.map(row => row.requirement.id))]),
    formatting: aggregate([qualityCategory('parsingCompatibility')])
  };
  return scoringSchema.parse({
    scoringVersion: version,
    resumeQualityScore: quality.score,
    jobMatchScore: job.score,
    qualityBreakdown: quality,
    jobMatchBreakdown: job,
    sectionScores: Object.fromEntries(Object.entries(sectionBreakdowns).map(([key, value]) => [key, value.score])),
    sectionBreakdowns,
    feedback: deterministicFeedback(quality, job)
  });
}

function legacyScores(scoring) {
  return { atsScore: scoring.resumeQualityScore, sectionScores: scoring.sectionScores };
}

module.exports = { scoreAnalysis, legacyScores };
