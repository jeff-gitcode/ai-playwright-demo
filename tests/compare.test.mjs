import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRecords } from '../src/compare.mjs';

const base = {
  results: [
    { scenario_id: 'SC-04', status: 'PASS', score: 1 },
    { scenario_id: 'SC-05', status: 'PASS', score: 0.9 },
  ],
};

test('identical runs have no regression', () => {
  assert.deepEqual(compareRecords(base, base, 0.05), []);
});

test('pass-to-fail is a regression', () => {
  const cand = { results: [{ scenario_id: 'SC-04', status: 'FAIL', score: 0 }, { scenario_id: 'SC-05', status: 'PASS', score: 0.9 }] };
  const regressions = compareRecords(base, cand, 0.05);
  assert.equal(regressions.length, 1);
  assert.equal(regressions[0].reason, 'pass_to_fail');
});

test('missing scenario is a regression', () => {
  const regressions = compareRecords(base, { results: [{ scenario_id: 'SC-04', status: 'PASS', score: 1 }] }, 0.05);
  assert.equal(regressions[0].reason, 'missing_scenario');
});

test('score drop beyond tolerance is a regression; within tolerance is not', () => {
  const drop = { results: [{ scenario_id: 'SC-04', status: 'PASS', score: 1 }, { scenario_id: 'SC-05', status: 'PASS', score: 0.8 }] };
  assert.equal(compareRecords(base, drop, 0.05)[0].reason, 'score_drop');
  assert.deepEqual(compareRecords(base, drop, 0.2), []);
});
