// Completely synthetic inputs with independent expectations from the scoring rubric.
const resumes = [
  {
    name: 'strong',
    lines: ['Contact', 'Email: strong@example.invalid', 'Summary', 'Software engineer building production applications.',
      'Experience', 'Software Engineer', 'Example Technologies', '2021–2024',
      '• Built React dashboards for 100 users.', '• Developed SQL reports and reduced time by 20%.',
      'Skills: React, SQL, JavaScript'],
    skills: ['React', 'JavaScript', 'SQL'], achievements: 2, metrics: 2,
    quality: [100, 100, 100, 100, 100, 100], score: 100,
    matches: { software: { matched: ['React', 'JavaScript', 'SQL'], missing: [], contextual: 200 / 3, score: 93 },
      healthcare: { matched: [], missing: ['Patient care', 'Clinical documentation'], contextual: null, score: 0 } }
  },
  {
    name: 'weak',
    lines: ['Contact', 'Email: weak@example.invalid', 'Summary', 'Looking for a job and eager to learn.',
      'Education', 'Bachelor of Science', 'Example University'],
    skills: [], achievements: 0, metrics: 0,
    quality: [100, 100, 0, 0, 100, 100], score: 65,
    matches: { software: { matched: [], missing: ['React', 'JavaScript', 'SQL'], contextual: null, score: 0 },
      healthcare: { matched: [], missing: ['Patient care', 'Clinical documentation'], contextual: null, score: 0 } }
  },
  {
    name: 'irrelevant',
    lines: ['Contact', 'Email: irrelevant@example.invalid', 'Summary', 'Healthcare professional caring for patients.',
      'Experience', 'Nurse', 'Example Hospital', '2021–2024',
      '• Supported patient care and clinical documentation.', 'Skills: patient care, clinical documentation'],
    skills: ['Patient care', 'Clinical documentation'], achievements: 1, metrics: 0,
    quality: [100, 100, 50, 100, 100, 100], score: 90,
    matches: { software: { matched: [], missing: ['React', 'JavaScript', 'SQL'], contextual: null, score: 0 },
      healthcare: { matched: ['Patient care', 'Clinical documentation'], missing: [], contextual: 100, score: 100 } }
  }
];

const jobs = [
  { name: 'software', description: 'About us:\nOur company supports patient care.\nWhat we are looking for:\nReact, SQL, JavaScript',
    skills: ['React', 'JavaScript', 'SQL'] },
  { name: 'healthcare', description: "About us:\nOur company uses SQL reporting.\nWhat we're looking for:\npatient care, clinical documentation",
    skills: ['Patient care', 'Clinical documentation'] },
  { name: 'none', description: '', skills: [] }
];

function repeatedStrong() {
  const { lines } = resumes[0];
  return [...lines.slice(0, -1), ...Array(4).fill(lines[8]),
    'Skills: ' + Array(12).fill('React.js, SQL, JavaScript').join(', ')];
}

module.exports = { resumes, jobs, repeatedStrong };
