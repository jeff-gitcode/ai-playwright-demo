import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';

const SHOTS = 'results/e2e-screenshots';
const offline = JSON.parse(readFileSync('results/final/offline-tests.json', 'utf8'));

test.beforeAll(() => mkdirSync(SHOTS, { recursive: true }));

test('UJ-E2E-01 gate overview reads real report and run export via /api/state', async ({ page }, testInfo) => {
  await test.step('open dashboard and assert live gate status', async () => {
    await page.goto('/dashboard');
    await expect(page.locator('#gate-status')).toContainText('overall_status: PASS');
    await expect(page.locator('#overview-table')).toContainText(`${offline.passed} / ${offline.passed + offline.failed} pass`);
    await expect(page.locator('#overview-table')).toContainText('6 / 6 checks');
    await page.screenshot({ path: `${SHOTS}/uj-e2e-01-overview.png`, fullPage: true });
    testInfo.attach('overview screenshot', { path: `${SHOTS}/uj-e2e-01-overview.png`, contentType: 'image/png' });
  });
});

test('UJ-E2E-02 regression view compares real baseline/faulted/reverted exports', async ({ page }, testInfo) => {
  await test.step('load regression export rows', async () => {
    await page.goto('/dashboard');
    await page.locator('#tab-regression').click();
    await expect(page.locator('#regression-summary')).toContainText('faulted: 9 scenarios');
    const row = page.locator('#regression-table tr', { hasText: 'SC-04' });
    await expect(row).toContainText('PASS');
    await expect(row).toContainText('FAIL');
    await page.screenshot({ path: `${SHOTS}/uj-e2e-02-regression.png`, fullPage: true });
    testInfo.attach('regression screenshot', { path: `${SHOTS}/uj-e2e-02-regression.png`, contentType: 'image/png' });
  });
});

test('UJ-E2E-03 evidence view links real snapshots and screenshots', async ({ page }, testInfo) => {
  await test.step('assert real evidence files resolve over HTTP', async () => {
    await page.goto('/dashboard');
    await page.locator('#tab-evidence').click();
    const link = page.locator('#evidence-list a', { hasText: '01-login.yml' });
    await expect(link).toBeVisible();
    const href = await link.getAttribute('href');
    const response = await page.request.get(href!);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('[ref=');
    await page.screenshot({ path: `${SHOTS}/uj-e2e-03-evidence.png`, fullPage: true });
    testInfo.attach('evidence screenshot', { path: `${SHOTS}/uj-e2e-03-evidence.png`, contentType: 'image/png' });
  });
});

test('UJ-E2E-04 OpenAPI view and live synthetic login journey', async ({ page }, testInfo) => {
  await test.step('show real OpenAPI spec', async () => {
    await page.goto('/dashboard');
    await page.locator('#tab-openapi').click();
    await expect(page.locator('#openapi-body')).toContainText('"openapi": "3.0.3"');
    await expect(page.locator('#openapi-body')).toContainText('/api/state');
    await page.screenshot({ path: `${SHOTS}/uj-e2e-04-openapi.png`, fullPage: true });
    testInfo.attach('openapi screenshot', { path: `${SHOTS}/uj-e2e-04-openapi.png`, contentType: 'image/png' });
  });
  await test.step('drive real synthetic login to Products', async () => {
    await page.goto('/login');
    await page.getByLabel('Username').fill('demo_user');
    await page.getByLabel('Password').fill('synthetic_pass_123');
    await page.getByRole('button', { name: 'Login' }).click();
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/uj-e2e-04-products.png`, fullPage: true });
    testInfo.attach('products screenshot', { path: `${SHOTS}/uj-e2e-04-products.png`, contentType: 'image/png' });
  });
});
