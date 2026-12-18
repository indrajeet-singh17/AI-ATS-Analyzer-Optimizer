const { z } = require('zod');

module.exports = z.object({
  jobDescription: z.string().trim().max(5000).default('')
}).strict();
