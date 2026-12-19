function category(key, weight, numerator, denominator, explanation, evidence = [], requirementIds = []) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) ||
      denominator < 0 || numerator < 0 || numerator > denominator) {
    throw new RangeError('Invalid scoring contribution');
  }
  return {
    key, weight, numerator, denominator,
    score: denominator ? 100 * numerator / denominator : null,
    explanation, evidence, requirementIds
  };
}

function aggregate(categories) {
  const eligible = categories.filter(item => item.score !== null);
  const applicableWeight = eligible.reduce((sum, item) => sum + item.weight, 0);
  const total = eligible.reduce((sum, item) => sum + item.weight * item.score, 0);
  return {
    score: applicableWeight ? Math.round(total / applicableWeight) : null,
    applicableWeight,
    categories
  };
}

module.exports = { category, aggregate };
