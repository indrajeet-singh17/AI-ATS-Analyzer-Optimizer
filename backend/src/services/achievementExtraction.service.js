const { evidence, fact } = require('../utils/evidence');

const accomplishment = /^(?:[•●▪*-]\s*)?(?:reduced|increased|improved|saved|delivered|achieved|launched|completed|supported|managed|led|won|earned|resolved|optimized|built|developed|created|implemented|trained|generated|grew|cut|accelerated)\b/i;
const scope = new Set(['experience', 'projects', 'achievements', 'volunteer', 'unclassified', 'summary']);
const metricPattern = /(?:[₹€£$]\s*\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s*%|\b\d[\d,]*(?:\.\d+)?\+?\s*(?:milliseconds|seconds|minutes|hours|ms|users|customers|clients|engineers|employees|people|projects|customer projects|reports|tickets|patients|students|units|orders)\b)/giu;

function extractAchievements(lines) {
  const achievements = [];
  for (const line of lines) {
    if (!scope.has(line.section) || !accomplishment.test(line.value)) continue;
    const metrics = [...line.value.matchAll(metricPattern)].map(match => {
      const unit = /^[₹€£$]/.test(match[0]) ? 'currency' : /%$/.test(match[0]) ? 'percentage' : 'quantity';
      return { ...fact(line, match.index, match.index + match[0].length), kind: unit };
    });
    achievements.push({ statement: evidence(line), metrics });
  }
  return { achievements, metrics: achievements.flatMap(item => item.metrics) };
}

module.exports = { extractAchievements };
