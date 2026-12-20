import { test, expect, openUpload, selectResume, submit, providerStats } from './fixtures.js';

test('local-only choice is explicit, uses no provider, and a new upload clears the old result', async ({ page, resume, request }) => {
  const before = await providerStats(request);
  await openUpload(page);
  await expect(page.getByRole('radio', { name: /Local-only analysis/ })).toBeChecked();
  await expect(page.getByText(/External AI is disabled for this analysis/)).toBeVisible();
  await selectResume(page, resume);
  await page.getByRole('textbox').fill('Required skills: React, SQL');
  const response = await submit(page);
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.meta.aiStatus).toBe('not_requested');
  expect(body.meta.modelUsed).toBeNull();
  await expect(page.getByText('Local analysis complete', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Verified local findings' })).toBeVisible();
  expect((await providerStats(request)).calls).toBe(before.calls);
  expect(await page.evaluate(() => window.history.state?.usr ?? null)).toBeNull();
  await page.getByRole('button', { name: 'Upload New Resume' }).click();
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Analyze Resume Now' })).toBeDisabled();
  await expect(page.getByRole('radio', { name: /Local-only analysis/ })).toBeChecked();
  await page.goto('/results');
  await expect(page.getByRole('heading', { name: 'Analyze Your Resume' })).toBeVisible();
});
