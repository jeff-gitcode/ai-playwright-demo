#!/usr/bin/env node
/** Export baseline, faulted-candidate, and reverted-candidate run records. */
import { loadConfig } from '../src/config.mjs';
import { runSuite } from '../evals/runner.mjs';

const baseConfig = loadConfig();
const outDir = 'results/regression-demo';
const phases = [
  ['baseline', { DEMO_FAULT: 'none' }],
  ['faulted', { DEMO_FAULT: 'stale_ref' }],
  ['reverted', { DEMO_FAULT: 'none' }],
];

for (const [name, envOverrides] of phases) {
  const config = loadConfig({ ...process.env, ...envOverrides, RESULTS_DIR: baseConfig.resultsDir });
  const { record } = await runSuite(config, { exportPath: `${outDir}/${name}.json`, writeFiles: false });
  console.log(`${name}: ${record.summary.passed} passed, ${record.summary.failed} failed (fault=${config.fault})`);
}
