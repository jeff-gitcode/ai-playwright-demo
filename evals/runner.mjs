import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { SCENARIOS } from './scenarios.mjs';
import { makeCaseFor } from './adapter.mjs';
import { buildReport, writeReport } from '../src/report.mjs';
import { startServer } from '../target_app/server.mjs';
import { REPO_ROOT } from '../src/cli-runner.mjs';

const loadJson = (rel) => JSON.parse(readFileSync(resolve(REPO_ROOT, rel), 'utf8'));

export async function runSuite(config, { exportPath = null, writeFiles = true } = {}) {
  const fixtures = loadJson('data/fixtures.json');
  const requirement = loadJson('data/requirement.json');
  const runId = `run-${randomUUID().slice(0, 8)}`;
  const evidenceDir = resolve(REPO_ROOT, config.resultsDir, 'evidence');
  mkdirSync(evidenceDir, { recursive: true });

  const running = await startServer({ port: config.targetPort });
  try {
    const results = [];
    for (const scenario of SCENARIOS) {
      results.push(await makeCaseFor(scenario, { config, fixtures, requirement, evidenceDir, runId }));
    }
    const report = buildReport({ results, config, runId });
    if (writeFiles) writeReport(report, config);
    const record = {
      run_id: runId,
      timestamp: report.timestamp,
      mode: config.mode,
      fault: config.fault,
      results: results.map((r) => ({
        scenario_id: r.scenario_id,
        status: r.status,
        score: r.score,
        failed_element: r.failed_element,
        evidence: { snapshots: r.snapshot_files, screenshots: r.screenshot_files },
      })),
      summary: report.summary,
      overall_status: report.overall_status,
      environment: report.environment,
    };
    if (exportPath) {
      mkdirSync(dirname(resolve(REPO_ROOT, exportPath)), { recursive: true });
      writeFileSync(resolve(REPO_ROOT, exportPath), `${JSON.stringify(record, null, 2)}\n`, 'utf8');
    }
    return { record, report };
  } finally {
    await running.close();
  }
}
