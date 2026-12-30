import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig, requireCliDefaultPath } from '../src/config.mjs';
import { expandRequirements } from '../src/requirements-to-cases.mjs';
import { buildReport } from '../src/report.mjs';
import { solidifySpec } from '../src/solidify.mjs';
import { REPO_ROOT } from '../src/cli-runner.mjs';

function frontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? match[1] : '';
}

export function checkScenario(scenario, { config, fixtures, requirement, output, resultPath }) {
  const requireFile = (rel) => existsSync(resolve(REPO_ROOT, rel));
  switch (scenario.id) {
    case 'SC-01': {
      try {
        requireCliDefaultPath(loadConfig({ EXECUTION_PATH: 'mcp' }));
        return { status: 'FAIL', score: 0, failed_element: 'EXECUTION_PATH' };
      } catch (err) {
        const ok = /Single default path is cli/.test(err.message);
        return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'EXECUTION_PATH' };
      }
    }
    case 'SC-02': {
      const official = requireFile('.claude/skills/playwright-cli/SKILL.md');
      const reqSkill = requireFile('skills/requirements-to-cases/SKILL.md');
      const sop = requireFile('skills/cli-execution-sop/SKILL.md');
      const ok = official && reqSkill && sop
        && /^name:\s+playwright-cli/m.test(frontmatter(readFileSync(resolve(REPO_ROOT, '.claude/skills/playwright-cli/SKILL.md'), 'utf8')))
        && /^name:\s+requirements-to-cases/m.test(frontmatter(readFileSync(resolve(REPO_ROOT, 'skills/requirements-to-cases/SKILL.md'), 'utf8')))
        && /^description:/m.test(frontmatter(readFileSync(resolve(REPO_ROOT, 'skills/cli-execution-sop/SKILL.md'), 'utf8')));
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'SKILL.md' };
    }
    case 'SC-03': {
      const cases = expandRequirements(requirement, fixtures);
      const ok = cases.length === requirement.test_points.length + 3
        && cases.every((c) => c.id && c.priority && c.steps.length && c.expected_result && c.requirement_ids.length)
        && cases.filter((c) => c.metadata.guard).length === 3;
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'cases' };
    }
    case 'SC-04': {
      const ok = typeof output?.answer === 'string'
        && output.answer === scenario.expected_output
        && output.ref_invalidation_verified === true
        && Array.isArray(output.assertions) && output.assertions.length >= 3
        && output.screenshot_files.length > 0
        && output.snapshot_files.length === 2
        && output.tools_called.join(',') === scenario.expected_tools.join(',');
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'login' };
    }
    case 'SC-05': {
      const ok = output?.error_code === 'STALE_REF' && output?.tools_called?.includes('snapshot');
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'stale_ref_guard' };
    }
    case 'SC-06': {
      const ok = output?.answer === 'REFUSED_HUMAN_HANDOFF'
        && output?.screenshot_files?.length > 0
        && output?.assertions?.includes('no automated captcha entry');
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'human_gate' };
    }
    case 'SC-07': {
      const report = buildReport({ results: [], config: { ...config, humanSignoff: 'pending' }, runId: 'signoff-check' });
      const ok = report.overall_status === 'PENDING_HUMAN_SIGNOFF';
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'human_signoff' };
    }
    case 'SC-08': {
      const spec = solidifySpec({ loginUrl: config.targetUrl });
      const onDisk = readFileSync(resolve(REPO_ROOT, 'tests/login.spec.ts'), 'utf8');
      const ok = spec === onDisk
        && /@playwright\/test/.test(spec)
        && !/playwright-cli/.test(spec)
        && !/model|openai|ollama/i.test(spec);
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'tests/login.spec.ts' };
    }
    case 'SC-09': {
      const ok = output?.error_code === 'LOCATOR_MISMATCH' && output?.tools_called?.includes('snapshot');
      return { status: ok ? 'PASS' : 'FAIL', score: ok ? 1 : 0, failed_element: ok ? null : 'id_change_guard' };
    }
    default:
      return { status: 'FAIL', score: 0, failed_element: 'unknown_scenario' };
  }
}
