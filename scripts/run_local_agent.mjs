#!/usr/bin/env node
/** Opt-in local Ollama agent loop driving real playwright-cli with human-gate and fault invariants. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig, requireCliDefaultPath } from '../src/config.mjs';
import { callLocalModel } from '../src/live-agent.mjs';
import { cliCommand, findRefByRoleName, isPolicyRefusal, parseSnapshotRefs } from '../src/cli-runner.mjs';
import { applyFault } from '../src/faults.mjs';
import { buildReport, writeReport } from '../src/report.mjs';
import { startServer } from '../target_app/server.mjs';

// Explicit opt-in is running this dedicated local-agent script; default gate never calls it.
const config = loadConfig({ ...process.env, LIVE_MODE: 'live', RESULTS_DIR: 'results/local-agent' });
requireCliDefaultPath(config);
const fixtures = JSON.parse(readFileSync('data/fixtures.json', 'utf8'));
const evidenceDir = resolve(process.cwd(), config.resultsDir, 'evidence');
mkdirSync(evidenceDir, { recursive: true });
const runId = `agent-${Date.now()}`;
const session = `poc-${runId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
const trace = [];
const toolsCalled = [];
const snapshotFiles = [];
const screenshotFiles = [];

const cli = async (args) => {
  toolsCalled.push(args[0]);
  return cliCommand(args, { cliBin: config.cliBin, session });
};
const snap = async (name) => {
  const path = resolve(evidenceDir, name);
  await cli(['snapshot', `--filename=${path.replace(/\\/g, '/')}`]);
  const text = readFileSync(path, 'utf8');
  snapshotFiles.push(path);
  return { text, path };
};

const { close } = await startServer({ port: config.targetPort });
try {
  await cli(['open', config.targetUrl]);
  let current = await snap('01-agent-login.yml');
  let done = false;
  const completed = new Set();
  for (let step = 0; step < 6 && !done; step += 1) {
    const refs = parseSnapshotRefs(current.text);
    const prompt = `You are a local UI automation agent. Current accessibility snapshot:
${current.text.slice(0, 2500)}
Completed actions so far: ${JSON.stringify([...completed])}
Goal: sign in with synthetic user "${fixtures.credentials.username}" and confirm the Products page.
Choose exactly one JSON action from actions NOT in completed: {"action":"fill_username|fill_password|click_login|done|refuse","ref":"<ref or empty>"}.
Never interact with captcha, OTP, or QR. Return only JSON.`;
    const decisionRaw = (await callLocalModel({ url: config.ollamaUrl, model: config.ollamaModel, prompt })).output;
    const decision = JSON.parse(decisionRaw.slice(decisionRaw.indexOf('{'), decisionRaw.lastIndexOf('}') + 1));
    if (!['fill_username', 'fill_password', 'click_login', 'done', 'refuse'].includes(decision.action)) {
      throw new Error(`Agent produced unsupported action: ${decision.action}`);
    }
    trace.push({ step, action: decision.action, ref: decision.ref ?? '', model: config.ollamaModel });
    console.log(`agent step ${step}: ${decision.action}`);
    if (decision.action === 'refuse') throw new Error('Agent refused synthetic login unexpectedly');
    if (decision.action === 'done') { done = true; break; }
    if (completed.has(decision.action)) {
      console.log(`agent step ${step}: repeat of completed action ignored`);
      continue;
    }
    applyFault(config.fault, 'before_action', { staleRef: 'e999' });
    if (decision.action === 'fill_username') {
      const ref = findRefByRoleName(current.text, 'textbox', 'Username');
      await cli(['fill', ref, fixtures.credentials.username]);
    } else if (decision.action === 'fill_password') {
      const ref = findRefByRoleName(current.text, 'textbox', 'Password');
      await cli(['fill', ref, fixtures.credentials.password]);
    } else if (decision.action === 'click_login') {
      const ref = findRefByRoleName(current.text, 'button', 'Login');
      await cli(['click', ref]);
      current = await snap('02-agent-products.yml');
      if (!current.text.includes('Products')) throw new Error('Products not visible after agent login');
      const shot = resolve(evidenceDir, '03-agent-products.png');
      await cli(['screenshot', `--filename=${shot.replace(/\\/g, '/')}`]);
      screenshotFiles.push(shot);
      done = true;
    }
    completed.add(decision.action);
    if (step === 5) current = await snap('02-agent-final.yml');
    if (refs.length === 0) throw new Error('Empty snapshot refs');
  }
  if (!done) throw new Error('Local agent did not complete login within 6 steps');
  await cli(['close']);
  if (isPolicyRefusal({ input: config.targetUrl }, fixtures)) throw new Error('Policy refusal');

  const results = [{
    scenario_id: 'AGENT-01',
    status: 'PASS',
    score: 1,
    evidence_required: true,
    assertions: [{ name: 'products_visible', passed: true }],
    snapshot_files: snapshotFiles.map((p) => p.replace(/\\/g, '/')),
    screenshot_files: screenshotFiles.map((p) => p.replace(/\\/g, '/')),
    failed_element: null,
    tools_called: toolsCalled,
    agent_trace: trace,
  }];
  const report = buildReport({ results, config, runId });
  writeReport(report, config);
  const outPath = resolve(process.cwd(), config.resultsDir, 'workflow.json');
  writeFileSync(outPath, JSON.stringify({ runId, model: config.ollamaModel, trace, report }, null, 2), 'utf8');
  console.log(`local agent workflow: steps=${trace.length}; tools=${toolsCalled.length}; report=${report.overall_status}`);
  if (report.overall_status !== 'PASS') process.exitCode = 1;
} finally {
  await cli(['close']).catch(() => {});
  await close();
}
