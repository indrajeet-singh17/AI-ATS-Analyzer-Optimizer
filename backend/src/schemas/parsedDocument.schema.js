const { z } = require('zod');
const { extraction } = require('../config/document.config');

module.exports = z.object({
  format: z.enum(['pdf', 'docx']),
  text: z.string().min(extraction.minChars).max(extraction.maxChars),
  paragraphs: z.array(z.string().min(1)).min(1).max(extraction.maxParagraphs),
  warnings: z.array(z.enum(['PAGES_WITHOUT_TEXT', 'DOCX_EXTRACTION_WARNING', 'REPLACEMENT_CHARACTERS'])).max(3),
  metadata: z.object({
    characterCount: z.number().int(),
    pageCount: z.number().int().positive().max(extraction.maxPages).nullable()
  })
}).refine(doc => doc.metadata.characterCount === doc.text.length &&
  (doc.format === 'pdf') === (doc.metadata.pageCount !== null));
