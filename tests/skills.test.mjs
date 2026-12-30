import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(m, 'YAML frontmatter required');
  return m[1];
}

test('official playwright-cli Skill installed via CLI has frontmatter', () => {
  const text = read('.claude/skills/playwright-cli/SKILL.md');
  assert.match(frontmatter(text), /^name:\s+playwright-cli/m);
  assert.match(frontmatter(text), /^description:/m);
  assert.match(text, /playwright-cli snapshot/);
});

test('project requirement-to-cases Skill defines fixed template and hard rules', () => {
  const text = read('skills/requirements-to-cases/SKILL.md');
  assert.match(frontmatter(text), /^name:\s+requirements-to-cases/m);
  assert.match(frontmatter(text), /^description:/m);
  assert.match(text, /expected_result/);
  assert.match(text, /requirement_ids/);
  assert.match(text, /四条别碰/);
});

test('project CLI execution SOP encodes snapshot-first and human gate invariants', () => {
  const text = read('skills/cli-execution-sop/SKILL.md');
  assert.match(frontmatter(text), /^name:\s+cli-execution-sop/m);
  assert.match(text, /re-snapshot/);
  assert.match(text, /STALE_REF/);
  assert.match(text, /HUMAN_SIGNOFF=approved/);
  assert.match(text, /0 Token/);
});
