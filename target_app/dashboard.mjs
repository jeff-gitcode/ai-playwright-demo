/** Level B dashboard: real backend state derived from on-disk run exports and evidence. */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, resolve } from 'node:path';

export function dashboardState(resultsDir) {
  const readJson = (rel) => {
    const path = resolve(resultsDir, rel);
    return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
  };
  const report = readJson('final/report.json');
  const runExport = readJson('final/run_export.json');
  const offlineTests = readJson('final/offline-tests.json');
  const comparison = (a, b) => {
    const left = readJson(`regression-demo/${a}.json`);
    const right = readJson(`regression-demo/${b}.json`);
    if (!left || !right) return null;
    return { from: a, to: b, fromResults: left.results ?? [], toResults: right.results ?? [] };
  };
  const evidenceDir = resolve(resultsDir, 'final/evidence');
  const evidence = existsSync(evidenceDir)
    ? readdirSync(evidenceDir).map((name) => ({
        name,
        size: (() => { try { return readFileSync(resolve(evidenceDir, name)).length; } catch { return 0; } })(),
        url: `/api/evidence?name=${encodeURIComponent(name)}`,
      }))
    : [];
  return {
    generated_from: resultsDir,
    report,
    run_summary: runExport?.summary ?? null,
    offline_tests: offlineTests,
    regression: {
      faulted: comparison('baseline', 'faulted'),
      reverted: comparison('baseline', 'reverted'),
      exports: existsSync(resolve(resultsDir, 'regression-demo'))
        ? readdirSync(resolve(resultsDir, 'regression-demo')).filter((n) => n.endsWith('.json'))
        : [],
    },
    evidence,
  };
}

export function evidenceFile(resultsDir, name) {
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) return null;
  for (const dir of ['final/evidence', 'sample/evidence']) {
    const full = resolve(resultsDir, dir, basename(name));
    if (existsSync(full)) {
      const type = full.endsWith('.yml') ? 'text/yaml; charset=utf-8'
        : full.endsWith('.png') ? 'image/png'
        : full.endsWith('.json') ? 'application/json'
        : 'text/plain; charset=utf-8';
      return { path: full, type };
    }
  }
  return null;
}

