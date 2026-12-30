#!/usr/bin/env node
/** Clean generated Level B E2E outputs so each Allure run contains only current results. */
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

for (const dir of ['results/allure-results', 'results/allure-report', 'results/e2e-screenshots']) {
  rmSync(resolve(import.meta.dirname, '..', dir), { recursive: true, force: true });
}
