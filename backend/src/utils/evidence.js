// Offsets are UTF-16 indices into the normalized Phase 5 document.
function sourceLines(text) {
  let offset = 0;
  let paragraphIndex = 0;
  return text.split('\n').flatMap(value => {
    const startOffset = offset;
    offset += value.length + 1;
    return value ? [{ value, startOffset, paragraphIndex: paragraphIndex++, section: 'unclassified' }] : [];
  });
}

function evidence(line, start = 0, end = line.value.length) {
  if (start < 0 || end <= start || end > line.value.length) throw new RangeError('Invalid source span');
  return {
    section: line.section,
    paragraphIndex: line.paragraphIndex,
    startOffset: line.startOffset + start,
    endOffset: line.startOffset + end,
    matchedText: line.value.slice(start, end)
  };
}

function fact(line, start = 0, end = line.value.length) {
  const source = evidence(line, start, end);
  return { value: source.matchedText, evidence: source };
}

module.exports = { sourceLines, evidence, fact };
