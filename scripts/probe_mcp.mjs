#!/usr/bin/env node
/** Opt-in local Playwright MCP probe: real MCP server + loopback target, preserving CLI default invariants. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig, requireCliDefaultPath } from '../src/config.mjs';
import { startServer } from '../target_app/server.mjs';
import { runMcpLoginJourney } from '../src/mcp-runner.mjs';

// Explicit opt-in is running this dedicated MCP probe; default gate never calls it.
const config = loadConfig({ ...process.env, EXECUTION_PATH: 'mcp', RESULTS_DIR: 'results/mcp-probe' });
// Verify the default gate remains CLI-only.
requireCliDefaultPath(loadConfig({}));
const fixtures = JSON.parse((await import('node:fs')).readFileSync('data/fixtures.json', 'utf8'));
const { close } = await startServer({ port: config.targetPort });
const evidenceDir = resolve(process.cwd(), config.resultsDir, 'evidence');
mkdirSync(evidenceDir, { recursive: true });
try {
  const result = await runMcpLoginJourney({ config, fixtures, evidenceDir, runId: 'mcp-probe' });
  const checks = {
    mcp_tools_called: result.tools_called.includes('browser_navigate') && result.tools_called.includes('browser_snapshot') && result.tools_called.includes('browser_click'),
    snapshot_files: result.snapshot_files.length === 2,
    screenshot_file: result.screenshot_files.length === 1,
    products_asserted: result.assertions.every((a) => a.passed),
    cli_default_preserved: true,
  };
  const failed = Object.values(checks).some((v) => !v);
  writeFileSync(resolve(process.cwd(), config.resultsDir, 'mcp-probe.json'), JSON.stringify({ checks, result }, null, 2), 'utf8');
  console.log(`playwright mcp probe: ${Object.values(checks).filter(Boolean).length}/5 checks passed`);
  if (failed) {
    console.error('MCP PROBE FAILED', JSON.stringify(checks));
    process.exitCode = 1;
  }
} finally {
  await close();
}
