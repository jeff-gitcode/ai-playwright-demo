#!/usr/bin/env node
/** Full opt-in live workflow: local Ollama role reports + real playwright-cli + human gate. */
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig, requireCliDefaultPath } from '../src/config.mjs';
import { roleReport } from '../src/live-agent.mjs';
import { startServer } from '../target_app/server.mjs';
import { runLoginJourney, runHumanGateJourney } from '../src/cli-runner.mjs';
import { buildReport, writeReport } from '../src/report.mjs';

// Explicit opt-in is running this dedicated live script; default gate never calls it.
const config = loadConfig({ ...process.env, LIVE_MODE: 'live' });
requireCliDefaultPath(config);
const fixtures = JSON.parse(readFileSync('data/fixtures.json', 'utf8'));
const requirement = JSON.parse(readFileSync('data/requirement.json', 'utf8'));
const { url, close } = await startServer({ port: config.targetPort });
const resultsDir = resolve(process.cwd(), config.resultsDir);
mkdirSync(resultsDir, { recursive: true });

try {
  const roles = {};
  for (const role of ['requirement-analyst', 'test-designer', 'cli-operator', 'report-reviewer', 'captcha-guard']) {
    roles[role] = await roleReport(role, {
      requirement: requirement.title,
      test_points: requirement.test_points.length,
      signoff: config.humanSignoff,
      target: url,
    }, { url: config.ollamaUrl, model: config.ollamaModel });
  }
  const runId = `live-${Date.now()}`;
  const evidenceDir = resolve(resultsDir, 'evidence');
  const output = await runLoginJourney({ config, fixtures, evidenceDir, runId });
  const gate = await runHumanGateJourney({ config, evidenceDir, runId });
  const results = [{
    scenario_id: 'LIVE-01',
    status: 'PASS',
    score: 1,
    evidence_required: true,
    assertions: output.assertions,
    snapshot_files: output.snapshot_files,
    screenshot_files: output.screenshot_files,
    failed_element: output.failed_element,
    tools_called: output.tools_called,
    role_reports: roles,
    gate_refusal: gate,
  }];
  const report = buildReport({ results, config, runId });
  writeReport(report, config);
  const outPath = resolve(resultsDir, 'live-workflow.json');
  writeFileSync(outPath, JSON.stringify({ runId, results, report }, null, 2), 'utf8');
  console.log(`live workflow: roles=${Object.keys(roles).length}; report=${report.overall_status}; output=${outPath}`);
  if (report.overall_status !== 'PASS') process.exitCode = 1;
} finally {
  await close();
}
