import { test, expect, openUpload, selectResume, submit, providerStats } from './fixtures.js';

test('a terminal provider outage returns verified partial results with visible limitations', async ({ page, resume, request }) => {
  const before = await providerStats(request);
  await openUpload(page);
  await selectResume(page, resume);
  await page.getByRole('textbox').fill('Required skills: React, Kotlin\nFixture provider outage');
  await page.getByRole('radio', { name: /Allow external AI coaching/ }).check();
  const response = await submit(page);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.meta.analysisMode).toBe('partial');
  expect(body.meta.warnings.some(w => w.code === 'AI_SERVICE_UNAVAILABLE')).toBe(true);
  await expect(page.getByText('Partial analysis')).toBeVisible();
  await expect(page.getByText('AI coaching unavailable')).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Resume Quality Score' })).toHaveAttribute('aria-valuenow', String(body.data.resumeQualityScore));
  await expect(page.getByRole('meter', { name: 'Job Match Score' })).toHaveAttribute('aria-valuenow', String(body.data.jobMatchScore));
  await expect(page.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(0);
  expect((await providerStats(request)).calls - before.calls).toBe(1);
});
