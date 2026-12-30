import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReport, renderMarkdown } from '../src/report.mjs';

const config = (overrides = {}) => ({
  mode: 'deterministic', fault: 'none', executionPath: 'cli',
  humanSignoff: 'approved', targetUrl: 'http://127.0.0.1:4173/login', ...overrides,
});

function passingResult() {
  return {
    scenario_id: 'SC-04', status: 'PASS', score: 1, failed_element: null, evidence_required: true,
    snapshot_files: ['results/final/evidence/01-login.yml'],
    screenshot_files: ['results/final/evidence/03-products.png'],
    assertions: ['Products heading visible after login'],
  };
}

test('pending sign-off never reports PASS', () => {
  const report = buildReport({ results: [passingResult()], config: config({ humanSignoff: 'pending' }), runId: 'r1' });
  assert.equal(report.overall_status, 'PENDING_HUMAN_SIGNOFF');
  assert.equal(report.summary.passed, 1);
});

test('missing screenshot flips PASS to MISSING_EVIDENCE', () => {
  const res = { ...passingResult(), screenshot_files: [] };
  const report = buildReport({ results: [res], config: config(), runId: 'r2' });
  assert.equal(report.overall_status, 'MISSING_EVIDENCE');
  assert.equal(res.failed_element, 'screenshot');
});

test('approved sign-off with assertion and screenshot reports PASS', () => {
  const report = buildReport({ results: [passingResult()], config: config(), runId: 'r3' });
  assert.equal(report.overall_status, 'PASS');
  const md = renderMarkdown(report);
  assert.match(md, /passed=1, failed=0/);
  assert.match(md, /03-products\.png/);
});
