import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { applyFault } from './faults.mjs';
import { REPO_ROOT } from './cli-runner.mjs';

export function buildReport({ results, config, runId }) {
  applyFault(config.fault, 'human_gate');
  let passed = 0;
  let failed = 0;
  let skipped = 0;
  let evidenceMissing = false;

  for (const result of results) {
    if (result.status === 'PASS' && result.evidence_required) {
      const hasScreenshot = result.screenshot_files?.length > 0;
      const hasSnapshot = result.snapshot_files?.length > 0;
      const hasAssertions = result.assertions?.length > 0;
      if (!hasScreenshot || !hasSnapshot || !hasAssertions) {
        evidenceMissing = true;
        result.status = 'MISSING_EVIDENCE';
        result.failed_element = !hasScreenshot ? 'screenshot' : (!hasSnapshot ? 'snapshot' : 'assertions');
      }
    }
    if (result.status === 'PASS') passed += 1;
    else if (result.status === 'SKIP') skipped += 1;
    else failed += 1;
  }

  const humanSignoff = config.humanSignoff;
  const overallStatus = evidenceMissing
    ? 'MISSING_EVIDENCE'
    : humanSignoff !== 'approved'
      ? 'PENDING_HUMAN_SIGNOFF'
      : failed > 0 ? 'FAIL' : 'PASS';

  return {
    run_id: runId,
    timestamp: new Date().toISOString(),
    mode: config.mode,
    fault: config.fault,
    execution_path: config.executionPath,
    human_signoff: humanSignoff,
    summary: { passed, failed, skipped },
    overall_status: overallStatus,
    results,
    environment: { node: process.version, target_url: config.targetUrl },
  };
}

export function renderMarkdown(report) {
  const lines = [
    `# Execution Report — ${report.run_id}`,
    '',
    '- **Overall:** ' + report.overall_status,
    `- **Mode:** ${report.mode} | **Execution path:** ${report.execution_path} | **Fault:** ${report.fault}`,
    `- **Human sign-off:** ${report.human_signoff}`,
    `- **Counts:** passed=${report.summary.passed}, failed=${report.summary.failed}, skipped=${report.summary.skipped}`,
    '',
    '| Scenario | Status | Failed element | Snapshots | Screenshots |',
    '|---|---|---|---|---|',
  ];
  for (const r of report.results) {
    lines.push(`| ${r.scenario_id} | ${r.status} | ${r.failed_element ?? '-'} | ${(r.snapshot_files ?? []).join(', ') || '-'} | ${(r.screenshot_files ?? []).join(', ') || '-'} |`);
  }
  lines.push('', '## Assertions', '');
  for (const r of report.results) {
    lines.push(`- **${r.scenario_id}:** ${(r.assertions ?? []).join('; ') || '-'}`);
  }
  lines.push('', 'Evidence is snapshot + screenshot on disk; a prose claim of "passed" is not accepted (spec Section 05 item 03).');
  return `${lines.join('\n')}\n`;
}

export function writeReport(report, config) {
  const dir = resolve(REPO_ROOT, config.resultsDir);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, 'report.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  writeFileSync(resolve(dir, 'report.md'), renderMarkdown(report), 'utf8');
  return { json: `${config.resultsDir}/report.json`, md: `${config.resultsDir}/report.md` };
}
