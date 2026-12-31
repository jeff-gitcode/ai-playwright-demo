#!/usr/bin/env node
/** Validate Markdown: fences, table column consistency, relative links, placeholders, Mermaid blocks. */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
// Vendored upstream CLI Skill docs and generated GitNexus graph/wiki output are not authored repo docs.
const SKIP_DIRS = new Set(['node_modules', '.git', 'results', '.playwright-cli', '.playwright', 'test-results', '.gitnexus']);
const SKIP_FILES = new Set(['.claude/skills/playwright-cli']);
const SKIP_DIR_PREFIXES = ['.claude/skills/gitnexus-'];

function mdFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = resolve(dir, name);
    const relPath = relative(ROOT, full).replace(/\\/g, '/');
    if (SKIP_FILES.has(relPath) || SKIP_DIR_PREFIXES.some((p) => relPath.startsWith(p))) continue;
    if (statSync(full).isDirectory()) out.push(...mdFiles(full));
    else if (name.endsWith('.md')) out.push(full);
  }
  return out;
}

const files = mdFiles(ROOT);
const errors = [];

for (const file of files) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  let inFence = false;
  let fenceLang = '';
  let fenceLine = 0;
  let tableCols = null;
  let tableLine = 0;

  const closeTable = () => { tableCols = null; };

  lines.forEach((line, i) => {
    const lineNo = i + 1;
    if (/^\s*```/.test(line)) {
      closeTable();
      if (!inFence) {
        inFence = true;
        fenceLang = line.replace(/^\s*```/, '').trim();
        fenceLine = lineNo;
        if (fenceLang && !['mermaid', 'bash', 'sh', 'text', 'json', 'python', 'js', 'ts', 'yaml', 'diff', 'html', ''].includes(fenceLang)) {
          errors.push(`${rel}:${lineNo} unknown fence language ${fenceLang}`);
        }
      } else {
        inFence = false;
        if (fenceLang === 'mermaid') {
          const body = lines.slice(fenceLine, lineNo - 1).join('\n').trim();
          if (!/^(flowchart|sequenceDiagram|classDiagram|graph|stateDiagram|erDiagram)/.test(body)) {
            errors.push(`${rel}:${fenceLine} Mermaid block missing diagram header`);
          }
        }
      }
      return;
    }
    if (inFence) return;

    if (/\b(TODO|FIXME|TBD|<URL_OR_PATH>|<PATH_OR_REPO_NAME>)\b/.test(line)) {
      errors.push(`${rel}:${lineNo} unresolved placeholder`);
    }

    const isTableRow = /^\s*\|.*\|\s*$/.test(line);
    if (isTableRow) {
      const cols = line.trim().slice(1, -1).split('|').length;
      if (tableCols === null) {
        tableCols = cols;
        tableLine = lineNo;
      } else if (cols !== tableCols) {
        errors.push(`${rel}:${lineNo} table column mismatch (${cols} vs ${tableCols} at line ${tableLine})`);
      }
    } else {
      closeTable();
    }

    const prose = line.replace(/`[^`]*`/g, '');
    const refs = [...prose.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)].map((m) => m[1]);
    if (/<(?:img|iframe)\b/i.test(prose)) {
      for (const m of prose.matchAll(/<(?:img|iframe)\b[^>]*\bsrc=["']([^"']+)["']/gi)) refs.push(m[1]);
    }
    for (const ref of refs) {
      const target = ref.replace(/<[^>]+>/g, '').trim();
      if (!target || /^(https?:|mailto:|agent:|skill:|local:|proc:|git:|issue:|pr:|cfg:|mcp:|omp:|history:|session:|ssh:|data:)/.test(target)) continue;
      const [pathPart] = target.split('#');
      if (!pathPart) continue;
      const resolved = resolve(dirname(file), pathPart);
      if (!existsSync(resolved)) errors.push(`${rel}:${lineNo} broken relative link: ${target}`);
    }
  });

  if (inFence) errors.push(`${rel} unclosed code fence opened at line ${fenceLine}`);
}

console.log(`markdown validation: ${files.length} files, ${errors.length} error(s)`);
for (const error of errors) console.log(`FAIL ${error}`);
process.exit(errors.length ? 1 : 0);
