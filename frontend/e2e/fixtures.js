import { test as base, expect } from '@playwright/test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { word } = require('../../backend/tests/fixtures/documents/multilingualFixtures');

export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    // Block remote resources, including any accidentally configured API host.
    const allowed = [baseURL, 'http://127.0.0.1:4188'];
    await page.route('**/*', route =>
      allowed.includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
    await use(page);
  },
  resume: async ({}, use) => {
    const buffer = await word([
      'Email: browser-fixture@example.invalid', 'Professional Summary', 'Experienced software developer.',
      'Experience', 'Software Engineer', 'Example Technologies', '2021–2024',
      '• Reviewed reports.', '• Built React dashboards.', 'Skills: React, SQL'
    ]);
    await use({ name: 'synthetic.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer });
  }
});

export { expect };

export async function openUpload(page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Upload & Analyze Resume' }).click();
  await expect(page.getByRole('heading', { name: 'Analyze Your Resume' })).toBeVisible();
}

export async function selectResume(page, resume) {
  await page.locator('input[type="file"]').setInputFiles(resume);
  await expect(page.getByText(resume.name, { exact: true })).toBeVisible();
}

export async function submit(page) {
  const response = page.waitForResponse(result => result.url().endsWith('/api/resume/analyze') && result.request().method() === 'POST');
  await page.getByRole('button', { name: 'Analyze Resume Now' }).click();
  return response;
}

export async function providerStats(request) {
  const response = await request.get('/__test/provider');
  expect(response.ok()).toBe(true);
  return response.json();
}
