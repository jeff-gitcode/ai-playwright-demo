import { defineConfig } from '@playwright/test';

const port = Number(process.env.TARGET_PORT ?? 4173);

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  // Keep the deterministic 0-Token gate limited to solidified regression; Level B journeys use playwright.e2e.config.ts.
  testIgnore: '**/e2e/**',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node target_app/server.mjs',
    url: `http://127.0.0.1:${port}/health`,
    reuseExistingServer: true,
    timeout: 15_000,
  },
  reporter: [['list']],
});
