import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { solidifySpec } from '../src/solidify.mjs';

test('solidified spec uses semantic Playwright locators and zero CLI/model calls', () => {
  const spec = solidifySpec({ loginUrl: 'http://127.0.0.1:4173/login' });
  assert.match(spec, /import \{ test, expect \} from '@playwright\/test'/);
  assert.match(spec, /getByRole\('textbox', \{ name: 'Username' \}\)/);
  assert.match(spec, /getByRole\('button', \{ name: 'Login' \}\)/);
  assert.match(spec, /expect\(page\.getByRole\('heading', \{ name: 'Products' \}\)\)\.toBeVisible\(\)/);
  assert.doesNotMatch(spec, /playwright-cli|ollama|openai/i);
  assert.equal(readFileSync(resolve(import.meta.dirname, 'login.spec.ts'), 'utf8'), spec);
});
