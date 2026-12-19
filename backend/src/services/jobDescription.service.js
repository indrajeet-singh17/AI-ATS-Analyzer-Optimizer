const { cleanExtractedText } = require('../utils/textNormalization');
const { extractRequirements } = require('./requirementExtraction.service');
const { jobProfileSchema } = require('../schemas/jobProfile.schema');

function extractJobProfile(description = '') {
  if (typeof description !== 'string' || description.length > 5000) throw new TypeError('Invalid job description');
  const sourceText = cleanExtractedText(description);
  const { requirements, unclassified } = extractRequirements(sourceText);
  return jobProfileSchema.parse({
    sourceText,
    status: !sourceText ? 'absent' : requirements.some(item => !item.ambiguous) ? 'available' : 'insufficient',
    requirements,
    unclassified
  });
}

module.exports = { extractJobProfile };
