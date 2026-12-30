import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  workers: 1,
  reporter: [
    ['list'],
    ['allure-playwright', { resultsDir: 'results/allure-results' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on',
    screenshot: 'on',
    video: 'off',
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: 'node target_app/server.mjs',
    url: 'http://127.0.0.1:4173/health',
    reuseExistingServer: true,
    timeout: 20_000,
  },
});
