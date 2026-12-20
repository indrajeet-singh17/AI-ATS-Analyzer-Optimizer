const { z } = require('zod');
const { sourceId, rewriteRequestSchema } = require('./bulletRewrite.schema');

const recommendationKinds = ['clarify_scope', 'quantify_if_known', 'clarify_skill_context', 'review_wording', 'clarify_qualification'];
const aiCoachingSchema = z.object({
  roleSourceId: sourceId.nullable(),
  summarySourceIds: z.array(sourceId).max(3),
  recommendations: z.array(z.object({
    sourceId,
    category: z.enum(recommendationKinds)
  }).strict()).max(8),
  improvedBulletPoints: z.array(rewriteRequestSchema).max(6)
}).strict().refine(value => value.roleSourceId !== null || value.summarySourceIds.length ||
  value.recommendations.length || value.improvedBulletPoints.length, 'Empty coaching');

module.exports = { aiCoachingSchema, recommendationKinds };
