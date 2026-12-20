import { test, expect } from '@playwright/test';

test('landing page loads', async ({ page }) => {
  await page.goto('http://localhost:3000/');
  await expect(page).toHaveTitle(/GETVNT/);
});

test('login page loads', async ({ page }) => {
  await page.goto('http://localhost:3000/auth/login');
  await expect(page).toHaveURL(/.*login/);
});

test('pricing page loads', async ({ page }) => {
  await page.goto('http://localhost:3000/pricing');
  await expect(page).toHaveURL(/.*pricing/);
});
