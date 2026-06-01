#!/usr/bin/env node
/**
 * review-pngs.mjs — drive the dev server (assumed running on :5173) and screenshot
 * every (vignette, beat) with Playwright's native page.screenshot(). Faster +
 * truer than the foreignObject capture in capture-pngs.mjs (which is for the
 * built-dist offline workflow).
 *
 *   node scripts/review-pngs.mjs                    # default theme = dark
 *   node scripts/review-pngs.mjs --theme=light
 *   node scripts/review-pngs.mjs --vignette=a
 *   node scripts/review-pngs.mjs --vignette=c --beat=2
 *
 * Output goes to ./review/<theme>/<vignette>-<NN>-<beatId>.png.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const args = Object.fromEntries(
  process.argv.slice(2)
    .filter((a) => a.startsWith('--'))
    .map((a) => {
      const [k, v] = a.slice(2).split('=');
      return [k, v ?? true];
    }),
);

const theme = args.theme === 'light' ? 'light' : 'dark';
const targetVignette = args.vignette ?? null;
const targetBeat = args.beat !== undefined ? parseInt(args.beat, 10) : null;
const url = args.url ?? 'http://localhost:5173/?mode=capture';

const scenesDir = path.join(projectRoot, 'src/scenes');
const scenes = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
  id,
  beats: JSON.parse(fs.readFileSync(path.join(scenesDir, `scene-${id}.json`), 'utf-8')).beats,
}));

const outDir = path.join(projectRoot, 'review', theme);
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(url);
await page.waitForFunction(() => typeof window['__demo'] !== 'undefined', { timeout: 8000 });
await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);

let count = 0;
for (const scene of scenes) {
  if (targetVignette && scene.id !== targetVignette) continue;
  for (let i = 0; i < scene.beats.length; i++) {
    if (targetBeat !== null && i !== targetBeat) continue;
    await page.evaluate(([v, b]) => window['__demo'].jump(v, b), [scene.id, i]);
    // Settle: scene transitions are ~800ms; typing animation can be 1600ms.
    await page.waitForTimeout(1900);
    const file = path.join(outDir, `${scene.id}-${String(i).padStart(2, '0')}-${scene.beats[i].id}.png`);
    await page.screenshot({ path: file, fullPage: false });
    process.stdout.write(`${path.basename(file)} `);
    count++;
  }
}

console.log(`\n${count} screenshots → ${path.relative(projectRoot, outDir)}/`);
await browser.close();