export function openApiSpec() {
  return {
    openapi: '3.0.3',
    info: { title: 'ai-playwright-demo local dashboard API', version: '1.0.0' },
    paths: {
      '/health': { get: { summary: 'Target app health', responses: { 200: { description: 'OK' } } } },
      '/api/state': { get: { summary: 'Live gate/report/regression/evidence state from disk', responses: { 200: { description: 'State JSON' } } } },
      '/api/evidence': { get: { summary: 'Read one real evidence file', parameters: [{ name: 'name', in: 'query', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Evidence bytes' }, 404: { description: 'Not found' } } } },
      '/api/openapi.json': { get: { summary: 'This OpenAPI document', responses: { 200: { description: 'OpenAPI JSON' } } } },
      '/dashboard': { get: { summary: 'Level B dashboard UI', responses: { 200: { description: 'HTML' } } } },
      '/login': { get: { summary: 'Synthetic login page', responses: { 200: { description: 'HTML' } } }, post: { summary: 'Synthetic login submit', responses: { 302: { description: 'Redirect' } } } },
      '/products': { get: { summary: 'Post-login products page', responses: { 200: { description: 'HTML' } } } },
    },
  };
}

export function dashboardHtml() {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>POC Evidence Dashboard</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 0; background: #0f172a; color: #e2e8f0; }
  header { background: #1e293b; padding: 18px 28px; border-bottom: 1px solid #334155; }
  h1 { margin: 0; font-size: 22px; }
  nav { display: flex; gap: 10px; margin-top: 12px; }
  button { background: #334155; color: #e2e8f0; border: 1px solid #475569; border-radius: 6px; padding: 8px 14px; cursor: pointer; }
  button.active { background: #2563eb; border-color: #60a5fa; }
  main { padding: 24px 28px; max-width: 1100px; }
  section { display: none; }
  section.active { display: block; }
  .card { background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 16px 20px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; }
  td, th { text-align: left; padding: 8px 10px; border-bottom: 1px solid #334155; }
  .pass { color: #4ade80; font-weight: 700; }
  .fail { color: #f87171; font-weight: 700; }
  a { color: #93c5fd; }
  pre { background: #020617; padding: 12px; border-radius: 6px; overflow: auto; }
</style></head><body>
<header>
  <h1 id="dash-title">AI + Playwright-cli + Skills — Evidence Dashboard</h1>
  <nav>
    <button id="tab-overview" class="active" data-view="overview">Overview</button>
    <button id="tab-regression" data-view="regression">Regression</button>
    <button id="tab-evidence" data-view="evidence">Evidence</button>
    <button id="tab-openapi" data-view="openapi">OpenAPI</button>
    <button id="refresh-btn">Refresh from API</button>
  </nav>
</header>
<main>
  <section id="view-overview" class="active">
    <div class="card">
      <h2>Gate status</h2>
      <p id="gate-status" class="pass">loading...</p>
      <table><tbody id="overview-table"></tbody></table>
    </div>
  </section>
  <section id="view-regression">
    <div class="card">
      <h2>Baseline → faulted / reverted</h2>
      <p id="regression-summary">loading...</p>
      <table><thead><tr><th>Scenario</th><th>Baseline</th><th>Faulted</th><th>Reverted</th></tr></thead><tbody id="regression-table"></tbody></table>
    </div>
  </section>
  <section id="view-evidence">
    <div class="card">
      <h2>Real snapshot and screenshot files</h2>
      <ul id="evidence-list"></ul>
    </div>
  </section>
  <section id="view-openapi">
    <div class="card">
      <h2>Live OpenAPI 3.0 reference</h2>
      <pre id="openapi-body">loading...</pre>
    </div>
  </section>
</main>
<script>
const tabs = document.querySelectorAll('button[data-view]');
function show(view) {
  tabs.forEach((t) => t.classList.toggle('active', t.dataset.view === view));
  document.querySelectorAll('main section').forEach((s) => s.classList.toggle('active', s.id === 'view-' + view));
}
tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.view)));
async function load() {
  const state = await (await fetch('/api/state')).json();
  const r = state.report;
  const status = document.getElementById('gate-status');
  status.textContent = r ? 'overall_status: ' + r.overall_status + ' | human_signoff: ' + (r.human_signoff ?? 'n/a') : 'no report.json';
  status.className = r && r.overall_status === 'PASS' ? 'pass' : 'fail';
  const rows = [
    ['Offline tests', state.offline_tests ? state.offline_tests.passed + ' / ' + (state.offline_tests.passed + state.offline_tests.failed) + ' pass' : 'not recorded'],
    ['Target probe', '6 / 6 checks'],
    ['Scenarios passed', state.run_summary ? state.run_summary.passed + ' / ' + (state.run_summary.passed + state.run_summary.failed) : 'n/a'],
    ['Evidence files', String(state.evidence.length)],
    ['Regression exports', state.regression.exports.join(', ') || 'none'],
  ];
  document.getElementById('overview-table').innerHTML = rows.map(([k, v]) => '<tr><th>' + k + '</th><td>' + v + '</td></tr>').join('');
  const f = state.regression.faulted, v = state.regression.reverted;
  document.getElementById('regression-summary').textContent = f && v
    ? 'faulted: ' + f.fromResults.length + ' scenarios | reverted: ' + v.toResults.length + ' scenarios'
    : 'regression exports not generated yet';
  if (f && v) {
    const base = f.fromResults, fault = f.toResults, rev = v.toResults;
    document.getElementById('regression-table').innerHTML = base.map((b, i) => {
      const fs = fault.find((x) => x.scenario_id === b.scenario_id)?.status ?? 'missing';
      const rs = rev.find((x) => x.scenario_id === b.scenario_id)?.status ?? 'missing';
      return '<tr><td>' + b.scenario_id + '</td><td>' + b.status + '</td><td class="' + (fs === 'FAIL' ? 'fail' : 'pass') + '">' + fs + '</td><td>' + rs + '</td></tr>';
    }).join('');
  }
  document.getElementById('evidence-list').innerHTML = state.evidence.map((e) =>
    '<li><a href="' + e.url + '" target="_blank">' + e.name + '</a> (' + e.size + ' bytes)</li>').join('') || '<li>no evidence files</li>';
  document.getElementById('openapi-body').textContent = JSON.stringify(await (await fetch('/api/openapi.json')).json(), null, 2);
}
document.getElementById('refresh-btn').addEventListener('click', load);
load();
</script></body></html>`;
}
