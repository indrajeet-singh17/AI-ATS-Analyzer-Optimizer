import { createRequire } from 'node:module';
import { test, expect, openUpload, selectResume, submit, providerStats } from './fixtures.js';

const require = createRequire(import.meta.url);
const { word } = require('../../backend/tests/fixtures/documents/multilingualFixtures');
const { resumes, jobs, repeatedStrong } = require('../../backend/tests/fixtures/scoreVariation');

test('new resumes and job descriptions display their own separate scores without stale results', async ({ page, request }) => {
  test.setTimeout(90000);
  const before = await providerStats(request);
  await openUpload(page);
  async function analyze(resume, job, lines = resume.lines) {
    await selectResume(page, { name: 'synthetic.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: await word(lines) });
    await page.getByRole('textbox').fill(job.description);
    const response = await submit(page);
    expect(response.status()).toBe(200);
    const body = await response.json();
    const expectedMatch = resume.matches[job.name]?.score ?? null;
    expect(body.data.resumeQualityScore).toBe(resume.score);
    expect(body.data.jobMatchScore).toBe(expectedMatch);
    expect(body.meta.jobDescriptionProvided).toBe(Boolean(job.description));
    expect(body.meta.aiStatus).toBe('not_requested');
    await expect(page.getByText('Local analysis complete', { exact: true })).toBeVisible();
    const quality = page.getByRole('region', { name: 'Resume Quality Score' });
    const jobMatch = page.getByRole('region', { name: 'Job Match Score' });
    await expect(quality.getByRole('meter')).toHaveAttribute('aria-valuenow', String(resume.score));
    if (expectedMatch === null) {
      await expect(jobMatch.getByRole('meter')).toHaveCount(0);
      await expect(jobMatch.getByText('Job match unavailable')).toBeVisible();
      await expect(jobMatch.getByText('Add a job description to calculate a job match score.')).toBeVisible();
    } else {
      await expect(jobMatch.getByRole('meter')).toHaveAttribute('aria-valuenow', String(expectedMatch));
    }
    await page.getByRole('button', { name: 'Upload New Resume' }).click();
    await expect(page.getByRole('textbox')).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Analyze Resume Now' })).toBeDisabled();
  }
  for (const job of jobs) {
    for (const resume of resumes) await analyze(resume, job);
  }
  await analyze(resumes[0], jobs[0], repeatedStrong());
  expect((await providerStats(request)).calls).toBe(before.calls);
});
