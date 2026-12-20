const { z } = require('zod');

module.exports = z.object({
  jobDescription: z.string().trim().max(5000).default(''),
  analysisMode: z.enum(['ai_assisted', 'local']).default('ai_assisted')
}).strict();
