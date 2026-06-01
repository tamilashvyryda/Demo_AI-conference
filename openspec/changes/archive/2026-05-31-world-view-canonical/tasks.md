## 1. Canonical visible-set membership

- [ ] 1.1 Define `CANONICAL_NODE_TYPES = ['Recipe', 'DietaryRule', 'Source', 'Step', 'Ingredient', 'Equipment']` in `src/data/loaders.ts`; derive `canonicalWorldNodeIds` (every node in `universe.json` whose type is in that set, in stable iteration order)
- [ ] 1.2 Extend `worldViewNodeIds` / `worldViewPositions` / `worldViewVisibleEdges` to span the full canonical set (steps + ingredients + equipment + recipes + sources; dietary placed but flagged hidden) — companion change `world-view-force-layout` ensures `world.positions` has entries for all of them
- [ ] 1.3 Add `dietaryNodeIds` export (subset of canonical, all `DietaryRule` nodes) so the renderer can toggle dietary visibility independently of the visible-node-id list
- [ ] 1.4 Extend `worldViewVisibleEdges` to include `hasStep`, `usesIngredient`, `usesEquipment` (in addition to `governedBy` + `extractedFrom`); both endpoints must be in the canonical visible set OR the edge is excluded

## 2. resolveFrame respects worldView=true canonical-positions rule

- [ ] 2.1 In `src/data/loaders.ts` `resolveFrame`, when `beat.worldView === true`: skip the `scene.overrides.positions` merge for this beat; build positions exclusively from `world.positions` for every entry in `beat.visibleNodes`
- [ ] 2.2 Use `NATURAL_BBOX` defaults (mirrored from `scripts/layout-scenes.mjs`) to fill `w`/`h` for world-view position entries; assert at build time that every canonical node has both `(x, y)` in `world.positions`
- [ ] 2.3 When `beat.worldView === true`, derive `visibleEdges` against world positions (the structural-edges set above), bypassing per-scene `visiblePredicates` curation
- [ ] 2.4 Add a unit-style assertion in `loaders.ts` (or a script under `scripts/`) that for each scene's worldView beat, `frame.positions` matches `world.positions` for every visible node (no drift)

## 3. Cadence midpoint paints canonical (extends prior cadence change)

- [ ] 3.1 In `src/state/use-scene-state.ts`, replace the prior issue-#1 narrow override (Recipe + DietaryRule + Source) with the full canonical visible set (steps + ingredients + equipment + recipes + sources, dietary excluded)
- [ ] 3.2 Compute `dietaryVisible` boolean from `(vignetteId === 'e' && transitionState === 'idle') || (transitionState === 'leg2-in' && destinationVignetteId === 'e')`
- [ ] 3.3 Expose `dietaryVisible` + `dietaryOpacityProgress` (for the leg2-in fade animation) on the `SceneState` return
- [ ] 3.4 Track `destinationVignetteId` (the target of an in-flight `jumpVignette`) so leg2-in can know whether dietary should fade in

## 4. Renderer: dietary visibility + zoom-from-worldview node interpolation

- [ ] 4.1 In `src/components/Canvas/Canvas.tsx`, render `DietaryRule` nodes with `opacity = dietaryOpacity` (0 in vignettes A/B/C/D + cadence midpoints; springs 0→1 during leg2-in to E; 1 in vignette E) AND `pointer-events: none` when `dietaryOpacity < 1`
- [ ] 4.2 Read `frame.nodeZoomTransitions` (a new field on `ResolvedFrame`); when the cadence is `idle` AND the post-pause zoom spring is firing, derive `t = (cameraW - worldW) / (targetW - worldW)` from the camera spring and apply `lerp(from, to, t)` to each node listed in `nodeZoomTransitions`
- [ ] 4.3 Apply the interpolation BEFORE the existing `<NodeView position={pos}>` render — replace `pos = positions[id]` with `pos = nodeZoomTransitions[id] ? lerp(from, to, t) : positions[id]`
- [ ] 4.4 For nodes visible at world-view but NOT in the next beat (not in `nodeZoomTransitions`), apply opacity 1 → 0 along the same `t` so they fade out as the zoom progresses
- [ ] 4.5 For nodes in the next beat but NOT in the world-view beat, do NOT interpolate during the zoom; they appear at their final positions when the next beat fires (existing `AnimatePresence` mount)
- [ ] 4.6 Verify edge z-order discipline still holds (`91b3af0`): the `<Edges>` group renders BEFORE any `NodeView`; chip-edge layer's `renderPart="edges"` still fires before the node group

## 5. Per-source progressive reveal in vignette A

- [ ] 5.1 Define `recipeExtractionList(recipeId)` in `src/data/loaders.ts` (or a build-time helper in `scripts/layout-scenes.mjs`): returns `[recipeId, ...stepsFor(recipeId), ...ingredientsFor(recipeId), ...equipmentFor(recipeId), sourceOf(recipeId)]`
- [ ] 5.2 In `scripts/layout-scenes.mjs`, build vignette A's `*-extract` beats' `visibleNodes` as the cumulative union of `recipeExtractionList` for every source revealed up to and including that beat
- [ ] 5.3 Mark vignette A's `*-extract` beats with `worldView: true` so canonical positions apply (consequence: scene-A no longer carries its own organic-extract layout for these beats)
- [ ] 5.4 Update `src/scenes/scene-a.json`'s `finalise` beat to declare its `visibleNodes` as `canonicalSet \ DietaryRule` (or use `visibleNodes: null` + intent default if the build can guarantee that resolves to the canonical set minus dietary)
- [ ] 5.5 Verify each `*-extract` beat's new visibility renders cleanly: source-card on top, extracted entities mounting at canonical positions in the camera frame (the camera framing for each beat may need to widen to the source's canonical cluster bbox)
- [ ] 5.6 Drop vignette A's bespoke `*-extract` layout code in `scripts/layout-scenes.mjs` (organic per-source clusters around source-card positions); the new flow renders at canonical positions directly

