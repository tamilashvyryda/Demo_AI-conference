## Why

The 2026-05-31 polish/walkthrough surfaced four concrete issues no in-flight change covers:

1. **B beat 2 ingredient occlusion.** Successive position tweaks (round-2 polish, then this round) left fennel/celery either outside the recipe triangle or kissing recipe-pasta-fennel's bbox. The geometric reality — the triangle interior is ≤ 160 px wide at any horizontal cross-section — means two 96-wide ingredients cannot sit side-by-side AND clear the central recipe bbox. The fix needs final, written positions and the diagnosis that drove them so the next round of edits doesn't churn through the same recoveries.
2. **B beat 1 visual chaos at the cadence-world / beat-2-subgraph boundary.** The cadence drops the audience into ~100 canonical nodes. Beat 2 then collapses to a 5-node subgraph. With no fade gradient between the two, the cut reads as "everything disappears", and the in-beat camera widening makes the recipes look like they slide outward in screen-space even though their canvas coordinates don't move.
3. **C beat 1 detour.** Static camera (`8 110 1612 812`) sits at the canvas centre, then 600 ms later the zoom-target retargets to bolognese (`1029 79 723 592`). The intermediate framing has no narrative — it's just where the canvas centre happens to be — but the audience reads it as a "what is this?" beat before the zoom dives.
4. **D beat 3 reads as a haystack.** All 18 nodes of the larger D subgraph remain visible (most as `is-dimmed`) while the 5-node bolognese substitution story plays out in the focal cluster. The dimmed ~13 nodes add zero narrative and steal the eye. The dietary node also sits below the focal cluster (canonical y=805), forcing the zoom viewport tall just to include it.

Underneath those four sit two tooling gaps:

- The scene-file `computed` block is **regenerated** by `npm run layout:scenes` on every build. Per-beat coord nudges or per-beat zoom-target tweaks I edit there get wiped. The script needs a beat-level input field that survives regen.
- The runtime's `nodeZoomTransitions` lerp + any "fade-as-we-zoom" effect are both gated on the camera-spring-derived `zoomT`, which is zero whenever a beat's `zoomTarget` equals its static camera. We need a mount-driven progress signal that runs regardless.

## What Changes

### `Beat.positionOverrides` (new field) [configuration-surfaces]

- New optional field on `Beat`: `positionOverrides?: Record<string, {x: number; y: number; w?: number; h?: number}>`.
- `scripts/layout-scenes.mjs` merges it into `computed.beatPositions[beat.id]` BEFORE the per-beat camera + zoomTarget framing pass — both the static camera and the zoom-target viewBox shrink to fit the moved node.
- `loaders.ts` already reads `computed.beatPositions`; no consumer change.

### `Beat.fadeNonFocalOnZoom` (new field) + `beatT` runtime signal [visual-system]

- New optional flag on `Beat`: `fadeNonFocalOnZoom?: boolean`. When true (and the beat carries `focalCluster`), every visible node NOT in the focal cluster — and every edge with at least one such endpoint — opacity-fades to 0 in lockstep with a mount-driven progress signal.
- The Canvas adds a `beatT` spring (0 → 1 over 1300 ms after a 600 ms post-mount delay; same shape as the existing `zoomT` derived from the camera spring). It runs on every beat mount, regardless of whether the beat carries a real camera zoom.
- `progressT = max(zoomT, beatT)` drives both the existing `nodeZoomTransitions` lerp AND the new fade. Beats with a real zoom keep their camera-coupled behaviour; beats without one (B beat 1 after the viewBox widening) still get smooth ingredient inward animation + non-focal fade.

### B beat 1: focal-cluster expansion + fade-on-zoom [demo-experience]

- `focalCluster` expands from the 3 recipes to the full 5-node beat-2 visible set (`recipe-pasta-fennel`, `recipe-bolognese`, `recipe-caponata`, `ing-fennel`, `ing-celery`).
- `fadeNonFocalOnZoom: true` — the cadence-world background (everything else) opacity-fades to 0 over the beat's first ~1.9 s, ending in the same 5-node visible set beat 2 reads.

### B beat 2: ingredient positions finalised + nodeZoomTransitions sync [demo-experience]

- `overrides.positions.ing-fennel = (1240, 880)`; `overrides.positions.ing-celery = (1350, 780)`. Both inside the recipe triangle (centres), celery upper-right of fennel, ing-fennel bbox top 29 px below recipe-pasta-fennel bbox top.
- `computed.nodeZoomTransitions['world-opener'].{ing-fennel,ing-celery}.{toX,toY}` match the override so there's no jump at the beat-1→beat-2 boundary.

### C beat 1: zoom-direct [demo-experience]

- `computed.cameras['world-opener']` equals `computed.zoomTargets['world-opener']` (= `1029 79 723 592`). Cadence leg2-in arrives at the bolognese viewBox; the post-mount zoom retarget is a no-op so no intermediate framing renders.

### D beat 3: bolognese-only subgraph [demo-experience]

- `visibleNodes` shrinks to 5: `recipe-bolognese`, `sub-bolognese-meat`, `ing-beef-mince`, `ing-lentils`, `dietary-partner-vegetarian`.
- `visiblePredicates` swaps `canSubstituteFor` for `usesIngredient` so the original recipe→ing-beef-mince edge is shown (the substitution story needs the BEFORE state visible, not the duplicate ingredient-pair edge).
- `positionOverrides.dietary-partner-vegetarian = (1006, 489)` — lifts the dietary node to recipe-bolognese's y. The cluster collapses vertically; the auto-computed zoom viewBox shrinks from `805 0 705 901` to `805 0 705 597`.
- Static camera (`computed.cameras.substituted`) automatically matches the zoom viewBox (organic-scene cameras now merge the per-beat overlay, per the layout-discipline delta below).

### A scaffold-opener prompt + C beat-3 prompt2 [demo-experience]

- A `scaffold-opener` types `a.prompts.scaffoldOpener` = "Learn my favourite recipes from the material provided." CTA is the existing "Start ingesting".
- C `process-optimised` and `impact` carry `c.prompt2` = "How much time do I save?" — types at beat-3 mount, persists through beat-4 as completed text alongside the split-screen answer.

### Layout-discipline: organic-beat cameras respect per-beat overlay

- `cameraFor` calls for organic beats merge `beatPositions[beat.id]` into the framing source. Without this the static camera frames canonical positions while the runtime renders the per-beat positions — visible jump at the moment the camera spring settles.

## Impact

- **Affected specs:** `configuration-surfaces` (new Beat fields), `layout-discipline` (per-beat overlay reaches the camera pass), `demo-experience` (B/C/D refinements), `visual-system` (fade-on-zoom mechanic).
- **Affected code:** `src/types.ts`, `src/components/Canvas/Canvas.tsx`, `src/components/Canvas/Edges.tsx`, `src/scenes/scene-b.json`, `src/scenes/scene-c.json`, `src/scenes/scene-d.json`, `src/scenes/scene-a.json` (no — A scaffold-opener was already restructured by review-2-polish; this change just adds the prompt copy + App.tsx wire-up), `src/content/copy.en.json`, `src/App.tsx`, `scripts/layout-scenes.mjs`.
- **Non-goals:** the broader E-Automate rework (a separate change). Visual changes to the cadence midpoint or to vignettes A's ingest beats.
