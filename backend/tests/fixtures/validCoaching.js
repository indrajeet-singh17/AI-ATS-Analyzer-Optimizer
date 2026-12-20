// Mock the provider against the same bounded source list a real model receives.
async function mockCoaching(model, system, prompt) {
  const marker = '\nSOURCE REFERENCES JSON:\n';
  const start = prompt.lastIndexOf(marker) + marker.length;
  const end = prompt.indexOf('\nEND SOURCE REFERENCES', start);
  const sources = JSON.parse(prompt.slice(start, end));
  const source = sources[0];
  if (!source) throw new Error('Mock needs source evidence');
  const role = sources.find(item => item.role);
  return JSON.stringify({
    roleSourceId: role?.sourceId || null,
    summarySourceIds: [source.sourceId],
    recommendations: [{ sourceId: source.sourceId, category: 'review_wording' }],
    improvedBulletPoints: []
  });
}

module.exports = { mockCoaching };
