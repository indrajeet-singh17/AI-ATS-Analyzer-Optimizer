const { aggregate, category } = require('./scoreAggregator');
const { actionEvidence, uniqueRefs } = require('./evidence.scorer');

function check(key, refs) {
  return category(key, 1, refs.length ? 1 : 0, 1, refs.length ? 'Documented evidence found.' : 'Evidence was not identified.', refs);
}

function recordSection(records, kind) {
  if (!records.length) return aggregate([]);
  const evidence = records.flatMap(record => record.evidence);
  const fields = name => records.flatMap(record => record.fields[name] ? [record.fields[name].evidence] : []);
  const checks = kind === 'experience' ? [
    check('role', fields('title')),
    check('employer', fields('employer')),
    check('dates', records.flatMap(record => record.fields.dates ? [record.fields.dates.start.evidence, record.fields.dates.end.evidence] : [])),
    check('responsibilities', actionEvidence(evidence))
  ] : kind === 'projects' ? [
    check('projectTitle', fields('title')),
    check('projectContribution', actionEvidence(evidence))
  ] : [
    check('qualification', fields('degree')),
    check('institution', fields('institution'))
    // Dates and grades are optional. Do not penalize their omission.
  ];
  return aggregate(checks);
}

function evaluateSections(profile) {
  return {
    experience: recordSection(profile.experience, 'experience'),
    projects: recordSection(profile.projects, 'projects'),
    education: recordSection(profile.education, 'education')
  };
}

function sectionEvidence(sections) {
  return uniqueRefs(sections.flatMap(section => section.categories.flatMap(item => item.evidence)));
}

module.exports = { evaluateSections, sectionEvidence };
