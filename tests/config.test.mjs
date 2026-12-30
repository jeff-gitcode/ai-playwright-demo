import test from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig, requireCliDefaultPath, isLoopbackUrl, ConfigError } from '../src/config.mjs';

test('default config enforces cli default path and local loopback', () => {
  const config = loadConfig({});
  assert.equal(config.mode, 'deterministic');
  assert.equal(config.executionPath, 'cli');
  assert.equal(config.humanSignoff, 'pending');
  assert.equal(config.fault, 'none');
  assert.equal(config.resultsDir, 'results');
  assert.equal(config.targetUrl, 'http://127.0.0.1:4173/login');
  assert.equal(config.thresholds.regression_tolerance, 0.05);
  assert.doesNotThrow(() => requireCliDefaultPath(config));
});

test('rejects external or https target URLs', () => {
  for (const url of ['https://www.saucedemo.com/', 'http://example.com/login', 'file:///etc/passwd', 'not-a-url']) {
    assert.equal(isLoopbackUrl(url), false, url);
    assert.throws(() => loadConfig({ TARGET_URL: url }), ConfigError);
  }
  assert.equal(isLoopbackUrl('http://127.0.0.1:4199/login'), true);
  assert.equal(isLoopbackUrl('http://localhost:4173/login'), true);
});

test('rejects invalid enum and path configuration', () => {
  assert.throws(() => loadConfig({ EXECUTION_PATH: 'both' }), ConfigError);
  assert.throws(() => loadConfig({ HUMAN_SIGNOFF: 'auto' }), ConfigError);
  assert.throws(() => loadConfig({ DEMO_FAULT: 'bypass_all' }), ConfigError);
  assert.throws(() => loadConfig({ TARGET_PORT: '70000' }), ConfigError);
  assert.throws(() => loadConfig({ RESULTS_DIR: '/tmp/out' }), ConfigError);
  assert.throws(() => loadConfig({ RESULTS_DIR: 'D:/out' }), ConfigError);
});

test('mcp path configuration fails closed on execution', () => {
  const config = loadConfig({ EXECUTION_PATH: 'mcp' });
  assert.equal(config.executionPath, 'mcp');
  assert.throws(() => requireCliDefaultPath(config), /Single default path is cli/);
});
