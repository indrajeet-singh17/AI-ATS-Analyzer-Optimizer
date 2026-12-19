function detectRepetition(skills) {
  const warnings = [];
  for (const skill of skills) {
    const unique = [...new Map(skill.evidence.map(ref => [ref.startOffset + ':' + ref.endOffset, ref])).values()];
    const perLine = new Map();
    for (const ref of unique) perLine.set(ref.paragraphIndex, (perLine.get(ref.paragraphIndex) || 0) + 1);
    const repeatedBlock = [...perLine.values()].some(count => count >= 3);
    const contextual = unique.some(ref => ['experience', 'projects', 'volunteer'].includes(ref.section));
    // A warning, not a score or a determination of intent.
    if (unique.length >= 5 && (repeatedBlock || !contextual)) {
      warnings.push({ term: skill.canonicalName, occurrences: unique.length, evidence: unique });
    }
  }
  return warnings;
}

module.exports = { detectRepetition };
