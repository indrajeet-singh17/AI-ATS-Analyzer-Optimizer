const aliases = require('../config/sectionAliases.config');
const { sourceLines, evidence } = require('../utils/evidence');
const { extractSkills } = require('./skillExtraction.service');

const programmingLanguages = new Set(['JavaScript', 'TypeScript', 'Java', 'Python', 'C++', 'C#', 'C',
  'R', 'Rust', 'Kotlin', 'Swift', 'HTML', 'CSS', 'SQL']);

const headings = new Map(Object.entries(aliases).flatMap(([section, names]) =>
  names.map(name => [name, section])));

function detectSections(text) {
  const sections = [];
  const content = [];
  let section = null;
  for (const line of sourceLines(text)) {
    const colon = line.value.indexOf(':');
    const heading = (colon < 0 ? line.value : line.value.slice(0, colon)).trim();
    let kind = headings.get(heading.toLowerCase());
    // A programming-language list within Technical Skills is a subsection,
    // whereas a standalone spoken-language heading still starts a new section.
    if (kind === 'languages' && section?.kind === 'skills' && colon >= 0 &&
        extractSkills([{ ...line, section: 'skills' }]).some(skill => programmingLanguages.has(skill.canonicalName))) {
      kind = undefined;
    }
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
