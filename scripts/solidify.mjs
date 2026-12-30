#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig } from '../src/config.mjs';
import { solidifySpec } from '../src/solidify.mjs';
import { REPO_ROOT } from '../src/cli-runner.mjs';

const config = loadConfig();
const target = resolve(REPO_ROOT, 'tests/login.spec.ts');
writeFileSync(target, solidifySpec({ loginUrl: config.targetUrl }), 'utf8');
console.log(`solidified: ${target}`);
