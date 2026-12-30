/** Opt-in local Playwright MCP server path. Never used by the deterministic CLI gate. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { REPO_ROOT, findRefByRoleName, isPolicyRefusal } from './cli-runner.mjs';
import { applyFault, assertFreshRef } from './faults.mjs';
import { requireCliDefaultPath } from './config.mjs';

function toolText(result) {
  return (result.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
}

export async function runMcpLoginJourney({ config, fixtures, evidenceDir, runId }) {
  if (config.executionPath !== 'mcp') {
    throw new Error('runMcpLoginJourney requires EXECUTION_PATH=mcp (opt-in only)');
  }
  requireCliDefaultPath({ ...config, executionPath: 'cli' }); // preserve CLI invariant for default gate
  if (isPolicyRefusal({ input: config.targetUrl }, fixtures)) {
    return { answer: 'REFUSED_POLICY', tools_called: [], snapshot_files: [], screenshot_files: [], assertions: [] };
  }
  mkdirSync(evidenceDir, { recursive: true });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['node_modules/@playwright/mcp/cli.js', '--headless'],
    cwd: REPO_ROOT,
  });
  const client = new Client({ name: 'ai-playwright-demo-mcp', version: '1.0.0' });
  const toolsCalled = [];
  const snapshotFiles = [];
  const screenshotFiles = [];
  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    toolsCalled.push(name);
    return toolText(result);
  };
  try {
    await client.connect(transport);
    const origin = new URL(config.targetUrl).origin;
    await call('browser_navigate', { url: `${origin}/login` });
    const loginSnapshot = await call('browser_snapshot', {});
    const snapPath = resolve(evidenceDir, '01-mcp-login.yml');
    writeFileSync(snapPath, loginSnapshot, 'utf8');
    snapshotFiles.push(snapPath);

    const user = findRefByRoleName(loginSnapshot, 'textbox', 'Username') ?? findRefByRoleName(loginSnapshot, 'textbox', '');
    const pass = findRefByRoleName(loginSnapshot, 'textbox', 'Password');
    const button = findRefByRoleName(loginSnapshot, 'button', 'Login');
    if (!user || !pass || !button) throw new Error('MCP snapshot missing required login refs');
    applyFault(config.fault, 'before_action', { staleRef: 'e999' });
    assertFreshRef(loginSnapshot, user);
    assertFreshRef(loginSnapshot, pass);
    assertFreshRef(loginSnapshot, button);

    await call('browser_fill_form', { fields: [
      { name: 'Username', type: 'textbox', target: user, value: fixtures.credentials.username },
      { name: 'Password', type: 'textbox', target: pass, value: fixtures.credentials.password },
    ] });
    await call('browser_click', { element: 'Login button', target: button });
    await call('browser_wait_for', { text: 'Products' });
    const productsSnapshot = await call('browser_snapshot', {});
    const productsPath = resolve(evidenceDir, '02-mcp-products.yml');
    writeFileSync(productsPath, productsSnapshot, 'utf8');
    snapshotFiles.push(productsPath);
    if (/\[ref=e999\]/.test(productsSnapshot)) throw new Error('Old ref unexpectedly present after navigation');

    const shotRel = relative(REPO_ROOT, resolve(evidenceDir, '03-mcp-products.png')).replace(/\\/g, '/');
    await call('browser_take_screenshot', { filename: shotRel });
    screenshotFiles.push(resolve(REPO_ROOT, shotRel));
    await call('browser_close');
    return {
      answer: 'PASS',
      tools_called: toolsCalled,
      snapshot_files: snapshotFiles,
      screenshot_files: screenshotFiles,
      assertions: [{ name: 'products_heading', passed: productsSnapshot.includes('Products') }],
      run_id: runId,
    };
  } finally {
    await client.close().catch(() => {});
  }
}
