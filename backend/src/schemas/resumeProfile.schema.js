const { z } = require('zod');
const aliases = require('../config/sectionAliases.config');
const skillAliases = require('../config/skillAliases.config');
const { extraction } = require('../config/document.config');
const { detectSections } = require('../services/sectionDetection.service');
const { isExplicitLlmIntegration } = require('../services/skillExtraction.service');

const kind = z.enum(['unclassified', ...Object.keys(aliases)]);
const list = schema => z.array(schema).max(extraction.maxChars);
const evidence = z.object({
  section: kind,
  paragraphIndex: z.number().int().nonnegative().max(extraction.maxParagraphs - 1),
  startOffset: z.number().int().nonnegative(),
  endOffset: z.number().int().positive(),
  matchedText: z.string().min(1).max(extraction.maxChars)
}).strict();
const fact = z.object({ value: z.string().min(1), evidence }).strict()
  .refine(item => item.value === item.evidence.matchedText);
const metric = z.object({
  value: z.string().min(1), evidence, kind: z.enum(['currency', 'percentage', 'quantity'])
}).strict().refine(item => item.value === item.evidence.matchedText);
const dateRange = z.object({ start: fact, end: fact }).strict();
const record = fields => z.object({
  fields: z.object(fields).strict(),
  evidence: list(evidence).min(1),
  responsibilities: list(evidence)
}).strict();
const optionalFact = fact.nullable();
const link = z.object({ value: z.string().min(1), evidence, kind: z.enum(['linkedin', 'github', 'website']) })
  .refine(item => item.value === item.evidence.matchedText);

const schema = z.object({
  sourceText: z.string().min(1).max(extraction.maxChars),
  contact: z.object({
    name: optionalFact, location: optionalFact, email: optionalFact, phone: optionalFact, links: list(link)
  }).strict(),
  summary: list(fact),
  sections: list(z.object({ kind, heading: evidence, evidence: list(evidence) }).strict()),
  skills: list(z.object({ canonicalName: z.string().min(1), matchedTerms: list(z.string()).min(1), evidence: list(evidence).min(1) })),
  experience: list(record({ title: optionalFact, employer: optionalFact, dates: dateRange.nullable() })),
  experienceDuration: z.object({
    months: z.number().int().nonnegative(), referenceDate: z.string().nullable(), evidence: list(evidence).min(2)
  }).nullable(),
  education: list(record({
    degree: optionalFact, field: optionalFact, institution: optionalFact,
    dates: dateRange.nullable(), year: optionalFact, grade: optionalFact
  })),
  projects: list(record({ title: optionalFact }).extend({
    skills: list(z.object({ canonicalName: z.string().min(1), evidence: list(evidence).min(1) })),
    achievements: list(z.object({ statement: evidence, metrics: list(metric) })),
    links: list(evidence)
  })),
  certifications: list(z.object({ statement: fact, year: optionalFact, issuer: optionalFact })),
  languages: list(z.object({ statement: fact, language: optionalFact, proficiency: optionalFact })),
  achievements: list(z.object({ statement: evidence, metrics: list(metric) })),
  metrics: list(metric),
  unclassifiedContent: list(evidence),
  warnings: list(z.string())
}).strict().superRefine((profile, ctx) => {
  const { sections, content } = detectSections(profile.sourceText);
  const spans = new Map(content.map(line => [line.paragraphIndex, line]));
  const headings = new Map(sections.map(section => [section.heading.paragraphIndex, section.heading]));
  const invalid = () => ctx.addIssue({ code: 'custom', message: 'Invalid resume source evidence' });
  function inspect(item) {
    if (!item || typeof item !== 'object') return;
    if ('startOffset' in item && 'matchedText' in item) {
      const line = spans.get(item.paragraphIndex);
      const heading = headings.get(item.paragraphIndex);
      const validLine = line && line.section === item.section && item.startOffset >= line.startOffset &&
        item.endOffset <= line.startOffset + line.value.length;
      const validHeading = heading && heading.section === item.section &&
        item.startOffset === heading.startOffset && item.endOffset === heading.endOffset;
      if ((!validLine && !validHeading) || item.endOffset <= item.startOffset ||
          profile.sourceText.slice(item.startOffset, item.endOffset) !== item.matchedText) invalid();
      return;
    }
    if (Array.isArray(item)) item.forEach(inspect);
    else Object.values(item).forEach(inspect);
  }
  inspect(profile);
  const names = new Set();
  for (const skill of profile.skills) {
    const terms = new Set(skill.evidence.map(ref => ref.matchedText));
    const allowed = Object.hasOwn(skillAliases, skill.canonicalName)
      ? new Set(skillAliases[skill.canonicalName].map(term => term.toLowerCase())) : new Set();
    if (names.has(skill.canonicalName) || skill.matchedTerms.some(term => !terms.has(term)) ||
        skill.evidence.some(ref => !allowed.has(ref.matchedText.toLowerCase()) &&
          !(skill.canonicalName === 'LLM integration' && ['projects', 'experience'].includes(ref.section) &&
            isExplicitLlmIntegration(ref.matchedText)))) invalid();
    names.add(skill.canonicalName);
  }
});

function validateProfile(profile) {
  return schema.parse(profile);
}

module.exports = { schema, validateProfile };
