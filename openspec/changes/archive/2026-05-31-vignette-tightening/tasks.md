## 1. Type system

- [x] 1.1 Add `Beat.positionOverrides?: Record<string, {x: number; y: number; w?: number; h?: number}>` in `src/types.ts`
- [x] 1.2 Add `Beat.fadeNonFocalOnZoom?: boolean` in `src/types.ts`

## 2. Build script

- [x] 2.1 In `scripts/layout-scenes.mjs`, BEFORE the per-beat cameras loop, walk `scene.beats` and merge each beat's `positionOverrides` into `beatPositions[beat.id]` (creating it if absent); resolve missing `w`/`h` from `NATURAL_BBOX`
- [x] 2.2 For organic-beat camera framing (the `else` branch in the per-beat cameras loop), merge `beatPositions[beat.id]` into the framing source so the static camera matches the rendered positions
- [x] 2.3 In the zoomTargets loop, merge `beatPositions[beat.id]` into the focal-position lookup (overlay wins over canonical) so the zoom viewBox shrinks to the moved cluster
- [x] 2.4 Verify `npm run layout:scenes` is stable across two runs (no churn) and that `wrote scene-d.json` reports the same byte count both times

## 3. Runtime: progress signal + fade

- [x] 3.1 In `src/components/Canvas/Canvas.tsx`, add `beatT` (useSpring, duration 1300) + `setBeatT` React state mirror via `useMotionValueEvent`
- [x] 3.2 Kick `beatT.set(1)` 600 ms after `[scene.id, beat.id]` change; reset to 0 on cleanup; identical timing to `zoomT`
- [x] 3.3 Compute `progressT = Math.max(zoomT, beatT)` once per render; use it as the `t` arg to `interpolateNodePosition` and as the driver for the fade opacity
- [x] 3.4 Compute `fadeNonFocal = beat.fadeNonFocalOnZoom === true && focalClusterIds !== null`
- [x] 3.5 In the visibleNodes map, when `fadeNonFocal && dimmed`, wrap the `NodeView` in a `<g style={{ opacity: Math.max(0, 1 - progressT) }}>` (not a `motion.g` — we want continuous re-render off React state, not a separate animation)
- [x] 3.6 Pass `dimmedFadeOpacity={fadeNonFocal ? Math.max(0, 1 - progressT) : 1}` to the `<Edges>` element

## 4. Runtime: Edges component

- [x] 4.1 In `src/components/Canvas/Edges.tsx`, add prop `dimmedFadeOpacity?: number` (default 1)
- [x] 4.2 In the per-edge render, set `animate.opacity = isDimmed ? dimmedFadeOpacity : 1` (multiplied into the existing fade-in animation)

## 5. Scene wiring — B

- [x] 5.1 In `src/scenes/scene-b.json`, set beat-1 (`world-opener`) `focalCluster` to all 5 beat-2 visible nodes: `recipe-pasta-fennel`, `recipe-bolognese`, `recipe-caponata`, `ing-fennel`, `ing-celery`
- [x] 5.2 In `src/scenes/scene-b.json`, set beat-1 `fadeNonFocalOnZoom: true`
- [x] 5.3 In `src/scenes/scene-b.json`, set `overrides.positions.ing-fennel = (1240, 880)` and `overrides.positions.ing-celery = (1350, 780)`
- [x] 5.4 `npm run build` regenerates `computed.nodeZoomTransitions['world-opener'].{ing-fennel, ing-celery}.{toX, toY}` to match the override values

## 6. Scene wiring — C

- [x] 6.1 In `src/scenes/scene-c.json`, add `computed.cameras['world-opener'] = {viewBox: '1029 79 723 592'}` (same as the existing `zoomTargets['world-opener']`). After the next layout regen, hand-author this in the scene file IF the script doesn't generate it
- [x] 6.2 Verify advancing into C beat 1 zooms directly to the bolognese viewBox with no intermediate framing

## 7. Scene wiring — D

- [x] 7.1 In `src/scenes/scene-d.json`, set beat-3 (`substituted`) `visibleNodes` to exactly 5 nodes: `recipe-bolognese`, `sub-bolognese-meat`, `ing-beef-mince`, `ing-lentils`, `dietary-partner-vegetarian`
- [x] 7.2 In `src/scenes/scene-d.json`, beat-3 `visiblePredicates`: drop `canSubstituteFor`; add `usesIngredient`. Keep `governedBy`, `hasSubstitution`, `from`, `to`, `reason`
- [x] 7.3 In `src/scenes/scene-d.json`, set beat-3 `positionOverrides.dietary-partner-vegetarian = {x: 1006, y: 489}`
- [x] 7.4 Verify post-build `computed.cameras.substituted` and `computed.zoomTargets.substituted` both read `805 0 705 597` (auto-tightened from the per-beat overlay)

## 8. Prompt copy

- [x] 8.1 In `src/content/copy.en.json`, add `a.prompts.scaffoldOpener = "Learn my favourite recipes from the material provided."` Remove `a.prompts.labels` (orphan from removed labels beats)
- [x] 8.2 In `src/content/copy.en.json`, add `c.prompt2 = "How much time do I save?"`
- [x] 8.3 In `src/App.tsx` `promptKeyFor`: A `scaffold-opener` returns `a.prompts.scaffoldOpener`
- [x] 8.4 In `src/App.tsx` `promptKeyFor`: C `process-optimised` and `impact` return `c.prompt2`
- [x] 8.5 In `src/App.tsx` `isTypingBeat`: include A `scaffold-opener` and C `process-optimised` as typing beats

## 9. Verify

- [x] 9.1 `npm run build` exits 0; layout-lint reports clean
- [x] 9.2 Walk B in stage mode: beat 1 starts with all canonical nodes visible; over ~1.9 s the non-focal ~95 nodes fade to invisible and `ing-fennel`/`ing-celery` lerp inward toward (1240, 880)/(1350, 780); CTA "Ask" fires; beat 2 reads as 5 nodes with the substitute label
- [x] 9.3 Walk C in stage mode: leg2-in arrives at the bolognese viewBox; no intermediate framing renders before the zoom; CTA "Suggest changes" fires
- [x] 9.4 Walk D in stage mode: beat 3 shows ONLY the 5-node substitution cluster; dietary node renders at bolognese's y; zoom viewport is tight
- [x] 9.5 A scaffold-opener types the new prompt; C beat 3 (process-optimised) types `c.prompt2`; C beat 4 (impact) keeps `c.prompt2` as completed text

## 10. Spec sync

- [ ] 10.1 `openspec validate vignette-tightening --strict` reports valid
- [ ] 10.2 `openspec archive vignette-tightening` after the other in-flight changes are also ready
