#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compareRecords } from '../src/compare.mjs';

const [baselinePath, candidatePath] = process.argv.slice(2);
const tolIndex = process.argv.indexOf('--tolerance');
const tolerance = tolIndex >= 0 ? Number(process.argv[tolIndex + 1]) : 0.05;

if (!baselinePath || !candidatePath || !Number.isFinite(tolerance)) {
  console.error('Usage: node scripts/compare_runs.mjs <baseline> <candidate> [--tolerance 0.05]');
  process.exit(2);
}

const baseline = JSON.parse(readFileSync(resolve(baselinePath), 'utf8'));
const candidate = JSON.parse(readFileSync(resolve(candidatePath), 'utf8'));
const regressions = compareRecords(baseline, candidate, tolerance);
if (regressions.length) {
  console.log(`REGRESSION: ${regressions.length} scenario(s) regressed (tolerance=${tolerance})`);
  for (const r of regressions) console.log(`  ${JSON.stringify(r)}`);
  process.exit(1);
}
console.log(`OK: no regression (tolerance=${tolerance})`);
