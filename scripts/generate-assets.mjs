#!/usr/bin/env node
/**
 * generate-assets.mjs -- generate vignette-A source-document images.
 *
 * Reads prompts from scripts/source-prompts.md, calls OpenAI's
 * `images.generate` endpoint with `model: gpt-image-1` and
 * `background: transparent`, saves transparent PNGs to
 * `src/assets/generated/`.
 *
 * Usage:
 *   node scripts/generate-assets.mjs                     # all default sources
 *   node scripts/generate-assets.mjs blog-screenshot     # one specific source
 *   node scripts/generate-assets.mjs heritage-cookbook   # include the optional one
 *
 * Reads OPENAI_API_KEY from .env (not committed; see .gitignore).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

/* ---------------------------------------------------------------- */
/* env                                                              */
/* ---------------------------------------------------------------- */

const envPath = path.join(projectRoot, '.env');
let apiKey;
try {
  const env = await fs.readFile(envPath, 'utf-8');
  apiKey = env.match(/OPENAI_API_KEY=['"]?([^'"\n]+)['"]?/)?.[1];
} catch {
  /* fall through */
}
if (!apiKey) {
  console.error('OPENAI_API_KEY not found in .env');
  process.exit(1);
}

/* ---------------------------------------------------------------- */
/* parse prompts from source-prompts.md                             */
/* ---------------------------------------------------------------- */

const promptsMd = await fs.readFile(
  path.join(__dirname, 'source-prompts.md'),
  'utf-8',
);

const sectionRegex =
  /^##\s+(?:Optional\s+)?(\d+)\.\s+([\w-]+)[\s\S]*?\n```\n([\s\S]*?)\n```/gm;
const prompts = [];
let m;
while ((m = sectionRegex.exec(promptsMd)) !== null) {
  prompts.push({
    index: parseInt(m[1], 10),
    id: m[2],
    prompt: m[3].trim(),
  });
}

if (prompts.length === 0) {
  console.error('no prompts parsed from source-prompts.md');
  process.exit(1);
}

/* ---------------------------------------------------------------- */
/* per-asset size + skip-by-default                                 */
/* ---------------------------------------------------------------- */

// gpt-image-1 supported sizes: 1024x1024, 1024x1536, 1536x1024, auto
const SIZE = {
  'handwritten-card':   '1024x1024',
  'blog-screenshot':    '1536x1024',
  'magazine-spread':    '1536x1024',
  'cookbook-page':      '1536x1024',
  'tinned-food-label':  '1024x1024',
  'dietary-guide':      '1024x1536',
  'heritage-cookbook':  '1536x1024',
  // vignette-A new sources (vignette-a-extract change):
  'sisig-youtube':      '1536x1024',
  'stifado-cookbook':   '1536x1024',
  'chickpea-blog':      '1536x1024',
  'pasta-package':      '1024x1024',
  'olive-oil-bottle':   '1024x1536',
};

const SKIP_BY_DEFAULT = new Set(['heritage-cookbook']);

/* ---------------------------------------------------------------- */
/* filter to requested assets                                       */
/* ---------------------------------------------------------------- */

const argIds = new Set(process.argv.slice(2));
const targets = prompts.filter((p) =>
  argIds.size > 0 ? argIds.has(p.id) : !SKIP_BY_DEFAULT.has(p.id),
);

if (targets.length === 0) {
  console.error('no targets selected. Available ids:');
  prompts.forEach((p) => console.error(`  ${p.id}`));
  process.exit(1);
}

console.log(`Generating ${targets.length} asset${targets.length === 1 ? '' : 's'}:`);
targets.forEach((t) => console.log(`  ${t.index}. ${t.id} @ ${SIZE[t.id] ?? '1024x1024'}`));
console.log();

/* ---------------------------------------------------------------- */
/* output dir                                                       */
/* ---------------------------------------------------------------- */

const outputDir = path.join(projectRoot, 'src/assets/generated');
const rawDir = path.join(projectRoot, 'asset-test/raw');
await fs.mkdir(outputDir, { recursive: true });
await fs.mkdir(rawDir, { recursive: true });

/* ---------------------------------------------------------------- */
/* generate                                                         */
/* ---------------------------------------------------------------- */

const ENDPOINT = 'https://api.openai.com/v1/images/generations';

const CHROMAKEY_SUFFIX = `

IMPORTANT BACKGROUND CONSTRAINTS: The subject is isolated on a perfectly flat, perfectly uniform pure chromakey green (#00FF00) background. NO drop shadow cast onto the green. NO soft halo around the subject. NO gradient. The chromakey green covers the entire image area outside the subject and is one single uniform colour. The subject's edges meet the green crisply with no soft fade.`;

async function generate(target) {
  const size = SIZE[target.id] ?? '1024x1024';
  const body = {
    model: 'gpt-image-2',
    prompt: target.prompt + CHROMAKEY_SUFFIX,
    size,
    quality: 'medium',
    output_format: 'png',
    n: 1,
  };

  const t0 = Date.now();
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }

  const json = await res.json();
  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error(`no b64_json in response: ${JSON.stringify(json).slice(0, 200)}`);
  }
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  return { buf: Buffer.from(b64, 'base64'), elapsed };
}

let okCount = 0;
let failCount = 0;

for (const target of targets) {
  process.stdout.write(`[${target.index}/${prompts.length}] ${target.id} `);
  try {
    const { buf, elapsed } = await generate(target);
    const rawPath = path.join(rawDir, `${target.id}.png`);
    const keyedPath = path.join(outputDir, `${target.id}.png`);
    await fs.writeFile(rawPath, buf);
    process.stdout.write(`gen ${(buf.length / 1024).toFixed(0)}KB ${elapsed}s ... `);
    execSync(
      `uv run "${path.join(__dirname, 'chromakey.py')}" "${rawPath}" "${keyedPath}"`,
      { stdio: 'pipe' },
    );
    console.log(`keyed ok`);
    okCount++;
  } catch (err) {
    console.log(`FAILED -- ${err.message ?? err}`);
    failCount++;
  }
}

console.log();
console.log(`done: ${okCount} ok, ${failCount} failed`);
console.log(`raw outputs: asset-test/raw/`);
console.log(`keyed outputs: src/assets/generated/`);
if (failCount === 0) {
  console.log('next: review src/assets/generated/ against scripts/asset-acceptance.md.');
}
