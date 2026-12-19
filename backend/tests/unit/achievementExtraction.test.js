const { test } = require('node:test');
const assert = require('node:assert/strict');
const { extractAchievements } = require('../../src/services/achievementExtraction.service');
const { detectSections } = require('../../src/services/sectionDetection.service');
test('outcome metrics preserve original values while dates, grades and versions stay separate', () => {
  const result = extractAchievements(detectSections('Contact\nPhone: +1 555-123-4567\nExperience\n2022–2025\n• Developed Python 3.12 services.\n• Reduced latency by 35% from 850 ms to 320 ms.\n• Saved ₹2,50,000 and supported 10,000+ users.\n• Managed a team of 8 engineers.\nEducation\nCGPA: 8.5/10').content);
  assert.deepEqual(result.metrics.map(m => m.value), ['35%','850 ms','320 ms','₹2,50,000','10,000+ users','8 engineers']);
  assert.deepEqual(result.achievements[0].metrics, []);
});
