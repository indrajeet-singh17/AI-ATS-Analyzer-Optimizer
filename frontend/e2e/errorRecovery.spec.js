import { test, expect, openUpload, selectResume, submit, providerStats } from './fixtures.js';

test('server document rejection retains the JD and accepts a replacement', async ({ page, resume }) => {
  await openUpload(page);
  await page.getByRole('textbox').fill('Required skills: React');
  await selectResume(page, { name: 'invalid.pdf', mimeType: 'application/pdf', buffer: Buffer.from('synthetic invalid document') });
  const failed = await submit(page);
  expect(failed.status()).toBe(422);
  expect((await failed.json()).error.code).toBe('INVALID_DOCUMENT');
  await expect(page.getByText('This document could not be verified.')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveValue('Required skills: React');
  await page.getByRole('button', { name: 'Remove File' }).click();
  await selectResume(page, resume);
  expect((await submit(page)).status()).toBe(200);
  await expect(page.getByText('Local analysis complete', { exact: true })).toBeVisible();
});

test('browser cancellation reaches the real backend and the preserved form can resubmit locally', async ({ page, resume, request }) => {
  const before = await providerStats(request);
  await openUpload(page);
  await selectResume(page, resume);
  await page.getByRole('textbox').fill('Required skills: React\nFixture cancellation hold');
  await page.getByRole('radio', { name: /Allow external AI coaching/ }).check();
  await page.getByRole('button', { name: 'Analyze Resume Now' }).click();
  await expect.poll(async () => (await providerStats(request)).calls).toBe(before.calls + 1);
  await page.getByRole('button', { name: 'Cancel Analysis' }).click();
  await expect(page.getByText(/Analysis cancelled/)).toBeVisible();
  await expect.poll(async () => (await providerStats(request)).cancellations).toBe(before.cancellations + 1);
  await expect(page.getByText(resume.name, { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveValue('Required skills: React\nFixture cancellation hold');
  await page.getByRole('radio', { name: /Local-only analysis/ }).check();
  expect((await submit(page)).status()).toBe(200);
  await expect(page.getByText('Local analysis complete', { exact: true })).toBeVisible();
  expect((await providerStats(request)).calls).toBe(before.calls + 1);
});
