import { test, expect } from './fixtures.js';

test('direct SPA routes work, API routes are separate, and local readiness is available', async ({ page, request }) => {
  const health = await request.get('http://127.0.0.1:4188/health');
  expect(health.status()).toBe(200);
  expect((await health.json()).status).toBe('ok');
  const ready = await request.get('http://127.0.0.1:4188/ready');
  expect(await ready.json()).toEqual({ status: 'ready' });
  expect((await request.get('/api/resume/analyze')).status()).toBe(404);
  const privacy = await page.goto('/privacy');
  expect(privacy.status()).toBe(200);
  await expect(page.getByRole('main')).toBeVisible();
});
