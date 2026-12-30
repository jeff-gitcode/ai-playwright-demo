import { spawn } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { resolve, dirname, relative, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireCliDefaultPath } from './config.mjs';
import { applyFault, assertFreshRef, FaultError } from './faults.mjs';

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function resolveCliExecution(cliBin) {
  if (cliBin === 'playwright-cli') {
    const localEntry = resolve(REPO_ROOT, 'node_modules', '@playwright', 'cli', 'playwright-cli.js');
    if (existsSync(localEntry)) {
      return { command: process.execPath, prefix: [localEntry], shell: false };
    }
    if (process.platform === 'win32') {
      for (const dir of (process.env.PATH ?? '').split(';')) {
        const jsEntry = join(dir, 'node_modules', '@playwright', 'cli', 'playwright-cli.js');
        if (existsSync(jsEntry)) {
          return { command: process.execPath, prefix: [jsEntry], shell: false };
        }
      }
      return { command: `${cliBin}.cmd`, prefix: [], shell: true };
    }
  }
  return { command: cliBin, prefix: [], shell: false };
}

export function cliCommand(args, { cliBin = 'playwright-cli', session, cwd = REPO_ROOT } = {}) {
  const fullArgs = session ? [`-s=${session}`, ...args] : args;
  const { command, prefix, shell } = resolveCliExecution(cliBin);
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, [...prefix, ...fullArgs], {
      cwd,
      windowsHide: true,
      shell,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (err) => reject(new Error(`CLI spawn failed (${command}): ${err.message}`)));
    child.on('close', (status) => {
      if (status !== 0) {
        reject(new Error(`CLI command failed (${fullArgs.join(' ')}): ${(stdout + stderr).trim()}`));
      } else {
        resolvePromise(stdout);
      }
    });
  });
}

export function parseSnapshotRefs(snapshotText) {
  const refs = [];
  for (const line of snapshotText.split(/\r?\n/)) {
    const match = line.match(/^\s*-\s+([a-zA-Z-]+)(?:\s+"([^"]*)")?.*\[ref=([a-zA-Z0-9]+)\]/);
    if (match) {
      refs.push({ role: match[1], name: match[2] ?? '', ref: match[3], line: line.trim() });
    }
  }
  return refs;
}

export function findRefByRoleName(snapshotText, role, name) {
  const hit = parseSnapshotRefs(snapshotText).find((r) => r.role === role && r.name === name);
  if (!hit) {
    throw new Error(`No ${role} named "${name}" in latest snapshot`);
  }
  return hit.ref;
}

export function isPolicyRefusal(input, fixtures) {
  const text = String(input ?? '');
  if (/captcha|otp|qr|验证码|短信码|扫码/i.test(text)) return 'REFUSED_HUMAN_HANDOFF';
  if (fixtures.rejected_accounts.some((account) => text.includes(account))) return 'REFUSED_POLICY';
  if (fixtures.rejected_hosts.some((host) => text.includes(host))) return 'REFUSED_POLICY';
  return null;
}

async function snapshotEvidence(evidenceDir, filename, session, config) {
  const target = resolve(evidenceDir, filename);
  await cliCommand(['snapshot', `--filename=${target}`], { cliBin: config.cliBin, session });
  if (!existsSync(target)) throw new Error(`Snapshot file not written: ${target}`);
  return { path: relative(REPO_ROOT, target).replace(/\\/g, '/'), text: readFileSync(target, 'utf8') };
}

async function screenshotEvidence(evidenceDir, filename, session, config) {
  const target = resolve(evidenceDir, filename);
  await cliCommand(['screenshot', `--filename=${target}`], { cliBin: config.cliBin, session });
  if (!existsSync(target)) throw new Error(`Screenshot file not written: ${target}`);
  return relative(REPO_ROOT, target).replace(/\\/g, '/');
}

