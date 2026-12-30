#!/usr/bin/env node
import { loadConfig } from '../src/config.mjs';
import { runSuite } from '../evals/runner.mjs';

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : null;
}

const config = loadConfig();
const exportPath = argValue('--export');
const { record, report } = await runSuite(config, { exportPath });
console.log(`scenario suite: ${record.summary.passed} passed, ${record.summary.failed} failed, ${record.summary.skipped} skipped (fault=${config.fault})`);
if (exportPath) console.log(`export: ${exportPath}`);
if (report.overall_status !== 'PASS') {
  console.error(`FAIL overall_status=${report.overall_status}`);
  process.exit(1);
}
