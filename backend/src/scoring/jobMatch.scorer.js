const { jobWeights: weights } = require('../config/scoring.config');
const { category, aggregate } = require('./scoreAggregator');
const { uniqueRefs } = require('./evidence.scorer');

function scoreJobMatch(comparison) {
  const rows = comparison.requirements;
  const groups = {
    requiredSkills: rows.filter(row => row.requirement.kind === 'skill' && row.requirement.priority === 'required'),
    experienceRelevance: rows.filter(row => ['experience', 'responsibility'].includes(row.requirement.kind)),
    preferredSkills: rows.filter(row => row.requirement.kind === 'skill' && row.requirement.priority === 'preferred'),
    qualifications: rows.filter(row => ['education', 'certification', 'qualification'].includes(row.requirement.kind)),
    domainTerminology: rows.filter(row => row.requirement.kind === 'domain' ||
      row.requirement.kind === 'skill' && row.requirement.priority === 'unspecified')
  };

  const categories = Object.entries(groups).map(([key, group]) => {
    const assessed = group.filter(row => row.status !== 'unassessable');
    const matched = assessed.filter(row => row.status === 'matched');
    const explanation = group.length
      ? 'Matched ' + matched.length + ' of ' + assessed.length + ' assessable requirements; ' + (group.length - assessed.length) + ' unassessed.'
      : 'No requirement in this category was identified.';
    return category(key, weights[key], matched.length, assessed.length, explanation,
      uniqueRefs(matched.flatMap(row => row.resumeEvidence)), group.map(row => row.requirement.id));
  });

  const matchedSkills = rows.filter(row => row.requirement.kind === 'skill' && row.status === 'matched');
  const supported = matchedSkills.filter(row => row.evidenceStrength === 'contextual');
  categories.push(category('contextualEvidence', weights.contextualEvidence, supported.length, matchedSkills.length,
    'Distinct matched skills supported by action context. Repeated mentions do not increase coverage.',
    uniqueRefs(supported.flatMap(row => row.resumeEvidence)), matchedSkills.map(row => row.requirement.id)));

  const assessed = rows.filter(row => row.status !== 'unassessable').length;
  const eligible = comparison.status === 'available' && assessed > 0;
  return {
    ...aggregate(eligible ? categories : categories.map(item => ({ ...item, numerator: 0, denominator: 0, score: null }))),
    status: comparison.status === 'absent' ? 'absent' : !eligible ? 'insufficient' : assessed < rows.length ? 'partial' : 'available',
    requirementCount: rows.length,
    assessedCount: assessed,
    unassessedCount: rows.length - assessed
  };
}

module.exports = { scoreJobMatch };
