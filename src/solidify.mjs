export function solidifySpec({ loginUrl = 'http://127.0.0.1:4173/login' } = {}) {
  return `import { test, expect } from '@playwright/test';

// Solidified from walked CLI steps (Step 4). Semantic locators preferred.
// Regression runs Playwright Test only: no exploration tool, no AI calls (0 Token).
const LOGIN_URL = process.env.TARGET_URL ?? '${loginUrl}';

test('login success -> Products visible', async ({ page }) => {
  await page.goto(LOGIN_URL);
  await page.getByRole('textbox', { name: 'Username' }).fill('demo_user');
  await page.getByRole('textbox', { name: 'Password' }).fill('synthetic_pass_123');
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
  await expect(page.getByText('Synthetic Item A')).toBeVisible();
});
`;
}
