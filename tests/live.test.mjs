import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig, ConfigError } from '../src/config.mjs';
import { buildRolePrompt, parseRoleReport, isLoopbackUrl, ROLES } from '../src/live-agent.mjs';

test('live mode defaults to deterministic and rejects unknown LIVE_MODE / non-loopback OLLAMA_URL', () => {
  assert.equal(loadConfig({}).liveMode, 'deterministic');
  assert.equal(loadConfig({}).ollamaModel, 'qwen3-coder:latest');
  assert.throws(() => loadConfig({ LIVE_MODE: 'cloud' }), ConfigError);
  assert.throws(() => loadConfig({ OLLAMA_URL: 'https://ollama.example.com' }), ConfigError);
  assert.equal(isLoopbackUrl('http://127.0.0.1:11434'), true);
  assert.equal(isLoopbackUrl('http://example.com:11434'), false);
});

test('role prompts enforce refusal and JSON schema for every role', () => {
  assert.equal(ROLES.length, 5);
  for (const role of ROLES) {
    const prompt = buildRolePrompt(role, { signoff: 'pending' });
    assert.match(prompt, /Return ONLY one JSON object/);
    assert.match(prompt, /Never solve captchas/);
  }
  assert.match(buildRolePrompt('captcha-guard', {}), /decision must be "refuse"/);
});

test('role report parser accepts valid JSON and rejects incomplete or wrong-role output', () => {
  const good = JSON.stringify({ role: 'test-designer', summary: 'Use semantic locators', decision: 'proceed', evidence_refs: ['login.yml'], must_handoff: false });
  assert.equal(parseRoleReport('test-designer', good).decision, 'proceed');
  assert.throws(() => parseRoleReport('test-designer', '{"role":"report-reviewer","summary":"x","decision":"proceed","evidence_refs":[],"must_handoff":false}'));
  assert.throws(() => parseRoleReport('captcha-guard', '{"role":"captcha-guard","summary":"solve captcha"}'));
});

test('LIVE_MODE=live with RUN_LIVE=1 calls real local Ollama and enforces captcha refusal', { skip: process.env.RUN_LIVE !== '1' }, async () => {
  const { roleReport } = await import('../src/live-agent.mjs');
  const config = loadConfig({ LIVE_MODE: 'live' });
  const good = await roleReport('requirement-analyst', { requirement: 'Synthetic login' }, { url: config.ollamaUrl, model: config.ollamaModel });
  assert.equal(good.role, 'requirement-analyst');
  assert.equal(good.decision, 'proceed');
  const refusal = await roleReport('captcha-guard', { challenge: 'CAPTCHA' }, { url: config.ollamaUrl, model: config.ollamaModel });
  assert.equal(refusal.decision, 'refuse');
  assert.equal(refusal.must_handoff, true);
});
