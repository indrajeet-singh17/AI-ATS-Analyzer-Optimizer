const { containsContact } = require('../utils/redactSensitiveData');
const { sourceLines } = require('../utils/evidence');
const { detectSections } = require('./sectionDetection.service');
const { sourceReferences } = require('../utils/sourceReferences');

function prepareProviderContent(profile, jobDescription) {
  const { contact } = profile;
  const known = [contact.name, contact.email, contact.phone, contact.location]
    .filter(Boolean).map(fact => fact.value.trim()).filter(value => value.length >= 3);
  const { sections, content } = detectSections(profile.sourceText);
  const omitted = new Set(content.filter(line => line.section === 'contact').map(line => line.paragraphIndex));
  for (const section of sections) {
    if (section.kind === 'contact') omitted.add(section.heading.paragraphIndex);
  }
  const lines = sourceLines(profile.sourceText);
  for (const line of lines) {
    if (containsContact(line.value, known)) omitted.add(line.paragraphIndex);
  }
  // Common unlabeled name immediately above a contact line.
  const first = lines[0];
  const location = lines[1];
  const locationHeader = location && /^[\p{L}\p{M}.'’ -]{2,60},\s*[\p{L}\p{M}.'’ -]{2,60}$/u.test(location.value) &&
    omitted.has(lines[2]?.paragraphIndex);
  if (first && (omitted.has(location?.paragraphIndex) || locationHeader) &&
      /^[\p{L}\p{M}.'’-]+(?:\s+[\p{L}\p{M}.'’-]+){1,3}$/u.test(first.value)) {
    known.push(first.value);
    if (locationHeader) known.push(location.value);
    for (const line of lines) {
      if (containsContact(line.value, known)) omitted.add(line.paragraphIndex);
    }
  }
  const sources = sourceReferences(profile);
  for (const [id, source] of sources) {
    if (omitted.has(Number(id.slice('line-'.length))) || containsContact(source.original, known) ||
        (source.role && containsContact(source.role, known))) sources.delete(id);
  }
  return {
    resumeText: lines.filter(line => !omitted.has(line.paragraphIndex)).map(line => line.value).join('\n'),
    jobDescription: jobDescription.split('\n').filter(line => !containsContact(line, known)).join('\n'),
    sources
  };
}

module.exports = { prepareProviderContent };
