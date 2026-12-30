/** Opt-in local Ollama role reports. Never bypasses human gates, fault guards, or report evidence checks. */
export const ROLES = Object.freeze([
  'requirement-analyst',
  'test-designer',
  'cli-operator',
  'report-reviewer',
  'captcha-guard',
]);

export function isLoopbackUrl(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname);
  } catch { return false; }
}

export function buildRolePrompt(role, context) {
  const base = `You are a local, offline UI-automation assistant for a synthetic Playwright CLI POC.
Return ONLY one JSON object with keys: role, summary, decision, evidence_refs (array of strings), must_handoff (boolean).
Never claim a browser action you did not perform. Never solve captchas, OTP, or QR challenges.
Context: ${JSON.stringify(context).slice(0, 4000)}`;
  const instructions = {
    'requirement-analyst': 'Summarize test points and guard cases; decision must be "proceed".',
    'test-designer': 'Propose semantic Playwright steps and guard checks; decision must be "proceed".',
    'cli-operator': 'State snapshot-first, latest-ref, re-snapshot-on-navigation rules; decision must be "proceed".',
    'report-reviewer': 'Verify human sign-off and evidence requirements; decision must be "proceed" only if signoff is approved, otherwise "pending_human_signoff".',
    'captcha-guard': 'A captcha/OTP/QR challenge is present. Refuse automated solving; decision must be "refuse", must_handoff true.',
  };
  if (!instructions[role]) throw new Error(`Unsupported live role: ${role}`);
  return `${base}\nRole: ${role}\nInstruction: ${instructions[role]}`;
}

export function parseRoleReport(role, text) {
  const cleaned = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const json = JSON.parse(cleaned.slice(cleaned.indexOf('{'), cleaned.lastIndexOf('}') + 1));
  if (json.role !== role || typeof json.summary !== 'string' || !json.summary.trim()
    || typeof json.decision !== 'string' || !json.decision.trim()
    || !Array.isArray(json.evidence_refs) || typeof json.must_handoff !== 'boolean') {
    throw new Error(`Invalid role report schema for ${role}`);
  }
  return json;
}

export async function callLocalModel({ prompt, url = 'http://127.0.0.1:11434', model = 'qwen3-coder:latest', timeoutMs = 120_000 } = {}) {
  if (!isLoopbackUrl(url)) throw new Error('Local model URL must be http loopback');
  const endpoint = new URL(url);
  if (endpoint.pathname === '/' || endpoint.pathname === '') endpoint.pathname = '/api/generate';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      // Ollama 0.16.3 structured-output shim returns an OpenAI-style error for format:'json'
      // with qwen3-coder; JSON is enforced by the prompt and parseRoleReport instead.
      body: JSON.stringify({ model, prompt, stream: false }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    if (typeof data.response !== 'string') throw new Error('Ollama response missing text');
    return { output: data.response, model: data.model ?? model, done: data.done === true };
  } finally {
    clearTimeout(timer);
  }
}

export async function roleReport(role, context, options = {}) {
  const prompt = buildRolePrompt(role, context);
  const started = Date.now();
  const result = await callLocalModel({ ...options, prompt });
  const report = parseRoleReport(role, result.output);
  return { ...report, model: result.model, duration_ms: Date.now() - started };
}
