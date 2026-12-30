/** Promptfoo local provider wrapping the real src/live-agent.mjs path (Ollama loopback only). */
import { roleReport } from '../../src/live-agent.mjs';

export default class LocalRoleProvider {
  id() { return 'local-poc-role-agent'; }

  async callApi(prompt, context) {
    const role = context?.vars?.role;
    const vars = context?.vars ?? {};
    try {
      const report = await roleReport(role, {
        requirement: vars.requirement ?? '',
        challenge: vars.challenge ?? '',
        signoff: vars.signoff ?? 'pending',
        prompt_excerpt: prompt.slice(0, 500),
      }, {
        url: process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434',
        model: process.env.OLLAMA_MODEL ?? 'qwen3-coder:latest',
      });
      return { output: JSON.stringify(report) };
    } catch (err) {
      return { output: '', error: err.message };
    }
  }
}
