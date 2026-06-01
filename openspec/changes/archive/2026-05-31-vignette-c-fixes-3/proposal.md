## Why

Round 2 of vignette-C fixes (vignette-c-fixes-2) ticked every task and screenshotted a working result — but live review found 4 regressions/misses that the spec scenarios technically required but the implementation didn't satisfy:

1. **Equipment chips deduped across steps.** The renderer uses a `chipOwner` Map in `layout-scenes.mjs` that prevents the SAME equipment node from appearing under multiple steps. Result: `eq-dutch-oven` renders under step 1 only, missing from steps 2/3/4/5/7 even though all use it. User wants every step to show its own chips — repeats are intended.
2. **Camera zoom-from-world only works on cold mount.** When entering C cold (URL load, no prior vignette), the 200 ms delay + 1300 ms zoom spring works. When entering via cadence sidebar click, cadence's leg2-in spring is still animating to C's opener camera when the zoom-target spring re-targets to bolognese; the world-view pause vanishes. Agent verification was cold-mount only.
3. **Parallelised pasta isn't right-aligned with simmer.** Lane-1 position uses `xForMinuteOnLane0(tStart=36)` which centres pasta around minute-36 in the lane-0 timeline. Pasta box's right edge extends past simmer's right edge instead of aligning with it.
4. **Beat 4 split-screen has independent `pxPerMin` per half.** The optimised lane fills its half-canvas width regardless of its 48-min duration, so visually it looks just as long as the 158-min original. Plus chips from each half overlap because Y separation between halves is too small.

This change addresses all 4 + adds DOM-assertion verification so the agent can't false-positive.

## What Changes

- **Chips per step (drop dedup).** Remove `chipOwner` Map from `layout-scenes.mjs` `computeProcessBeatPositions`. Each step's chip cluster includes ALL of its referenced ingredient + equipment nodes, even if those nodes also appear under other steps. Position the duplicate chip relative to the OWNING step (each step has its own chip cluster); no shared positions.
- **Zoom-target spring gated on cadence completion.** The zoom-target effect in `Canvas.tsx` should only fire when `transitionState === 'idle'` (cadence done). Additionally, extend the pre-zoom pause from 200 ms to 600 ms so the world view is unambiguously visible before the dive.
- **Pasta right-aligned with simmer.** When a lane-1 step has both `tStart` AND `state: 'parallelise'`, compute its position so its RIGHT edge x equals the simmer (lane-0 reference step)'s right edge x. New helper `xForRightAlignedLane1(simmerStep, pastaStep, pxPerMin)`: `pasta.centerX = simmer.endX - pasta.width / 2`.
- **Beat 4 unified time scale + Y separation.** Both halves use the SAME pxPerMin (computed from the ORIGINAL's duration, so original fills the canvas and optimised takes proportionally less). Add 80 px of additional Y separation between halves so chip clusters don't bridge. Render ONE shared time axis at the very top (above the top half) spanning the original's full duration (0/30/60/90/120/150/158); the optimised half doesn't get its own axis — its position on the shared timeline tells the story.

## Capabilities

### Modified Capabilities

- `demo-experience`: vignette-C scenarios tightened. Beat-3 right-alignment scenario gains an exact assertion (pasta.endX === simmer.endX). Beat-4 unified-axis scenario replaces the two-axis version. Beat-1 zoom-from-world scenario adds a "must also work when entering via cadence" assertion.
- `visual-system`: chips-per-step scenario added (no chip dedup). Split-screen scenario rewritten for shared scale + Y separation.

## Impact

- `scripts/layout-scenes.mjs` — remove `chipOwner` dedup; add `xForRightAlignedLane1` helper for parallelised lane-1 positioning; rework `computeProcessSplitScreen` to use one shared pxPerMin + bump Y separation; emit only one `splitScreenAxes` entry (the shared top axis).
- `src/components/Canvas/Canvas.tsx` — gate zoom-target spring on `transitionState === 'idle'`; extend pre-zoom delay 200 → 600 ms.
- `src/components/Canvas/Canvas.tsx` SplitScreenLayer — render only one time axis (top); update Y positions to match new layout-scenes computation.
- No copy / scene-c.json structural changes (the existing keys stay; only the layout math changes).

## Preserves (do not regress)

- All 4-beat structure from vignette-c-fixes-2.
- Substitute → Parallelise → Skip ordering of dock cards.
- Real-bolognese universe (158-min total).
- Beat 2 shows opener prompt, not a second prompt.
- Dimming via grayscale + dashed outline, not transparency.
- Cadence inter-vignette transitions (the zoom-target gate should COOPERATE with cadence, not break it).
- pan-and-zoom + manualCamera reset.
- prompt-bar drives CTA placement.
- A/B/D/E unchanged.
