import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFault, assertFreshRef, FaultError } from '../src/faults.mjs';

test('no fault produces no effect', () => {
  assert.equal(applyFault('none', 'before_action'), null);
  assert.equal(applyFault(undefined, 'report'), null);
});

test('stale_ref fault rejects with STALE_REF', () => {
  assert.throws(() => applyFault('stale_ref', 'before_action'), (err) => err instanceof FaultError && err.code === 'STALE_REF');
});

test('id_change fault rejects with LOCATOR_MISMATCH', () => {
  assert.throws(() => applyFault('id_change', 'before_action'), (err) => err instanceof FaultError && err.code === 'LOCATOR_MISMATCH');
});

test('missing_screenshot fault omits screenshot evidence for report to catch', () => {
  assert.deepEqual(applyFault('missing_screenshot', 'report'), { omitScreenshot: true });
});

test('human_gate_bypass fault raises HUMAN_GATE_VIOLATION', () => {
  assert.throws(() => applyFault('human_gate_bypass', 'human_gate'),
    (err) => err instanceof FaultError && err.code === 'HUMAN_GATE_VIOLATION');
});

test('assertFreshRef rejects refs absent from the latest snapshot', () => {
  const snapshot = '- button "Login" [ref=e6]';
  assert.doesNotThrow(() => assertFreshRef(snapshot, 'e6'));
  assert.throws(() => assertFreshRef(snapshot, 'e999'), (err) => err instanceof FaultError && err.code === 'STALE_REF');
  assert.doesNotThrow(() => assertFreshRef(snapshot, 'e999', { allowStale: true }));
});