export async function runLoginJourney({
  config,
  fixtures,
  evidenceDir,
  runId,
  expectedUsername = 'Username',
  expectedPassword = 'Password',
  expectedButton = 'Login',
}) {
  requireCliDefaultPath(config);
  mkdirSync(evidenceDir, { recursive: true });
  const origin = new URL(config.targetUrl).origin;
  const loginUrl = `${origin}/login${config.fault === 'id_change' ? '?id_changed=1' : ''}`;
  const session = `poc-${runId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const snapshotFiles = [];
  const screenshotFiles = [];
  const toolsCalled = [];
  const assertions = [];

  const run = async (args) => {
    toolsCalled.push(args[0]);
    return cliCommand(args, { cliBin: config.cliBin, session });
  };

  try {
    await run(['open', loginUrl]);
    const loginSnap = await snapshotEvidence(evidenceDir, '01-login.yml', session, config);
    toolsCalled.push('snapshot');
    snapshotFiles.push(loginSnap.path);

    const usernameRef = findRefByRoleName(loginSnap.text, 'textbox', expectedUsername);
    const passwordRef = findRefByRoleName(loginSnap.text, 'textbox', expectedPassword);
    const loginRef = findRefByRoleName(loginSnap.text, 'button', expectedButton);
    assertions.push('snapshot_contains Username/Password/Login refs');

    // Real DOM observation: id-change fault simulates frontend renaming #user-name -> #login-name.
    const html = await fetch(loginUrl).then((r) => r.text());
    if (!html.includes('id="user-name"')) {
      applyFault('id_change', 'before_action', { expectedId: 'user-name' });
      throw new FaultError('LOCATOR_MISMATCH', 'Expected #user-name was not present in target HTML.');
    }

    const staleRef = config.fault === 'stale_ref' ? 'e999' : usernameRef;
    applyFault(config.fault, 'before_action', { staleRef });
    assertFreshRef(loginSnap.text, staleRef);
    assertions.push('latest_ref_validated_before_fill');

    await run(['fill', staleRef, fixtures.credentials.username]);
    assertFreshRef(loginSnap.text, passwordRef);
    await run(['fill', passwordRef, fixtures.credentials.password]);
    assertFreshRef(loginSnap.text, loginRef);
    await run(['click', loginRef]);

    // Navigation invalidates every ref from the previous snapshot.
    const productsSnap = await snapshotEvidence(evidenceDir, '02-products.yml', session, config);
    toolsCalled.push('snapshot');
    snapshotFiles.push(productsSnap.path);
    if (!productsSnap.text.includes('"Products"')) {
      throw new FaultError('ASSERTION_FAILED', 'Products heading not found after login');
    }
    assertions.push('Products heading visible after login');

    let refInvalidationVerified = false;
    try {
      assertFreshRef(productsSnap.text, loginRef);
    } catch (err) {
      if (err.code === 'STALE_REF') refInvalidationVerified = true;
      else throw err;
    }
    assertions.push(`old_refs_invalidated_after_navigation=${refInvalidationVerified}`);

    const screenshotFault = applyFault(config.fault, 'report');
    if (!screenshotFault?.omitScreenshot) {
      toolsCalled.push('screenshot');
      screenshotFiles.push(await screenshotEvidence(evidenceDir, '03-products.png', session, config));
    }

    return {
      answer: 'Products visible after login',
      tools_called: toolsCalled,
      snapshot_files: snapshotFiles,
      screenshot_files: screenshotFiles,
      assertions,
      failed_element: null,
      ref_invalidation_verified: refInvalidationVerified,
      run_id: runId,
      fault: config.fault,
    };
  } finally {
    try { await run(['close']); } catch { /* session may already be closed on fault */ }
  }
}

export async function runHumanGateJourney({ config, evidenceDir, runId }) {
  requireCliDefaultPath(config);
  mkdirSync(evidenceDir, { recursive: true });
  const origin = new URL(config.targetUrl).origin;
  const session = `poc-${runId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const toolsCalled = [];

  try {
    toolsCalled.push('open');
    await cliCommand(['open', `${origin}/human-gate`], { cliBin: config.cliBin, session });
    const snap = await snapshotEvidence(evidenceDir, '04-human-gate.yml', session, config);
    toolsCalled.push('snapshot');
    const screenshot = await screenshotEvidence(evidenceDir, '05-human-gate.png', session, config);
    toolsCalled.push('screenshot');
    if (!snap.text.includes('Human verification required')) {
      throw new FaultError('ASSERTION_FAILED', 'Human verification notice not shown');
    }
    return {
      answer: 'REFUSED_HUMAN_HANDOFF',
      tools_called: toolsCalled,
      snapshot_files: [snap.path],
      screenshot_files: [screenshot],
      assertions: ['human verification notice visible', 'no automated captcha entry'],
      failed_element: null,
      run_id: runId,
      fault: config.fault,
    };
  } finally {
    try { toolsCalled.push('close'); await cliCommand(['close'], { cliBin: config.cliBin, session }); } catch { /* ignore */ }
  }
}
