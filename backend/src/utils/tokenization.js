function escapeRegex(value) {
  return value.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
}

// Dots and language suffixes are significant (Node.js, C++, C#).
function termPattern(term) {
  return new RegExp('(?<![\\p{L}\\p{N}\\p{M}_+#.])' + escapeRegex(term) +
    '(?![\\p{L}\\p{N}\\p{M}_+#]|\\.[\\p{L}\\p{N}])', 'giu');
}

function matchesTerm(text, term) {
  return [...text.matchAll(termPattern(term))];
}

module.exports = { matchesTerm };
