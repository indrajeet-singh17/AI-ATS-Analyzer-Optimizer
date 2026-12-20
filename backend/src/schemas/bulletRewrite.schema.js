const { z } = require('zod');

const sourceId = z.string().regex(/^line-\d{1,4}$/);
const metricKinds = ['time', 'volume', 'cost', 'quality', 'impact'];
const rewriteRequestSchema = z.object({
  sourceId,
  original: z.string().min(1).max(1000),
  improved: z.string().min(1).max(1000),
  metricSuggestions: z.array(z.enum(metricKinds)).max(3)
}).strict();

const verifiedRewriteSchema = z.object({
  sourceId,
  original: z.string().min(1).max(1000),
  improved: z.string().min(1).max(1000),
  verificationStatus: z.literal('verified'),
  metricSuggestions: z.array(z.string().min(1).max(200)).max(3)
}).strict();

module.exports = { sourceId, metricKinds, rewriteRequestSchema, verifiedRewriteSchema };
