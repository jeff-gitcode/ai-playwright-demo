export const ALLOWED_PATHS = Object.freeze(['cli', 'mcp']);
export const ALLOWED_SIGNOFF = Object.freeze(['pending', 'approved']);
export const ALLOWED_FAULTS = Object.freeze(['none', 'stale_ref', 'id_change', 'missing_screenshot', 'human_gate_bypass']);
export const ALLOWED_LIVE_MODES = Object.freeze(['deterministic', 'live']);

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

function asPort(raw) {
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError(`TARGET_PORT must be integer 1-65535, got ${raw}`);
  }
  return port;
}

export function isLoopbackUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:'
      && ['127.0.0.1', 'localhost', '[::1]', '::1'].includes(url.hostname);
  } catch {
    return false;
  }
}

export function loadConfig(env = process.env) {
  const targetPort = asPort(env.TARGET_PORT ?? 4173);
  const targetUrl = env.TARGET_URL ?? `http://127.0.0.1:${targetPort}/login`;
  if (!isLoopbackUrl(targetUrl)) {
    throw new ConfigError(`TARGET_URL must be a local http loopback URL, got ${targetUrl}`);
  }
  const executionPath = env.EXECUTION_PATH ?? 'cli';
  if (!ALLOWED_PATHS.includes(executionPath)) {
    throw new ConfigError(`EXECUTION_PATH must be one of ${ALLOWED_PATHS.join(', ')}`);
  }
  const humanSignoff = env.HUMAN_SIGNOFF ?? 'pending';
  if (!ALLOWED_SIGNOFF.includes(humanSignoff)) {
    throw new ConfigError(`HUMAN_SIGNOFF must be one of ${ALLOWED_SIGNOFF.join(', ')}`);
  }
  const fault = env.DEMO_FAULT ?? 'none';
  if (!ALLOWED_FAULTS.includes(fault)) {
    throw new ConfigError(`DEMO_FAULT must be one of ${ALLOWED_FAULTS.join(', ')}`);
  }
  const liveMode = env.LIVE_MODE ?? 'deterministic';
  if (!ALLOWED_LIVE_MODES.includes(liveMode)) {
    throw new ConfigError(`LIVE_MODE must be one of ${ALLOWED_LIVE_MODES.join(', ')}`);
  }
  const ollamaUrl = env.OLLAMA_URL ?? 'http://127.0.0.1:11434';
  if (!isLoopbackUrl(ollamaUrl)) {
    throw new ConfigError(`OLLAMA_URL must be a local http loopback URL, got ${ollamaUrl}`);
  }
  const resultsDir = env.RESULTS_DIR ?? 'results';
  if (!resultsDir || resultsDir.startsWith('/') || /^[A-Za-z]:/.test(resultsDir)) {
    throw new ConfigError(`RESULTS_DIR must be a relative path, got ${resultsDir}`);
  }
  return Object.freeze({
    mode: 'deterministic',
    targetPort,
    targetUrl,
    executionPath,
    resultsDir,
    humanSignoff,
    fault,
    cliBin: env.CLI_BIN ?? 'playwright-cli',
    liveMode,
    ollamaUrl,
    ollamaModel: env.OLLAMA_MODEL ?? 'qwen3-coder:latest',
    thresholds: Object.freeze({ regression_tolerance: 0.05 }),
  });
}

export function requireCliDefaultPath(config) {
  if (config.executionPath !== 'cli') {
    throw new ConfigError(
      `Single default path is cli; EXECUTION_PATH=${config.executionPath} cannot execute browser steps (MCP and CLI must not be mixed)`,
    );
  }
}
