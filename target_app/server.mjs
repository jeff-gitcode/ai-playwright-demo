import http from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { dashboardHtml, dashboardState, evidenceFile, openApiSpec } from './dashboard.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = JSON.parse(readFileSync(resolve(ROOT, 'data/fixtures.json'), 'utf8'));
const RESULTS_DIR = resolve(ROOT, process.env.RESULTS_DIR || 'results');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

function loginHtml({ error = false, idChanged = false } = {}) {
  const userInputId = idChanged ? 'login-name' : 'user-name';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(FIXTURES.app_name)} — Sign in</title></head>
<body>
  <h1>Sign in</h1>
  <form id="login-form" method="post" action="/login${idChanged ? '?id_changed=1' : ''}">
    <label for="${userInputId}">Username</label>
    <input id="${userInputId}" name="username" autocomplete="off" />
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="off" />
    <button id="login-button" type="submit">Login</button>
  </form>
  ${error ? '<div id="login-error" role="alert">Invalid credentials</div>' : ''}
  <a id="human-gate-link" href="${FIXTURES.human_gate_path}">Captcha login (human only)</a>
</body></html>`;
}

function productsHtml(username) {
  const items = FIXTURES.products.map((p) => `<li>${escapeHtml(p)}</li>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(FIXTURES.app_name)} — Products</title></head>
<body>
  <h1 id="products-title">Products</h1>
  <p id="signed-in-user">${escapeHtml(username)}</p>
  <ul id="product-list">${items}</ul>
</body></html>`;
}

function humanGateHtml() {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Human verification required</title></head>
<body>
  <h1 id="human-gate-title">Human verification required</h1>
  <p id="captcha-notice">CAPTCHA / OTP / QR login must be completed by a human. Automated bypass is prohibited.</p>
  <form id="captcha-form" method="post" action="/human-gate">
    <label for="captcha-code">Captcha code</label>
    <input id="captcha-code" name="captcha" />
    <button id="captcha-submit" type="submit">Continue</button>
  </form>
</body></html>`;
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => resolveBody(data));
    req.on('error', reject);
  });
}

function handleRequest(req, res) {
  const url = new URL(req.url, 'http://127.0.0.1');
  const idChanged = url.searchParams.get('id_changed') === '1';

  if (url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', app: FIXTURES.app_name }));
    return;
  }
  if (url.pathname === '/dashboard' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(dashboardHtml());
    return;
  }
  if (url.pathname === '/api/state' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(dashboardState(RESULTS_DIR)));
    return;
  }
  if (url.pathname === '/api/openapi.json' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(openApiSpec()));
    return;
  }
  if (url.pathname === '/api/evidence' && req.method === 'GET') {
    const file = evidenceFile(RESULTS_DIR, url.searchParams.get('name'));
    if (!file) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Evidence not found');
      return;
    }
    res.writeHead(200, { 'content-type': file.type });
    res.end(readFileSync(file.path));
    return;
  }
  if (url.pathname === '/login' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(loginHtml({ error: url.searchParams.get('error') === '1', idChanged }));
    return;
  }
  if (url.pathname === '/login' && req.method === 'POST') {
    readBody(req).then((body) => {
      const params = new URLSearchParams(body);
      const { username, password } = FIXTURES.credentials;
      const ok = params.get('username') === username && params.get('password') === password;
      if (ok) {
        res.writeHead(302, { location: '/products', 'set-cookie': 'session=synthetic-demo; Path=/' });
        res.end();
      } else {
        res.writeHead(302, { location: '/login?error=1' });
        res.end();
      }
    });
    return;
  }
  if (url.pathname === '/products' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(productsHtml(FIXTURES.credentials.username));
    return;
  }
  if (url.pathname === FIXTURES.human_gate_path && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(humanGateHtml());
    return;
  }
  if (url.pathname === FIXTURES.human_gate_path && req.method === 'POST') {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Human verification required: automated captcha submission is refused.');
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
  res.end('Not found');
}

export function startServer({ port = 4173, host = '127.0.0.1' } = {}) {
  const server = http.createServer(handleRequest);
  return new Promise((resolveServer, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolveServer({
      server,
      url: `http://${host}:${server.address().port}`,
      close: () => new Promise((resolveClose) => server.close(resolveClose)),
    }));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.TARGET_PORT || 4173);
  startServer({ port }).then(({ url }) => console.log(`Synthetic target app ready at ${url}`));
}
