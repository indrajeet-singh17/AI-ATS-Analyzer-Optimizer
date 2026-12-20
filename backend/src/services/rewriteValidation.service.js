const { sameFacts } = require('./factValidation.service');
const { numericClaims } = require('../utils/numericEvidence');
const { verifiedRewriteSchema } = require('../schemas/bulletRewrite.schema');

const questions = {
  time: 'Can you verify the time saved or the duration of this work?',
  volume: 'Can you verify the number of items, people or tasks involved?',
  cost: 'Can you verify any cost or budget associated with this work?',
  quality: 'Can you verify a quality or reliability measurement?',
  impact: 'Can you describe a measurable outcome you can substantiate?'
};

function validateRewrites(proposals, sources) {
  const accepted = [];
  let rejected = 0;
  const seen = new Set();
  for (const proposal of proposals) {
    const source = sources.get(proposal.sourceId);
    if (!source?.rewriteEligible || seen.has(proposal.sourceId) || proposal.original !== source.original ||
        !sameFacts(source.original, proposal.improved)) {
      rejected++;
      continue;
    }
    seen.add(proposal.sourceId);
    const metricSuggestions = numericClaims(source.original).length ? [] :
      [...new Set(proposal.metricSuggestions)].map(kind => questions[kind]);
    accepted.push(verifiedRewriteSchema.parse({
      sourceId: source.sourceId, original: source.original, improved: proposal.improved.trim(),
      verificationStatus: 'verified', metricSuggestions
    }));
  }
  return { accepted, rejected };
}

module.exports = { validateRewrites };
