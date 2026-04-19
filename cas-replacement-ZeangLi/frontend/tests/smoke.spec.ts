import { test, expect, request } from '@playwright/test';

const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:3000';

test('frontend root serves the SPA', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.ok()).toBeTruthy();
  await expect(page.getByTestId('app-root')).toBeAttached();
});

test('backend /api/health reports mongo up', async () => {
  const api = await request.newContext({ baseURL: backendUrl });
  const res = await api.get('/api/health');
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.status).toBe('ok');
  expect(body.info?.mongo?.status ?? body.details?.mongo?.status).toBe('up');
});
