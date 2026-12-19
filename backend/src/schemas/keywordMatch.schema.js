const { z } = require('zod');
const { requirement, evidence } = require('./jobProfile.schema');

const matchSchema = z.object({
  status: z.enum(['absent', 'insufficient', 'available']),
  requirements: z.array(z.object({
    requirement,
    status: z.enum(['matched', 'missing', 'unassessable']),
    evidenceStrength: z.enum(['none', 'mention', 'contextual', 'documented-duration']),
    resumeEvidence: z.array(evidence).max(60000)
  }).strict()).max(5000),
  repetitionWarnings: z.array(z.object({
    term: z.string(), occurrences: z.number().int().min(5),
    evidence: z.array(evidence).min(5).max(60000)
  }).strict()).max(5000)
}).strict();

module.exports = { matchSchema };
