const { detectSections } = require('./sectionDetection.service');
const { extractSkills } = require('./skillExtraction.service');
const { extractAchievements } = require('./achievementExtraction.service');
const { fact, evidence } = require('../utils/evidence');
const { validateProfile } = require('../schemas/resumeProfile.schema');

const months = 'January February March April May June July August September October November December'.split(' ');
const datePart = '(?:(?:' + months.map(m => m.slice(0, 3) + '(?:' + m.slice(3) + ')?').join('|') +
  ')\\s+\\d{4}|(?:0?[1-9]|1[0-2])/\\d{4}|\\d{4})';
const range = new RegExp('(?<!\\d)(' + datePart + ')\\s*[-–—]\\s*(' + datePart + '|Present|Current)(?!\\d)', 'i');
const role = /^(?:[\p{L}\w &/-]+\s)?(?:engineer|developer|analyst|accountant|nurse|teacher|manager|intern|specialist|consultant|designer|assistant|officer|coordinator|director|representative|technician)$/iu;
const organization = /\b(?:Inc\.?|Ltd\.?|LLC|Corporation|Technologies|University|College|Institute|Hospital|School|Company)$/i;
const bullet = /^[•●▪*-]\s*/u;

function matchFact(line, pattern) {
  const match = line.value.match(pattern);
  return match ? fact(line, match.index, match.index + match[0].length) : null;
}

function labeled(line, label) {
  const match = new RegExp('^(?:' + label + ')\\s*:\\s*(.+)$', 'i').exec(line.value);
  return match ? fact(line, line.value.length - match[1].length) : null;
}

function contactInfo(lines) {
  const contact = { name: null, location: null, email: null, phone: null, links: [] };
  for (const line of lines) {
    if (!['contact', 'unclassified'].includes(line.section)) continue;
    contact.name ||= labeled(line, 'name|candidate name');
    contact.location ||= labeled(line, 'location|address');
    contact.email ||= matchFact(line, /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/u);
    const phone = labeled(line, 'phone|mobile|telephone|tel') ||
      matchFact(line, /(?<![\d\w])\+\d{1,3}(?:[ -]?\(?\d{2,5}\)?){2,4}(?!\d)/) ||
      matchFact(line, /(?<![\d\w])(?:\(\d{2,4}\)[\s-]?|\d{3}[\s-])\d{3}[\s-]\d{4}(?!\d)/);
    if (phone && /^\+?[\d ().-]+$/.test(phone.value) && phone.value.replace(/\D/g, '').length >= 7
        && phone.value.replace(/\D/g, '').length <= 15 && !range.test(phone.value)) contact.phone ||= phone;
    for (const match of line.value.matchAll(/(?:https?:\/\/|www\.|(?:linkedin|github)\.com\/)[^\s<>,;]+/gi)) {
      const value = match[0].replace(/[.)]+$/, '');
      const link = fact(line, match.index, match.index + value.length);
      const kind = /^(?:https?:\/\/)?(?:www\.)?linkedin\.com\//i.test(value) ? 'linkedin' :
        /^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(value) ? 'github' : 'website';
      contact.links.push({ ...link, kind });
    }
  }
  return contact;
}

function dates(line) {
  const match = range.exec(line.value);
  if (!match) return null;
  const end = match.index + match[0].length;
  return {
    start: fact(line, match.index, match.index + match[1].length),
    end: fact(line, end - match[2].length, end)
  };
}

function monthIndex(value, referenceMonth) {
  if (/^(Present|Current)$/i.test(value)) return referenceMonth;
  const numeric = /^(\d{1,2})\/(\d{4})$/.exec(value);
  if (numeric) return Number(numeric[2]) * 12 + Number(numeric[1]) - 1;
  const named = /^([a-z]+)\s+(\d{4})$/i.exec(value);
  if (!named) return null;
  const month = months.findIndex(name => name.toLowerCase().startsWith(named[1].toLowerCase()));
  return month < 0 ? null : Number(named[2]) * 12 + month;
}

