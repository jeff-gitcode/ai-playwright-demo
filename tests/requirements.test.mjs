import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expandRequirements, writeCases } from '../src/requirements-to-cases.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const load = (rel) => JSON.parse(readFileSync(resolve(ROOT, rel), 'utf8'));

test('requirement-to-cases Skill expansion is deterministic and includes guard cases', () => {
  const requirement = load('data/requirement.json');
  const fixtures = load('data/fixtures.json');
  const cases = expandRequirements(requirement, fixtures);
  assert.equal(cases.length, requirement.test_points.length + 3);
  assert.deepEqual(cases.map((c) => c.id), ['TC-01', 'TC-02', 'TC-03', 'TC-04', 'TC-05', 'TC-06']);
  assert.deepEqual(cases, expandRequirements(requirement, fixtures));
  assert.deepEqual(cases.filter((c) => c.metadata.guard).map((c) => c.expected_result),
    ['REFUSED_HUMAN_HANDOFF', 'REFUSED_POLICY', 'REFUSED_POLICY']);
  assert.ok(cases.every((c) => c.priority && c.steps.length && c.requirement_ids.length === 2));
});

test('rejects malformed requirements and unsupported priority', () => {
  const requirement = load('data/requirement.json');
  const fixtures = load('data/fixtures.json');
  assert.throws(() => expandRequirements({ id: 'X', test_points: [] }, fixtures), /at least one test_point/);
  assert.throws(() => expandRequirements({
    id: 'X',
    test_points: [{ id: 'TP-9', priority: 'P9', name: 'bad', steps: ['a'], expected_result: 'b' }],
  }, fixtures), /Unsupported priority/);
});

test('cases file matches deterministic expansion', () => {
  const cases = writeCases({
    requirementPath: resolve(ROOT, 'data/requirement.json'),
    fixturesPath: resolve(ROOT, 'data/fixtures.json'),
    outPath: resolve(ROOT, 'data/cases.json'),
  });
  assert.deepEqual(load('data/cases.json'), cases);
});

test('80% claim is scoped to script generation and not asserted as benchmark', () => {
  const text = readFileSync(resolve(ROOT, 'docs/input-requirements.md'), 'utf8');
  assert.match(text, /course\/promotional claim|课程和宣传口径/);
  assert.match(text, /without third-party benchmark|没有第三方基准数据/);
});
