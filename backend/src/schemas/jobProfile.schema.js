const { z } = require('zod');

const evidence = z.object({
  section: z.string(), paragraphIndex: z.number().int().nonnegative(),
  startOffset: z.number().int().nonnegative(), endOffset: z.number().int().positive(),
  matchedText: z.string().min(1)
}).strict();

const requirement = z.object({
  id: z.string().min(1),
  kind: z.enum(['skill', 'responsibility', 'experience', 'education', 'certification', 'qualification', 'domain']),
  term: z.string().min(1).max(5000),
  priority: z.enum(['required', 'preferred', 'unspecified']),
  ambiguous: z.boolean(),
  alternatives: z.array(z.string().min(1)).min(2).max(20).optional(),
  minimumMonths: z.number().int().positive().nullable(),
  evidence: z.array(evidence).min(1).max(5000)
}).strict();

const jobProfileSchema = z.object({
  sourceText: z.string().max(5000),
  status: z.enum(['absent', 'insufficient', 'available']),
  requirements: z.array(requirement).max(5000),
  unclassified: z.array(evidence).max(5000)
}).strict().superRefine((profile, ctx) => {
  const ids = new Set();
  for (const item of profile.requirements) {
    if (ids.has(item.id)) ctx.addIssue({ code: 'custom', message: 'Duplicate job requirement' });
    ids.add(item.id);
  }
  for (const ref of [...profile.requirements.flatMap(item => item.evidence), ...profile.unclassified]) {
    if (ref.endOffset <= ref.startOffset || profile.sourceText.slice(ref.startOffset, ref.endOffset) !== ref.matchedText) {
      ctx.addIssue({ code: 'custom', message: 'Invalid job requirement evidence' });
    }
  }
});

module.exports = { jobProfileSchema, evidence, requirement };
