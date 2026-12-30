#!/usr/bin/env node
/** Browser-verify Allure single-file + HTTP-served reports and Playwright Trace Viewer attachment. */
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = resolve(import.meta.dirname, '..');
const reportDir = resolve(ROOT, 'results/allure-report');
const singleFile = resolve(ROOT, 'results/allure-single.html');
const traceZip = resolve(ROOT, 'results/allure-results');

if (!existsSync(singleFile) || !existsSync(reportDir)) {
  console.error('Allure reports missing; run npm run allure first');
  process.exit(1);
}

const mime = (path) => ({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.txt': 'text/plain', '.zip': 'application/zip',
}[extname(path)] ?? 'application/octet-stream');

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  let file = resolve(reportDir, `.${urlPath === '/' ? '/index.html' : urlPath}`);
  if (!file.startsWith(reportDir)) { res.writeHead(403); res.end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) file = resolve(reportDir, 'index.html');
  res.writeHead(200, { 'content-type': mime(file) });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`file:///${singleFile.replace(/\\/g, '/')}`);
  await page.waitForSelector('body', { timeout: 15_000 });
  await page.waitForTimeout(1500);
  const singleText = await page.locator('body').innerText();
  const singleOk = /UJ-E2E-01|Allure|4 passed|Total/i.test(singleText);
  if (!singleOk) throw new Error(`single-file report missing expected content: ${singleText.slice(0, 300)}`);

  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForTimeout(1500);
  const httpText = await page.locator('body').innerText();
  const httpOk = /UJ-E2E-01|Allure|4 passed|Total/i.test(httpText);
  if (!httpOk) throw new Error(`HTTP report missing expected content: ${httpText.slice(0, 300)}`);

  const files = readdirSync(traceZip);
  const screenshots = files.filter((f) => f.endsWith('-attachment.png'));
  const traces = files.filter((f) => f.endsWith('-attachment.zip'));
  if (screenshots.length === 0 || traces.length === 0) throw new Error('Allure screenshots or Playwright traces missing');
  for (const zip of traces) {
    const bytes = readFileSync(resolve(traceZip, zip));
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b || !bytes.includes(Buffer.from('trace.trace'))) {
      throw new Error(`Invalid Playwright trace archive: ${zip}`);
    }
  }
  const resultFiles = files.filter((f) => f.endsWith('-result.json'));
  const allPassed = resultFiles.every((f) => JSON.parse(readFileSync(resolve(traceZip, f), 'utf8')).status === 'passed');
  if (!allPassed || resultFiles.length !== 4) throw new Error(`Expected 4 passed Allure results, got ${resultFiles.length}`);

  console.log(`Allure single-file VERIFIED: file:///${singleFile.replace(/\\/g, '/')}`);
  console.log(`Allure HTTP VERIFIED: http://127.0.0.1:${port}/`);
  console.log(`Allure results: ${resultFiles.length} passed; screenshots: ${screenshots.length}; Playwright traces: ${traces.length} (trace.trace confirmed)`);
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
