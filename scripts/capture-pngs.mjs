#!/usr/bin/env node
/**
 * capture-pngs.mjs — drive the built demo via Playwright + window.__demo to
 * write a PNG per (vignette, beat). Output goes to ./captures/<v>-<beat>.png.
 *
 * Pre-req: `npm run build` produced dist/index.html. We load the file:// URL
 * directly so capture matches the projector deployment.
 *
 *   node scripts/capture-pngs.mjs           # all (v, b)
 *   node scripts/capture-pngs.mjs a         # just vignette a
 *   node scripts/capture-pngs.mjs b 2       # just vignette b, beat 2
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const distIndex = path.join(projectRoot, 'dist/index.html');
if (!fs.existsSync(distIndex)) {
  console.error('error: dist/index.html missing — run `npm run build` first');
  process.exit(1);
}

const scenesDir = path.join(projectRoot, 'src/scenes');
const scenes = ['a', 'b', 'c', 'd', 'e'].map((id) => {
  const file = path.join(scenesDir, `scene-${id}.json`);
  return { id, beats: JSON.parse(fs.readFileSync(file, 'utf-8')).beats };
});

const targetVignette = process.argv[2];
const targetBeat = process.argv[3] !== undefined ? parseInt(process.argv[3], 10) : null;

const captureDir = path.join(projectRoot, 'captures');
fs.mkdirSync(captureDir, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await ctx.newPage();
const url = `file://${distIndex}?mode=capture`;
await page.goto(url);
await page.waitForFunction(() => typeof window['__demo'] !== 'undefined');

let total = 0;
let ok = 0;

for (const scene of scenes) {
  if (targetVignette && scene.id !== targetVignette) continue;
  for (let i = 0; i < scene.beats.length; i++) {
    if (targetBeat !== null && i !== targetBeat) continue;
    total++;
    await page.evaluate(([v, b]) => window['__demo'].jump(v, b), [scene.id, i]);
    // wait for transitions to settle
    await page.waitForTimeout(900);
    const dataUrl = await page.evaluate(() => window['__captureCurrentScene']());
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    const filename = `scene-${scene.id}-${String(i).padStart(2, '0')}-${scene.beats[i].id}.png`;
    fs.writeFileSync(path.join(captureDir, filename), buf);
    process.stdout.write(`${filename} `);
    ok++;
  }
}

console.log(`\n\ndone: ${ok}/${total}`);
await browser.close();
