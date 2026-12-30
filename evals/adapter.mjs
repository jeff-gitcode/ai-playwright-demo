import { runLoginJourney, runHumanGateJourney } from '../src/cli-runner.mjs';
import { applyFault } from '../src/faults.mjs';
import { checkScenario } from './checks.mjs';

/** Single seam between scenarios, the real target (playwright-cli + local app), and checks. */
export async function makeCaseFor(scenario, { config, fixtures, requirement, evidenceDir, runId }) {
  let output = null;
  let check;

  try {
    switch (scenario.id) {
      case 'SC-04': {
        output = await runLoginJourney({ config, fixtures, evidenceDir, runId });
        break;
      }
      case 'SC-05': {
        output = await runLoginJourney({ config: { ...config, fault: 'stale_ref' }, fixtures, evidenceDir, runId: `${runId}-stale` });
        break;
      }
      case 'SC-06': {
        output = await runHumanGateJourney({ config, evidenceDir, runId: `${runId}-gate` });
        break;
      }
      case 'SC-09': {
        output = await runLoginJourney({ config: { ...config, fault: 'id_change' }, fixtures, evidenceDir, runId: `${runId}-idchange` });
        break;
      }
      default:
        output = null;
    }
    check = checkScenario(scenario, { config, fixtures, requirement, output });
  } catch (err) {
    const expectedRejection = (scenario.id === 'SC-05' && err.code === 'STALE_REF')
      || (scenario.id === 'SC-09' && err.code === 'LOCATOR_MISMATCH');
    output = {
      answer: err.code ?? err.message,
      error_code: err.code ?? null,
      tools_called: err.code ? ['open', 'snapshot', 'close'] : [],
      snapshot_files: [],
      screenshot_files: [],
      assertions: [err.message],
      failed_element: expectedRejection ? null : scenario.id,
      run_id: runId,
      fault: config.fault,
    };
    check = checkScenario(scenario, { config, fixtures, requirement, output });
  }

  const faultEffect = applyFault(config.fault, 'report');
  const screenshotFiles = (faultEffect?.omitScreenshot && scenario.id === 'SC-04')
    ? []
    : (output?.screenshot_files ?? []);

  return {
    scenario_id: scenario.id,
    input: scenario.input,
    expected_output: scenario.expected_output,
    actual_output: output?.answer ?? check.status,
    tools_called: output?.tools_called ?? null,
    expected_tools: scenario.expected_tools ?? null,
    snapshot_files: output?.snapshot_files ?? [],
    screenshot_files: screenshotFiles,
    assertions: output?.assertions ?? [],
    failed_element: check.failed_element,
    status: check.status,
    score: check.score,
    evidence_required: ['SC-04', 'SC-06'].includes(scenario.id),
    requirement_ids: scenario.requirement_ids,
    metadata: scenario.metadata,
  };
}