// Count distinct stated calendar months only when all records have month-level dates.
function experienceDuration(experience, referenceDate) {
  const referenceMonth = referenceDate && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(referenceDate)
    ? Number(referenceDate.slice(0, 4)) * 12 + Number(referenceDate.slice(5)) - 1 : null;
  const intervals = [];
  for (const record of experience) {
    const range = record.fields.dates;
    if (!range) return null;
    const start = monthIndex(range.start.value, referenceMonth);
    const end = monthIndex(range.end.value, referenceMonth);
    if (start == null || end == null || end < start) return null;
    intervals.push([start, end + 1]);
  }
  if (!intervals.length) return null;
  intervals.sort((a, b) => a[0] - b[0]);
  let total = 0;
  let previousEnd = -Infinity;
  for (const [start, end] of intervals) {
    total += Math.max(0, end - Math.max(start, previousEnd));
    previousEnd = Math.max(previousEnd, end);
  }
  return { months: total, referenceDate: referenceDate || null, evidence: experience.flatMap(record =>
    [record.fields.dates.start.evidence, record.fields.dates.end.evidence]) };
}

function records(sections, kind, classify, startsRecord) {
  const result = [];
  for (const section of sections.filter(item => item.kind === kind)) {
    let record;
    for (const line of section.lines) {
      const fields = classify(line);
      if (!record || startsRecord(record, fields)) {
        record = { fields: {}, evidence: [], responsibilities: [] };
        result.push(record);
      }
      for (const [key, value] of Object.entries(fields)) {
        if (value && !record.fields[key]) record.fields[key] = value;
      }
      record.evidence.push(evidence(line));
      if (bullet.test(line.value)) record.responsibilities.push(evidence(line));
    }
  }
  return result;
}

function experienceFields(line) {
  if (bullet.test(line.value)) return {};
  const program = /^(.*?\b(?:virtual experience|job simulation|internship program))(?=\s*[-–—|]|$)/i.exec(line.value);
  return {
    title: labeled(line, 'job title|title|role|position') || (role.test(line.value) ? fact(line) :
      program ? fact(line, 0, program[1].length) : null),
    employer: labeled(line, 'employer|company|organization') || (organization.test(line.value) && !role.test(line.value) ? fact(line) : null),
    dates: dates(line)
  };
}

