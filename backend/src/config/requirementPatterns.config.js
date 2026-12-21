module.exports = {
  headings: {
    required: ['requirements', 'required', 'required skills', 'must have', 'must-have', 'must-have skills',
      'minimum qualifications', 'required qualifications', 'qualifications', 'essential skills', 'essential requirements',
      'what we are looking for', "what we're looking for", 'what we’re looking for',
      'what you bring', 'what you will need', "what you'll need", 'what you’ll need'],
    preferred: ['preferred', 'preferred skills', 'preferred qualifications', 'nice to have', 'nice-to-have', 'nice-to-have skills', 'nice to have skills', 'desirable skills', 'bonus skills'],
    responsibilities: ['responsibilities', 'key responsibilities', 'duties', 'what you will do'],
    skills: ['skills', 'technical skills', 'tools and technologies'],
    education: ['education', 'education requirements'],
    certification: ['certifications', 'licenses'],
    experience: ['experience', 'experience requirements'],
    other: ['about us', 'company overview', 'about the employer', 'benefits', 'compensation', 'salary', 'about the company', 'equal opportunity', 'how to apply']
  },
  preferred: /\b(?:preferred|desirable|nice[- ]to[- ]have|a plus|bonus|optional|not required)\b/i,
  required: /\b(?:required|must[- ]have|must|essential|mandatory|minimum|need(?:ed)?)\b/i,
  negative: /\b(?:not (?:necessary|required)|no (?:experience|knowledge) (?:of|with)|without|not looking for)\b/i,
  alternative: /\b(?:or|either|equivalent|alternatively)\b/i
};
