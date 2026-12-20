import { test, expect, openUpload, selectResume, submit, providerStats } from './fixtures.js';

test('real file selection, replacement and local submission work on each viewport', async ({ page, resume, request }, testInfo) => {
  const before = await providerStats(request);
  await openUpload(page);
  await expect(page.getByRole('button', { name: 'Analyze Resume Now' })).toBeDisabled();
  await page.locator('input[type="file"]').setInputFiles({ name: 'unsupported.txt', mimeType: 'text/plain', buffer: Buffer.from('synthetic') });
  await expect(page.getByText(/Unsupported file type/)).toBeVisible();
  const choose = page.getByRole('button', { name: /Choose resume file/ });
  const chooser = page.waitForEvent('filechooser');
  if (testInfo.project.use.hasTouch) await choose.tap();
  else {
    await choose.focus();
    await choose.press('Enter');
  }
  await (await chooser).setFiles(resume);
  await expect(page.getByText(resume.name, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Remove File' }).click();
  await expect(page.getByRole('button', { name: 'Analyze Resume Now' })).toBeDisabled();
  await selectResume(page, resume);
  expect(await page.locator('form').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const result = await submit(page);
  expect(result.status()).toBe(200);
  await expect(page.getByText('Local analysis complete', { exact: true })).toBeVisible();
  await expect(page.getByText('Add a job description to calculate a job match score.')).toBeVisible();
  expect((await providerStats(request)).calls).toBe(before.calls);
});
