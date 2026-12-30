#!/usr/bin/env node
/** Four-step pipeline entry point: requirements -> cases -> CLI execution/report -> solidified spec. */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig } from './config.mjs';
import { writeCases } from './requirements-to-cases.mjs';
import { solidifySpec } from './solidify.mjs';
import { REPO_ROOT } from './cli-runner.mjs';
import { runSuite } from '../evals/runner.mjs';

const config = loadConfig();
const cases = writeCases({
  requirementPath: resolve(REPO_ROOT, 'data/requirement.json'),
  fixturesPath: resolve(REPO_ROOT, 'data/fixtures.json'),
  outPath: resolve(REPO_ROOT, 'data/cases.json'),
});

const { record, report } = await runSuite(config);
if (report.overall_status !== 'PASS') {
  console.error(`FAIL overall_status=${report.overall_status}`);
  process.exit(1);
}

writeFileSync(resolve(REPO_ROOT, 'tests/login.spec.ts'), solidifySpec({ loginUrl: config.targetUrl }), 'utf8');
console.log(`Step 1: ${cases.length} cases; Step 2-3: ${record.summary.passed}/${record.results.length} passed; Step 4: tests/login.spec.ts solidified`);
