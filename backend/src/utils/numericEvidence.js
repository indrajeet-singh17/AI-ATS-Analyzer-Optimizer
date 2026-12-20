function numericClaims(text) {
  // Preserve characters and order for dates, versions, percentages, currency,
  // counts and spelled-out common numbers. Exact remainder comparison is stricter.
  return text.match(/(?:[₹€£$]\s*)?\p{N}+(?:[,.:/–—-]\p{N}+)*(?:\+|%|‰)?|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|hundred|thousand|million|billion|trillion|half|double|triple|dozen)\b/giu) || [];
}

module.exports = { numericClaims };
