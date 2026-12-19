function document(text) { return { text, warnings: [] }; }
const technical = [
  'Name: José García', 'Email: fixture@example.org', 'Phone: +1 555-123-4567',
  'Location: Zürich', 'https://github.com/example', 'Professional Summary',
  'Experienced developer with a focus on delivery.', 'Technical Skills: React.js, ReactJS, React, C++, C#, .NET, JavaScript, Node.js, CI/CD, PostgreSQL, R',
  'Employment History', 'Software Engineer', 'Example Technologies', 'June 2022 – March 2025',
  '• Reduced latency by 35% from 850 ms to 320 ms.', '• Saved ₹2,50,000 and supported 10,000+ users.',
  'Data Analyst', 'Employer: Example Company', '01/2024 - 06/2024', '• Built SQL reports.',
  'Education', 'Bachelor of Technology in Computer Science', 'Example University', '2020–2024', 'CGPA: 8.5/10',
  'Projects', 'Inventory Management System', '• Built a dashboard using React and PostgreSQL.',
  '• Reduced reporting time by 30%.', 'https://example.org/demo',
  'Certifications', 'AWS Certified Cloud Practitioner – 2024',
  'Languages', 'English – Professional proficiency', 'Hindi – Native'
].join('\n');
const roles = [
  ['Accountant', 'financial reporting, reconciliation, auditing'],
  ['Marketing Specialist', 'SEO, campaign management, market research'],
  ['Nurse', 'patient care, clinical documentation'],
  ['Teacher', 'curriculum development, classroom management'],
  ['Project Manager', 'risk management, budgeting, stakeholder management'],
  ['HR Specialist', 'recruitment, onboarding, payroll'],
  ['Customer Service Representative', 'customer service, issue resolution'],
  ['Data Analyst', 'data visualization, statistical analysis']
];
module.exports = { document, technical, roles };
