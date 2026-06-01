#!/usr/bin/env node
/**
 * source-lints.mjs — four single-source-of-truth lint rules.
 *
 *   1. string-literal:    no string literals as JSX text children in TSX
 *   2. hex-literal:       no #[0-9a-fA-F]{3,8} outside src/styles/tokens.css
 *   3. position-literal:  no { x: <number>, y: <number> } literal in TSX
 *   4. graph-data-literal: no node-shaped or edge-shaped literals in TSX
 *
 * Fails the build (exit 1) on any violation.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const srcRoot = path.join(projectRoot, 'src');

const issues = [];

function walk(dir, fn) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, fn);
    else fn(p);
  }
}

function rel(p) { return path.relative(projectRoot, p); }

// Strip block + line comments, and strip string literal contents so regex
// matches inside `"...#1A2B3C..."` strings don't fire.
function stripCommentsAndStrings(src) {
  let s = src;
  s = s.replace(/\/\*[\s\S]*?\*\//g, '');
  s = s.replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  // strip "..." and '...' string contents (keep quotes so positions roughly hold)
  s = s.replace(/"(?:\\.|[^"\\])*"/g, '""');
  s = s.replace(/'(?:\\.|[^'\\])*'/g, "''");
  // strip template literals
  s = s.replace(/`(?:\\.|[^`\\])*`/g, '``');
  return s;
}

const tsxFiles = [];
const allSrcFiles = [];
walk(srcRoot, (p) => {
  allSrcFiles.push(p);
  if (p.endsWith('.tsx')) tsxFiles.push(p);
});

// ---------- 1. string-literal rule -----------------------------------------

/**
 * Matches `>...<` where the captured content has a word character and is not a
 * JSX expression (`{...}`). Lines like `<div>Hello</div>` violate; `<div>{x}</div>`
 * doesn't. Ignores attribute-only lines.
 */
const JSX_TEXT_RE = />([^<>{}]*?[A-Za-z][^<>{}]*?)</g;

for (const file of tsxFiles) {
  const raw = fs.readFileSync(file, 'utf-8');
  const src = stripCommentsAndStrings(raw);
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    JSX_TEXT_RE.lastIndex = 0;
    let m;
    while ((m = JSX_TEXT_RE.exec(line)) !== null) {
      const text = m[1].trim();
      if (!text) continue;
      // Allow harmless characters-only sequences (e.g. ` `, `>`) — must contain a letter
      if (!/[A-Za-z]/.test(text)) continue;
      // Allow things wrapped in {} (already not matched), arrows, etc.
      issues.push(`[string-literal] ${rel(file)}:${i + 1}  >${text.slice(0, 60)}<`);
    }
  });
}

// ---------- 2. hex-literal rule --------------------------------------------

const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g;
const HEX_ALLOW = new Set([
  path.join(srcRoot, 'styles/tokens.css'),
]);

const TEXT_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css', '.html']);
for (const file of allSrcFiles) {
  if (HEX_ALLOW.has(file)) continue;
  if (!TEXT_EXTS.has(path.extname(file))) continue;
  if (!fs.statSync(file).isFile()) continue;
  const raw = fs.readFileSync(file, 'utf-8');
  // Don't strip strings here — hex literals in strings still count as literals.
  const lines = raw.split('\n');
  lines.forEach((line, i) => {
    HEX_RE.lastIndex = 0;
    let m;
    while ((m = HEX_RE.exec(line)) !== null) {
      issues.push(`[hex-literal] ${rel(file)}:${i + 1}  ${m[0]}`);
    }
  });
}

// ---------- 3. position-literal rule ---------------------------------------

const POS_RE = /\{\s*x\s*:\s*-?\d+(?:\.\d+)?\s*,\s*y\s*:\s*-?\d+(?:\.\d+)?\s*[},]/g;

for (const file of tsxFiles) {
  const raw = fs.readFileSync(file, 'utf-8');
  const src = stripCommentsAndStrings(raw);
  POS_RE.lastIndex = 0;
  let m;
  while ((m = POS_RE.exec(src)) !== null) {
    const line = src.slice(0, m.index).split('\n').length;
    issues.push(`[position-literal] ${rel(file)}:${line}  ${m[0].slice(0, 60)}`);
  }
}

// ---------- 4. graph-data-literal rule -------------------------------------

const NODE_LITERAL_RE = /\{\s*id\s*:\s*['"`][^'"`]+['"`]\s*,\s*type\s*:\s*['"`]/g;
const EDGE_LITERAL_RE = /\{\s*from\s*:\s*['"`][^'"`]+['"`]\s*,\s*to\s*:\s*['"`]/g;

for (const file of tsxFiles) {
  const raw = fs.readFileSync(file, 'utf-8');
  // Don't strip strings — we want to match against the actual source structure
  for (const re of [NODE_LITERAL_RE, EDGE_LITERAL_RE]) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(raw)) !== null) {
      const line = raw.slice(0, m.index).split('\n').length;
      issues.push(`[graph-data-literal] ${rel(file)}:${line}  ${m[0].slice(0, 60)}`);
    }
  }
}

// ---------- report ----------------------------------------------------------

if (issues.length > 0) {
  console.error(`source-lints: FAIL (${issues.length} violation${issues.length === 1 ? '' : 's'})`);
  for (const m of issues) console.error('  ' + m);
  process.exit(1);
}
console.log(`source-lints: OK (${tsxFiles.length} TSX file${tsxFiles.length === 1 ? '' : 's'} clean across 4 rules)`);
