// Initial transparent heuristic weights. Revisit with representative calibration fixtures.
module.exports = Object.freeze({
  version: '1.1.0',
  qualityWeights: Object.freeze({
    completeness: 20, backgroundEvidence: 20, achievementSpecificity: 20,
    skillPresentation: 15, structuralReadability: 15, parsingCompatibility: 10
  }),
  jobWeights: Object.freeze({
    requiredSkills: 35, experienceRelevance: 25, preferredSkills: 10,
    qualifications: 10, domainTerminology: 10, contextualEvidence: 10
  })
});