## 6. B/C/D/E world-openers use canonical visible set

- [ ] 6.1 Replace each `world-opener` beat's `visibleNodes` array with the canonical set minus dietary (per `Same canonical world across openers`). Cleanest: set `visibleNodes: null` and have `resolveFrame` auto-fill from `canonicalWorldNodeIds \ dietaryNodeIds` when `beat.worldView === true` AND `visibleNodes === null`
- [ ] 6.2 Vignette E's `world-opener`: `visibleNodes` = canonical set INCLUDING dietary (or rely on the resolver's vignette-E branch to include dietary)
- [ ] 6.3 Move each vignette's existing per-vignette focus to `focalCluster` (already done for B/D/E in commit `1e938c9`; verify it still dims correctly with the broader visible set)
- [ ] 6.4 Drop the per-beat `visiblePredicates` overrides on world-opener beats; the canonical-edge filter (task 2.3) governs them

## 7. layout-scenes.mjs emits nodeZoomTransitions

- [ ] 7.1 After computing per-beat positions + zoomTargets, for each beat with `worldView: true` AND non-null `zoomTarget` AND non-empty `focalCluster`:
  - look up the NEXT beat in the same scene (if any; otherwise NULL — no zoom transition needed)
  - for each node id visible in BOTH beats: emit an entry `{ fromX, fromY, fromW, fromH, toX, toY, toW, toH }` where `from*` is from `world.positions` + `NATURAL_BBOX`, `to*` is from the next beat's resolved positions
- [ ] 7.2 Write `computed.nodeZoomTransitions[beatId]` to the scene JSON
- [ ] 7.3 Skip nodes not in the next beat (they fade out, not interpolate); skip nodes not in the world-view beat (they fade in at next-beat fire, not during zoom)

## 8. CSS + visibility infrastructure

- [ ] 8.1 In `src/styles/app.css`, add `.node-dietary[data-visible="false"] { opacity: 0; pointer-events: none; }` (or similar — co-existing with framer-motion opacity props)
- [ ] 8.2 Confirm framer-motion's `motion.g` for DietaryRule respects the `opacity` style override; if needed, wire opacity through framer-motion's `animate` prop driven by the cadence-state hook

## 9. Lint

- [ ] 9.1 Extend `scripts/layout-lint.mjs` with a `world.json position parity` check: for every scene + every `worldView: true` beat, every `(x, y)` for a visible node SHALL equal `world.positions[id]` (no per-scene drift)
- [ ] 9.2 The existing world-view-beat overlap exemption stays in place
- [ ] 9.3 Add a check: for vignette A's `*-extract` beats (now `worldView: true`), the cumulative `visibleNodes` matches the algorithmic cumulative union (catches divergence between hand-edited scene file and the build's expectation)
- [ ] 9.4 Add a check: every `worldView: true` beat with a non-null `zoomTarget` + non-empty `focalCluster` has a corresponding `computed.nodeZoomTransitions[beatId]` entry

## 10. Verify

- [ ] 10.1 `node scripts/layout-world.mjs` (after `world-view-force-layout` change lands) and `node scripts/layout-scenes.mjs`
- [ ] 10.2 `node scripts/layout-lint.mjs` clean (all new checks above + existing)
- [ ] 10.3 Walk the demo in stage mode and visually confirm: same recipe in the same spot at every world view (A finalise, B opener, C opener, D opener, E opener, cadence midpoints between every pair)
- [ ] 10.4 Specifically confirm bolognese position is identical at B's world-opener as at the cadence midpoint going INTO B (no override leak)
- [ ] 10.5 Confirm dietary nodes are completely invisible in A/B/C/D (DOM-assert: query for `[data-node-type="dietary"]` elements and verify their computed opacity is 0)
- [ ] 10.6 Confirm dietary nodes fade in DURING leg2-in to E (capture-mode frame at midway through leg2-in shows dietary at opacity ~0.5)
- [ ] 10.7 Confirm zoom-from-worldview node interpolation: at midway through the post-pause zoom spring on B's world-opener, the bolognese node sits at a position visibly between `(841, 484)` and `(450, 450)`

## 11. Spec sync

- [ ] 11.1 After implementation, archive this change via `openspec archive world-view-canonical`; the canonical specs at `openspec/specs/layout-discipline/spec.md` and `openspec/specs/demo-experience/spec.md` are updated by that pass
- [ ] 11.2 The earlier `natural-world-layout` change is NOT superseded by this one — it remains the spec record for the layout-pass refinements done in commit `5d21a06`. The companion `world-view-force-layout` change replaces `natural-world-layout`'s algorithm.
