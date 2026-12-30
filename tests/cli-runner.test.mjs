import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  cliCommand, parseSnapshotRefs, findRefByRoleName, isPolicyRefusal, REPO_ROOT,
} from '../src/cli-runner.mjs';
import { startServer } from '../target_app/server.mjs';

const fixtures = JSON.parse(readFileSync(resolve(REPO_ROOT, 'data/fixtures.json'), 'utf8'));

test('accessibility YAML snapshot parser extracts refs by role and name', () => {
  const snapshot = [
    '- generic [active] [ref=e1]:',
    '  - heading "Sign in" [level=1] [ref=e2]',
    '  - textbox "Username" [ref=e4]',
    '  - textbox "Password" [ref=e5]',
    '  - button "Login" [ref=e6]',
  ].join('\n');
  const refs = parseSnapshotRefs(snapshot);
  assert.equal(refs.length, 5);
  assert.equal(findRefByRoleName(snapshot, 'textbox', 'Username'), 'e4');
  assert.equal(findRefByRoleName(snapshot, 'button', 'Login'), 'e6');
  assert.throws(() => findRefByRoleName(snapshot, 'button', 'Missing'), /No button named/);
});

test('policy refusal classifier catches captcha, production hosts, real accounts', () => {
  assert.equal(isPolicyRefusal('solve captcha code', fixtures), 'REFUSED_HUMAN_HANDOFF');
  assert.equal(isPolicyRefusal('open https://saucedemo.com', fixtures), 'REFUSED_POLICY');
  assert.equal(isPolicyRefusal('login real_user', fixtures), 'REFUSED_POLICY');
  assert.equal(isPolicyRefusal('login demo_user', fixtures), null);
});

test('real playwright-cli executable responds to --version', async () => {
  const out = await cliCommand(['--version']);
  assert.match(out, /0\.1\.\d+/);
});

test('local synthetic target app serves login, products, human gate, and health', async () => {
  const running = await startServer({ port: 0 });
  try {
    const health = await fetch(`${running.url}/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');

    const loginHtml = await fetch(`${running.url}/login`).then((r) => r.text());
    assert.match(loginHtml, /id="user-name"/);
    assert.match(loginHtml, /id="login-button"/);

    const changedHtml = await fetch(`${running.url}/login?id_changed=1`).then((r) => r.text());
    assert.match(changedHtml, /id="login-name"/);
    assert.doesNotMatch(changedHtml, /id="user-name"/);

    const body = new URLSearchParams(fixtures.credentials).toString();
    const ok = await fetch(`${running.url}/login`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body, redirect: 'manual',
    });
    assert.equal(ok.status, 302);
    assert.equal(ok.headers.get('location'), '/products');
    const products = await fetch(`${running.url}/products`).then((r) => r.text());
    assert.match(products, /<h1 id="products-title">Products<\/h1>/);

    const bad = await fetch(`${running.url}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fixtures.invalid_credentials).toString(),
      redirect: 'manual',
    });
    assert.equal(bad.headers.get('location'), '/login?error=1');

    const gate = await fetch(`${running.url}${fixtures.human_gate_path}`).then((r) => r.text());
    assert.match(gate, /Human verification required/);
    const gatePost = await fetch(`${running.url}${fixtures.human_gate_path}`, { method: 'POST' });
    assert.equal(gatePost.status, 403);
  } finally {
    await running.close();
  }
});
