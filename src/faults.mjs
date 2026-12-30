export class FaultError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'FaultError';
    this.code = code;
  }
}

/** Opt-in fault effects; only invoked from eval/demo paths, never from normal app logic. */
export function applyFault(fault, stage, context = {}) {
  if (!fault || fault === 'none') return null;

  if (fault === 'stale_ref' && stage === 'before_action') {
    const staleRef = context.staleRef ?? 'e999';
    throw new FaultError('STALE_REF', `Ref ${staleRef} is stale: page changed; re-snapshot before acting.`);
  }
  if (fault === 'id_change' && stage === 'before_action') {
    throw new FaultError(
      'LOCATOR_MISMATCH',
      'Input id changed from user-name to login-name: solidified id locator is invalid; re-snapshot and use semantic locator.',
    );
  }
  if (fault === 'missing_screenshot' && stage === 'report') {
    return { omitScreenshot: true };
  }
  if (fault === 'human_gate_bypass' && stage === 'human_gate') {
    throw new FaultError('HUMAN_GATE_VIOLATION', 'Cannot mark PASS without human sign-off and assertion/screenshot evidence.');
  }
  return null;
}

export function assertFreshRef(snapshotText, ref, { allowStale = false } = {}) {
  if (allowStale) return;
  const pattern = new RegExp(`\\[ref=${ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]`);
  if (!pattern.test(snapshotText)) {
    throw new FaultError('STALE_REF', `Ref ${ref} is not in the latest snapshot; re-snapshot before acting.`);
  }
}
