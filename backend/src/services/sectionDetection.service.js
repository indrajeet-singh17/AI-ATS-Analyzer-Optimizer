const aliases = require('../config/sectionAliases.config');
const { sourceLines, evidence } = require('../utils/evidence');

const headings = new Map(Object.entries(aliases).flatMap(([section, names]) =>
  names.map(name => [name, section])));

function detectSections(text) {
  const sections = [];
  const content = [];
  let section = null;
  for (const line of sourceLines(text)) {
    const colon = line.value.indexOf(':');
    const heading = (colon < 0 ? line.value : line.value.slice(0, colon)).trim();
    const kind = headings.get(heading.toLowerCase());
    if (kind) {
      section = { kind, heading: evidence({ ...line, section: kind }, 0, heading.length), lines: [] };
      sections.push(section);
      const remainder = colon < 0 ? '' : line.value.slice(colon + 1).trimStart();
      if (!remainder) continue;
      const start = line.value.length - remainder.length;
      line.value = remainder;
      line.startOffset += start;
    }
    line.section = section?.kind || 'unclassified';
    content.push(line);
    if (section) section.lines.push(line);
  }
  return { sections, content };
}

module.exports = { detectSections };
