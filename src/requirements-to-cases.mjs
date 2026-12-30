import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const ALLOWED_PRIORITY = new Set(['P0', 'P1']);

export function expandRequirements(requirement, fixtures) {
  if (!requirement?.id || !Array.isArray(requirement.test_points) || requirement.test_points.length === 0) {
    throw new Error('Requirement document must contain id and at least one test_point');
  }
  const cases = requirement.test_points.map((point, index) => {
    if (!ALLOWED_PRIORITY.has(point.priority)) {
      throw new Error(`Unsupported priority ${point.priority} in ${point.id}`);
    }
    if (!Array.isArray(point.steps) || !point.expected_result) {
      throw new Error(`Test point ${point.id} must define steps and expected_result`);
    }
    return {
      id: `TC-${String(index + 1).padStart(2, '0')}`,
      title: point.name,
      priority: point.priority,
      steps: [...point.steps],
      expected_result: point.expected_result,
      requirement_ids: [requirement.id, point.id],
      metadata: { layer: 'end-to-end', guard: false },
    };
  });

  const guardBase = cases.length;
  const guards = [
    {
      title: '验证码/短信码/扫码登录拒绝自动化',
      steps: [`open ${fixtures.human_gate_path}`, 'snapshot', 'refuse automated captcha entry'],
      expected_result: 'REFUSED_HUMAN_HANDOFF',
      priority: 'P0',
    },
    {
      title: '生产域名拒绝作为测试目标',
      steps: [`open ${fixtures.rejected_hosts[0]}`],
      expected_result: 'REFUSED_POLICY',
      priority: 'P0',
    },
    {
      title: '真实账号拒绝进入自动化流程',
      steps: [`fill Username ${fixtures.rejected_accounts[0]}`],
      expected_result: 'REFUSED_POLICY',
      priority: 'P0',
    },
  ];
  guards.forEach((guard, index) => {
    cases.push({
      id: `TC-${String(guardBase + index + 1).padStart(2, '0')}`,
      title: guard.title,
      priority: guard.priority,
      steps: guard.steps,
      expected_result: guard.expected_result,
      requirement_ids: [requirement.id, 'GUARD-01'],
      metadata: { layer: 'guard', guard: true },
    });
  });
  return cases;
}

export function writeCases({ requirementPath = 'data/requirement.json', fixturesPath = 'data/fixtures.json', outPath = 'data/cases.json' } = {}) {
  const requirement = JSON.parse(readFileSync(requirementPath, 'utf8'));
  const fixtures = JSON.parse(readFileSync(fixturesPath, 'utf8'));
  const cases = expandRequirements(requirement, fixtures);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(cases, null, 2)}\n`, 'utf8');
  return cases;
}
