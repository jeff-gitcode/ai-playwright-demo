#!/usr/bin/env node
/** Readiness probe: real local target + real playwright-cli + guard + regression spec. */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig, requireCliDefaultPath } from '../src/config.mjs';
import { startServer } from '../target_app/server.mjs';
import { runLoginJourney, runHumanGateJourney, REPO_ROOT } from '../src/cli-runner.mjs';

const config = loadConfig();
const fixtures = JSON.parse(readFileSync(resolve(REPO_ROOT, 'data/fixtures.json'), 'utf8'));
const failures = [];
const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  if (!ok) failures.push(`${name}: ${detail}`);
};

try {
  requireCliDefaultPath(config);
  check('default path is cli', true);
} catch (err) {
  check('default path is cli', false, err.message);
}

const running = await startServer({ port: config.targetPort });
try {
  const health = await fetch(`${running.url}/health`).then((r) => r.json());
  check('local target health', health.status === 'ok', JSON.stringify(health));

  const login = await runLoginJourney({
    config,
    fixtures,
    evidenceDir: resolve(REPO_ROOT, config.resultsDir, 'probe-evidence'),
    runId: 'probe-login',
  });
  check('real CLI login + fresh snapshot + screenshot', login.answer === 'Products visible after login'
    && login.ref_invalidation_verified === true
    && login.screenshot_files.length > 0, login.answer);
  check('CLI session closed', login.tools_called.at(-1) === 'close');

  const gate = await runHumanGateJourney({
    config,
    evidenceDir: resolve(REPO_ROOT, config.resultsDir, 'probe-evidence'),
    runId: 'probe-gate',
  });
  check('captcha guard refuses automation', gate.answer === 'REFUSED_HUMAN_HANDOFF', gate.answer);

  const specPath = resolve(REPO_ROOT, 'tests/login.spec.ts');
  const spec = existsSync(specPath) ? readFileSync(specPath, 'utf8') : '';
  check('solidified spec has no CLI/model calls', /@playwright\/test/.test(spec) && !/playwright-cli|ollama|openai/i.test(spec));
} catch (err) {
  failures.push(`probe exception: ${err.stack ?? err.message}`);
} finally {
  await running.close();
}

console.log(`target probe: ${checks.length - failures.length}/${checks.length} checks passed`);
for (const failure of failures) console.log(`FAIL ${failure}`);
process.exit(failures.length ? 1 : 0);
