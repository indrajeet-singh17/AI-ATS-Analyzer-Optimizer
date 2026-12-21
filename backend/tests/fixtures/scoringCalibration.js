// Synthetic calibration scenarios. Expected counts were derived from the
// documented rubric (not from provider output or applicant screening outcomes).
// Quality order: completeness, background, achievements, skills, structure, parsing.
// Match order: required, experience, preferred, qualifications, domain, contextual.
const fixtures = [
  {
    id: 'student',
    lines: ['Education', 'Bachelor of Science', 'Example University', 'Skills: Excel'],
    jd: 'Required skills: Excel',
    quality: [[2,3], [2,2], [0,2], [1,2], [2,2], [2,2]], qualityScore: 66,
    match: [[1,1], [0,0], [0,0], [0,0], [0,0], [0,1]], matchScore: 78
  },
  {
    id: 'fresh-graduate',
    lines: ['Contact', 'Email: graduate@example.invalid', 'Education', 'Bachelor of Technology in Computer Science',
      'Example University', 'Projects', 'Inventory Management System', '• Built a React dashboard.', 'Skills: React, SQL'],
    jd: 'Required skills: React, SQL\nPreferred skills: Docker',
    quality: [[3,3], [2,2], [1,2], [2,2], [4,4], [2,2]], qualityScore: 90,
    match: [[2,2], [0,0], [0,1], [0,0], [0,0], [1,2]], matchScore: 73
  },
  {
    id: 'software-engineer',
    lines: ['Email: developer@example.invalid', 'Experience', 'Software Engineer', 'Example Technologies', '2021–2024',
      '• Built React dashboards for 100 users.', 'Skills: React, SQL'],
    jd: 'Required skills: React, SQL\nPreferred skills: Docker',
    quality: [[3,3], [4,4], [2,2], [2,2], [2,2], [2,2]], qualityScore: 100,
    match: [[2,2], [0,0], [0,1], [0,0], [0,0], [1,2]], matchScore: 73
  },
  {
    id: 'data-analyst',
    lines: ['Experience', 'Data Analyst', 'Example Company', '2020–2024',
      '• Built SQL reports.', '• Developed Excel dashboards.', 'Skills: SQL, Excel, Python'],
    jd: 'Required skills: SQL, Excel, Python',
    quality: [[2,3], [4,4], [2,4], [2,2], [2,2], [2,2]], qualityScore: 83,
    match: [[3,3], [0,0], [0,0], [0,0], [0,0], [2,3]], matchScore: 93
  },
  {
    id: 'marketing-professional',
    lines: ['Experience', 'Marketing Specialist', 'Example Company', '2022–2024',
      '• Managed SEO campaigns.', 'Skills: SEO, campaign management, market research'],
    jd: 'Required skills: SEO, campaign management\nPreferred skills: market research',
    quality: [[2,3], [4,4], [1,2], [2,2], [2,2], [2,2]], qualityScore: 83,
    match: [[2,2], [0,0], [1,1], [0,0], [0,0], [1,3]], matchScore: 88
  },
  {
    id: 'accountant',
    lines: ['Experience', 'Accountant', 'Example Company', '2020–2024',
      '• Managed financial reporting and reconciliation.', 'Skills: financial reporting, reconciliation, auditing'],
    jd: 'Required skills: financial reporting, reconciliation, auditing',
    quality: [[2,3], [4,4], [1,2], [2,2], [2,2], [2,2]], qualityScore: 83,
    match: [[3,3], [0,0], [0,0], [0,0], [0,0], [2,3]], matchScore: 93
  },
  {
    id: 'healthcare-professional',
    lines: ['Experience', 'Nurse', 'Example Hospital', '2021–2024',
      '• Supported patient care and clinical documentation.', 'Skills: patient care, clinical documentation'],
    jd: 'Required skills: patient care, clinical documentation',
    quality: [[2,3], [4,4], [1,2], [2,2], [2,2], [2,2]], qualityScore: 83,
    match: [[2,2], [0,0], [0,0], [0,0], [0,0], [2,2]], matchScore: 100
  },
  {
    id: 'experienced-manager',
    lines: ['Experience', 'Project Manager', 'Example Company', '2018–2024',
      '• Managed budgeting and risk management for 12 projects.', 'Skills: budgeting, risk management, stakeholder management'],
    jd: 'Required skills: budgeting, risk management\nPreferred skills: stakeholder management',
    quality: [[2,3], [4,4], [2,2], [2,2], [2,2], [2,2]], qualityScore: 93,
    match: [[2,2], [0,0], [1,1], [0,0], [0,0], [2,3]], matchScore: 94
  },
  {
    id: 'career-changer',
    lines: ['Experience', 'Teacher', 'Example School', '2019–2024',
      '• Implemented curriculum development plans.', 'Education', 'Bachelor of Science', 'Example University',
      'Skills: curriculum development, Excel'],
    jd: 'Required skills: Python, SQL\nPreferred skills: Excel',
    quality: [[2,3], [4,4], [1,2], [2,2], [3,3], [2,2]], qualityScore: 83,
    match: [[0,2], [0,0], [1,1], [0,0], [0,0], [0,1]], matchScore: 18
  },
  {
    id: 'multilingual-applicant',
    lines: ['Name: Candidate Δ', 'Email: multilingual@example.invalid', 'Professional Summary', 'Résumé – हिन्दी 中文 العربية',
      'Experience', 'Data Analyst', 'Example Company', '2020–2024', '• Built SQL reports and saved ₹2,50,000.',
      'Skills: SQL, C++, .NET'],
    jd: 'Required skills: SQL, C++, .NET',
    quality: [[3,3], [4,4], [2,2], [2,2], [3,3], [2,2]], qualityScore: 100,
    match: [[3,3], [0,0], [0,0], [0,0], [0,0], [1,3]], matchScore: 85
  },
  {
    id: 'minimal-employment',
    lines: ['Experience', 'Customer Service Representative', 'Skills: customer service'],
    jd: 'Required skills: customer service',
    quality: [[2,3], [1,4], [0,2], [1,2], [2,2], [2,2]], qualityScore: 51,
    match: [[1,1], [0,0], [0,0], [0,0], [0,0], [0,1]], matchScore: 78
  },
  {
    id: 'no-numerical-achievements',
    lines: ['Experience', 'Software Engineer', 'Example Technologies', '2020–2024',
      '• Implemented Node.js APIs.', '• Developed JavaScript utilities.', 'Skills: Node.js, JavaScript'],
    jd: 'Required skills: Node.js, JavaScript',
    quality: [[2,3], [4,4], [2,4], [2,2], [2,2], [2,2]], qualityScore: 83,
    match: [[2,2], [0,0], [0,0], [0,0], [0,0], [2,2]], matchScore: 100
  }
];

module.exports = { fixtures };
