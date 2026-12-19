const { z } = require('zod');
const { evidence } = require('./jobProfile.schema');
const { version, qualityWeights, jobWeights } = require('../config/scoring.config');

const score = z.number().int().min(0).max(100).nullable();
const category = z.object({
  key: z.string().min(1), weight: z.number().positive(),
  numerator: z.number().nonnegative(), denominator: z.number().nonnegative(),
  score: z.number().min(0).max(100).nullable(),
  explanation: z.string().min(1),
  evidence: z.array(evidence).max(120000),
  requirementIds: z.array(z.string()).max(5000)
}).strict().refine(item => item.numerator <= item.denominator &&
  item.score === (item.denominator ? 100 * item.numerator / item.denominator : null));

const breakdown = z.object({
  score, applicableWeight: z.number().nonnegative(), categories: z.array(category)
}).strict();
const sectionKeys = ['skills', 'projects', 'experience', 'education', 'keywords', 'formatting'];

function reconciles(result, weights) {
  const allowed = Object.entries(weights);
  if (allowed.length !== result.categories.length) return false;
  const keys = new Set(result.categories.map(item => item.key));
  if (keys.size !== allowed.length || !allowed.every(([key, weight]) =>
    result.categories.some(item => item.key === key && item.weight === weight))) return false;
  const eligible = result.categories.filter(item => item.score !== null);
  const denominator = eligible.reduce((sum, item) => sum + item.weight, 0);
  const numerator = eligible.reduce((sum, item) => sum + item.weight * item.score, 0);
  return result.applicableWeight === denominator && result.score === (denominator ? Math.round(numerator / denominator) : null);
}

const scoringSchema = z.object({
  scoringVersion: z.literal(version),
  resumeQualityScore: score,
  jobMatchScore: score,
  qualityBreakdown: breakdown,
  jobMatchBreakdown: breakdown.extend({
    status: z.enum(['absent', 'insufficient', 'partial', 'available']),
    requirementCount: z.number().int().nonnegative(),
    assessedCount: z.number().int().nonnegative(),
    unassessedCount: z.number().int().nonnegative()
  }),
  sectionScores: z.object({ skills: score, projects: score, experience: score, education: score, keywords: score, formatting: score }).strict(),
  sectionBreakdowns: z.object(Object.fromEntries(sectionKeys.map(key => [key, breakdown]))).strict(),
  feedback: z.array(z.string())
}).strict().superRefine((value, ctx) => {
  const job = value.jobMatchBreakdown;
  if (!reconciles(value.qualityBreakdown, qualityWeights) || !reconciles(job, jobWeights) ||
      value.resumeQualityScore !== value.qualityBreakdown.score || value.jobMatchScore !== job.score ||
      job.requirementCount !== job.assessedCount + job.unassessedCount ||
      (['absent', 'insufficient'].includes(job.status) !== (job.score === null)) ||
      sectionKeys.some(key => {
        const section = value.sectionBreakdowns[key];
        return !reconciles(section, Object.fromEntries(section.categories.map(item => [item.key, item.weight]))) ||
          value.sectionScores[key] !== section.score;
      })) {
    ctx.addIssue({ code: 'custom', message: 'Inconsistent calculated score breakdown' });
  }
});

module.exports = { scoringSchema, score };
