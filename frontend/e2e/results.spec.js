import { test, expect, openUpload, selectResume, submit } from './fixtures.js';

test('real API scores, evidence disclosures and verified copy render in a responsive dashboard', async ({ page, resume }, testInfo) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async text => { window.__copiedFixture = text; }
    } });
  });
  await openUpload(page);
  await selectResume(page, resume);
  await page.getByRole('textbox').fill('Required skills: React, SQL, Kotlin\nPreferred skills: Docker');
  await page.getByRole('radio', { name: /Allow external AI coaching/ }).check();
  const result = await submit(page);
  expect(result.status()).toBe(200);
  expect(new URL(result.url()).origin).toBe('http://127.0.0.1:4188');
  expect(result.headers()['access-control-allow-origin']).toBe('http://127.0.0.1:4187');
  const body = await result.json();
  await expect(page.getByText('Analysis Complete', { exact: true })).toBeVisible();
  const quality = page.getByRole('region', { name: 'Resume Quality Score' });
  const job = page.getByRole('region', { name: 'Job Match Score' });
  await expect(quality.getByRole('meter')).toHaveAttribute('aria-valuenow', String(body.data.resumeQualityScore));
  await expect(job.getByRole('meter')).toHaveAttribute('aria-valuenow', String(body.data.jobMatchScore));
  const qualityBox = await quality.boundingBox();
  const jobBox = await job.boundingBox();
  if (testInfo.project.use.hasTouch) expect(jobBox.y).toBeGreaterThanOrEqual(qualityBox.y + qualityBox.height);
  else {
    expect(Math.abs(jobBox.y - qualityBox.y)).toBeLessThan(2);
    expect(jobBox.x).toBeGreaterThan(qualityBox.x);
  }
  const disclosure = quality.locator('summary').filter({ hasText: 'View resume quality calculation' });
  await disclosure.focus();
  await disclosure.press('Enter');
  await expect(disclosure.locator('..')).toHaveAttribute('open', '');
  await expect(quality.getByText(/Applicable weight:/)).toBeVisible();
  const evidence = page.locator('summary').filter({ hasText: 'Evidence for React' });
  await evidence.focus();
  await evidence.press('Space');
  await expect(evidence.locator('..')).toHaveAttribute('open', '');
  await expect(evidence.locator('..').getByText('Action-context evidence')).toBeVisible();
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  expect(await page.evaluate(() => window.__copiedFixture)).toBe('Evaluated reports.');
  expect(await page.locator('.results-dashboard').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.getByRole('button', { name: 'Analyze Another Resume' }).click();
  await expect(page.getByRole('button', { name: 'Analyze Resume Now' })).toBeDisabled();
});
