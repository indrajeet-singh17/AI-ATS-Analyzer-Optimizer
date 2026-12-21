const { qualityWeights: weights } = require('../config/scoring.config');
const { category, aggregate } = require('./scoreAggregator');
const { evaluateSections, sectionEvidence } = require('./section.scorer');
const { uniqueRefs, uniqueStatements, resumeSkillEvidence } = require('./evidence.scorer');

function scoreResumeQuality(profile, document) {
  const sections = evaluateSections(profile);
  const populated = profile.sections.filter(section => section.evidence.length);
  const content = kind => populated.filter(section => kind.includes(section.kind)).flatMap(section => section.evidence);
  const background = content(['experience', 'projects', 'education', 'training', 'volunteer', 'certifications', 'achievements']);
  const skills = resumeSkillEvidence(profile);
  const skillList = content(['skills']);
  const orientation = [...profile.summary.map(item => item.evidence), ...content(['objective']),
    ...profile.experience.flatMap(record => record.fields.title ? [record.fields.title.evidence] : []),
    ...profile.education.flatMap(record => record.fields.degree ? [record.fields.degree.evidence] : []),
    ...profile.projects.flatMap(record => record.fields.title ? [record.fields.title.evidence] : [])];
  const contact = [profile.contact.email, profile.contact.phone].filter(Boolean).map(item => item.evidence);

  const make = (key, numerator, denominator, explanation, evidence = []) =>
    category(key, weights[key], numerator, denominator, explanation, uniqueRefs(evidence));
  const categories = [];
  const substantive = background.length || skills.length || skillList.length ||
    profile.achievements.length || orientation.length;

  // A readable but unclassifiable document should not get a quality score from extraction alone.
  if (!substantive) {
    return { ...aggregate(Object.keys(weights).map(key => make(key, 0, 0, 'Insufficient recognizable resume evidence.'))), sections };
  }

  categories.push(make('completeness',
    Number(contact.length > 0) + Number(background.length > 0) + Number(orientation.length > 0),
    3, 'One contact method, documented background, and a summary, objective or identifiable role/qualification.',
    [...contact, ...background, ...orientation]));

  const work = [sections.experience, sections.projects].filter(section => section.score !== null);
  if (!work.length && sections.education.score !== null) work.push(sections.education);
  if (work.length) {
    // Combine exact check counts; the final weighted score is rounded only once.
    const checks = work.flatMap(section => section.categories);
    categories.push(make('backgroundEvidence', checks.reduce((sum, item) => sum + item.numerator, 0),
      checks.reduce((sum, item) => sum + item.denominator, 0),
      'Documented role, organization, dates, contribution or qualification fields. Education substitutes for absent work and projects.', sectionEvidence(work)));
  } else {
    categories.push(make('backgroundEvidence', 0, 1, 'No documented experience, project or education record was identified.'));
  }

  const distinct = uniqueStatements(profile.achievements.map(item => item.statement));
  const quantified = new Set(profile.achievements.filter(item => item.metrics.length)
    .map(item => item.statement.matchedText.trim().replace(/^[•●▪*-]\s*/, '').toLowerCase()));
  const quantifiedCount = distinct.filter(ref => quantified.has(ref.matchedText.trim().replace(/^[•●▪*-]\s*/, '').toLowerCase())).length;
  // For a recognizable resume, missing documented evidence is an observed gap.
  // Keep the quality weights applicable even when a category has no evidence.
  categories.push(make('achievementSpecificity', distinct.length + quantifiedCount, Math.max(2, distinct.length * 2),
    distinct.length ? 'Each distinct extracted action earns one point and an explicitly stated metric earns one additional point.' :
      'No supported action statements identified; no documented achievement specificity credit.', [...distinct, ...profile.metrics.map(metric => metric.evidence)]));

  const presentation = skillList.length > 0;
  const supported = skills.filter(skill => skill.supported.length);
  // Quality measures whether skills are presented and whether their practical
  // use is documented. Job matching separately measures distinct skill breadth.
  // A fixed pair of checks avoids rewarding the removal of listed skills.
  categories.push(make('skillPresentation', Number(presentation) + Number(supported.length > 0),
    2,
    'One point for an explicit skill section and one for documented practical skill evidence in work or projects.',
    [...skillList, ...supported.flatMap(skill => skill.supported)]));

  categories.push(make('structuralReadability', populated.length, Math.max(1, profile.sections.length),
    profile.sections.length ? 'Ratio of recognized headings that have content; visual formatting cannot be determined from extracted text.' :
      'No recognized section headings were identified; visual formatting cannot be determined from extracted text.',
    populated.map(section => section.heading)));

  const warnings = new Set(document.warnings);
  const applicableWarning = document.format === 'pdf' ? 'PAGES_WITHOUT_TEXT' : 'DOCX_EXTRACTION_WARNING';
  categories.push(make('parsingCompatibility',
    Number(!warnings.has(applicableWarning)) + Number(!warnings.has('REPLACEMENT_CHARACTERS')), 2,
    'Observed extraction warning ' + applicableWarning + ': ' + (warnings.has(applicableWarning) ? 'present' : 'absent') +
      '; REPLACEMENT_CHARACTERS: ' + (warnings.has('REPLACEMENT_CHARACTERS') ? 'present' : 'absent') + '.'));

  return { ...aggregate(categories), sections };
}

module.exports = { scoreResumeQuality };