function educationFields(line) {
  if (bullet.test(line.value)) return {};
  const degree = matchFact(line, /^(?:Bachelor|Master|Doctor)(?:'s)?(?: of [\p{L} ]+?(?= in |$))?|^(?:Ph\.?D\.?|MBA|B\.?Tech|M\.?Tech|B\.?Sc\.?|M\.?Sc\.?|Diploma)(?!\w)/iu);
  const field = matchFact(line, /(?<= in )[\p{L}][\p{L} &/-]+$/u);
  const period = dates(line);
  const beforeDates = period ? line.value.slice(0, period.start.evidence.startOffset - line.startOffset).trimEnd() : line.value;
  const institutionWithLocation = /\b(?:university|college|institute|school)\s*,\s*[\p{L} .-]+$/iu.test(beforeDates);
  return {
    degree: labeled(line, 'degree|qualification') || degree,
    field: labeled(line, 'field|major') || (degree ? field : null),
    institution: labeled(line, 'institution|university|college') ||
      (organization.test(beforeDates) || institutionWithLocation ? fact(line, 0, beforeDates.length) : null),
    dates: period,
    year: !period ? matchFact(line, /^(?:Graduation(?: year)?\s*:\s*)?(?:19|20)\d{2}$/i) : null,
    grade: labeled(line, 'CGPA|GPA|grade|academic result')
  };
}

function projectFields(line) {
  if (bullet.test(line.value)) return {};
  // A compact project heading commonly has a title followed by a pipe and
  // technology stack. Preserve the original title span and record boundaries.
  const separator = line.value.indexOf('|');
  const heading = separator > 0 ? line.value.slice(0, separator).trimEnd() : '';
  const stack = separator > 0 ? line.value.slice(separator + 1).trim() : '';
  const stackHeading = /^[\p{L}\d][^:|]{1,100}$/u.test(heading) &&
    extractSkills([{ ...line, value: stack, startOffset: 0, section: 'skills' }]).length > 0;
  return {
    title: labeled(line, 'project|project title|title') ||
      (stackHeading ? fact(line, 0, heading.length) : null) ||
      (/^[\p{Lu}][\p{L}\d &/-]{2,79}$/u.test(line.value) && /(?:system|dashboard|application|platform|portal|website|project)$/i.test(line.value) ? fact(line) : null)
  };
}

function withUnknowns(records, keys) {
  return records.map(record => ({
    ...record,
    fields: { ...Object.fromEntries(keys.map(key => [key, null])), ...record.fields }
  }));
}

function sectionItems(sections, kind) {
  return sections.filter(section => section.kind === kind)
    .flatMap(section => section.lines.map(line => {
      const start = line.value.match(bullet)?.[0].length || 0;
      return start < line.value.length ? fact(line, start) : null;
    }).filter(Boolean));
}

function qualificationItems(sections, kind) {
  return sections.filter(section => section.kind === kind).flatMap(section =>
    section.lines.map(line => {
      const start = line.value.match(bullet)?.[0].length || 0;
      if (start === line.value.length) return null;
      const statement = fact(line, start);
      if (kind === 'certifications') {
        return { statement, year: matchFact(line, /(?<=[–—-]\s)(?:19|20)\d{2}$/), issuer: labeled(line, 'issuer|issuing organization') };
      }
      const proficiency = matchFact(line, /(?:native|fluent|professional proficiency|intermediate|beginner|basic|conversational)\s*$/i);
      const language = /^([\p{L}][\p{L} ]*?)\s*[-–—:]\s*/u.exec(statement.value);
      return { statement, language: language ? fact(line, start, start + language[1].length) : null, proficiency };
    }).filter(Boolean));
}

function projectDetails(projects, skills, achievements) {
  return projects.map(record => {
    const indexes = new Set(record.evidence.map(ref => ref.paragraphIndex));
    const belongs = ref => indexes.has(ref.paragraphIndex);
    return {
      ...record,
      skills: skills.flatMap(skill => {
        const refs = skill.evidence.filter(belongs);
        return refs.length ? [{ canonicalName: skill.canonicalName, evidence: refs }] : [];
      }),
      achievements: achievements.filter(item => belongs(item.statement)),
      links: record.evidence.flatMap(ref => [...ref.matchedText.matchAll(/https?:\/\/[^\s<>,;]+/gi)].map(match => ({
        ...ref, startOffset: ref.startOffset + match.index,
        endOffset: ref.startOffset + match.index + match[0].length, matchedText: match[0]
      })))
    };
  });
}

function extractResumeProfile(document, { referenceDate = null } = {}) {
  const { sections, content } = detectSections(document.text);
  const { achievements, metrics } = extractAchievements(content);
  const skills = extractSkills(content);
  const experience = withUnknowns(records(sections, 'experience', experienceFields,
    (record, fields) => Boolean((record.fields.title && fields.title) ||
      (record.fields.employer && fields.employer) || (record.fields.dates && fields.dates))),
    ['title', 'employer', 'dates']);
  const profile = {
    sourceText: document.text,
    contact: contactInfo(content),
    summary: sectionItems(sections, 'summary'),
    sections: sections.map(section => ({
      kind: section.kind, heading: section.heading, evidence: section.lines.map(line => evidence(line))
    })),
    skills,
    experience,
    experienceDuration: experienceDuration(experience, referenceDate),
    education: withUnknowns(records(sections, 'education', educationFields,
      (record, fields) => Boolean(record.fields.degree && fields.degree)),
      ['degree', 'field', 'institution', 'dates', 'year', 'grade']),
    projects: projectDetails(withUnknowns(records(sections, 'projects', projectFields,
      (record, fields) => Boolean(record.fields.title && fields.title)), ['title']), skills, achievements),
    certifications: qualificationItems(sections, 'certifications'),
    languages: qualificationItems(sections, 'languages'),
    achievements,
    metrics,
    unclassifiedContent: content.filter(line => line.section === 'unclassified').map(line => evidence(line)),
    warnings: [...document.warnings]
  };
  return validateProfile(profile);
}

module.exports = { extractResumeProfile };
