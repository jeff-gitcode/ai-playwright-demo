export function compareRecords(baseline, candidate, tolerance = 0.05) {
  const regressions = [];
  const baseById = new Map((baseline.results ?? []).map((r) => [r.scenario_id, r]));
  const candById = new Map((candidate.results ?? []).map((r) => [r.scenario_id, r]));

  for (const [id, base] of baseById) {
    const cand = candById.get(id);
    if (!cand) {
      regressions.push({ scenario_id: id, reason: 'missing_scenario', baseline: base.status });
      continue;
    }
    if (base.status === 'PASS' && cand.status !== 'PASS') {
      regressions.push({ scenario_id: id, reason: 'pass_to_fail', baseline: base.status, candidate: cand.status });
      continue;
    }
    if (typeof base.score === 'number' && typeof cand.score === 'number'
        && base.score - cand.score > tolerance) {
      regressions.push({ scenario_id: id, reason: 'score_drop', baseline: base.score, candidate: cand.score, tolerance });
    }
  }
  return regressions;
}
