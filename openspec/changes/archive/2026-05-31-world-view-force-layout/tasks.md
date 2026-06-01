## 1. Extend `scripts/layout-world.mjs` to cover canonical universe

- [ ] 1.1 Add ingredient + equipment nodes to the input set for the d3-force pass (currently only recipes + dietary + sources + steps are read)
- [ ] 1.2 For each ingredient, seed initial position as the mean of its using-step positions (with a small ±50 px random jitter from the seeded RNG) — falls back to canvas centre if no using-step exists yet
- [ ] 1.3 For each equipment, same as 1.2 (seed at mean-of-using-step)
- [ ] 1.4 Verify the output `world.positions` contains an entry for every node in the universe whose type is in `['Recipe', 'DietaryRule', 'Source', 'Step', 'Ingredient', 'Equipment']`; assert at end of script

## 2. Drop the recipe-pin quadrant grid

- [ ] 2.1 In `scripts/layout-world.mjs`, change recipe handling: read `world-pins.json` entries; if `"pinned": true`, pin (immobile); otherwise treat the `(x, y)` as a seed only (initial position, let d3-force move it)
- [ ] 2.2 In `src/data/world-pins.json`, remove the `(x, y)` entries for the 8 recipes (or leave them as seeds but DO NOT set `"pinned": true`); keep dietary rail-pinning intact for the initial pass (the centre-gravity + force pass will distribute them but the rail seed is a reasonable starting point)
- [ ] 2.3 Confirm the force pass actually moves recipes (no recipe ends in its initial-seed position; sanity check via diff against pre-change `world.json`)

## 3. Replace per-type collide with per-node bbox collide

- [ ] 3.1 Remove `TYPE_RING` / per-type collision radius constants; replace with per-node `radius = max(NATURAL_BBOX[node.type].w, NATURAL_BBOX[node.type].h) / 2 + COLLISION_MARGIN`
- [ ] 3.2 Set `COLLISION_MARGIN = 8` (constant); adjust if visual review shows nodes too tightly packed
- [ ] 3.3 Verify d3-force converges with the new collide (≤ 800 iterations)

## 4. Stronger structural edge attractions

- [ ] 4.1 Configure d3-force link forces per predicate:
  - `hasStep`: distance 80, strength 0.6
  - `usesIngredient`: distance 70, strength 0.5
  - `usesEquipment`: distance 100, strength 0.4
  - `extractedFrom`: distance 150, strength 0.3
  - `governedBy`: distance 200, strength 0.2
  - `canSubstituteFor`: distance 120, strength 0.15
- [ ] 4.2 Apply per-recipe density multiplier (from `meta.steps + meta.ingredients`) to the within-cluster distances (hasStep / usesIngredient / usesEquipment edges of that recipe's chain)
- [ ] 4.3 Add weak centre gravity: `forceX(canvas.w / 2, 0.02)` + `forceY(canvas.h / 2, 0.02)` on every non-pinned node

## 5. Post-pass jitter resolver (bbox-aware)

- [ ] 5.1 Implement `resolveBboxOverlaps(positions, bboxes, maxIters = 200)`:
  - Walk every node pair in stable order (sorted by `(idA, idB)` lex)
  - For each pair with axis-aligned bbox overlap > 0: compute penetration along x AND y; push along axis of MINIMUM penetration depth; half the push per node
  - Iterate the full pair-walk until a pass detects zero overlaps
  - If `maxIters` reached, exit non-zero with diagnostic listing the worst residual overlap
- [ ] 5.2 Tie-break: when penetration depths are equal, prefer x axis; when two pairs have identical penetration, resolve lex-min pair first; document these as the determinism contract
- [ ] 5.3 Apply the post-pass AFTER d3-force convergence + AFTER the source-centroid override (so the post-pass also fixes any overlap the centroid override introduces)
- [ ] 5.4 Verify the script exits 0 on the current universe (no overlap after the pass)

## 6. Source centroid post-pass extended to canonical graph

- [ ] 6.1 In the existing `extractedFrom`-centroid override, compute the centroid over ALL `extractedFrom`-graph neighbours (recipe + steps + ingredients + equipment), not just recipe + steps
- [ ] 6.2 Re-run the post-pass jitter resolver AFTER the centroid override (sources may now sit on top of cluster members)

## 7. Layout-lint extension for world.json

- [ ] 7.1 In `scripts/layout-lint.mjs`, add `lintWorldJson()`: read `world.json`; for every pair of entries, compute axis-aligned bbox overlap using `NATURAL_BBOX` for each node type; fail the build if any pair has overlap > 0 (no padding tolerance — the layout pass already guarantees zero)
- [ ] 7.2 Run `lintWorldJson()` BEFORE the per-scene lint loop so an `world.json` issue surfaces immediately
- [ ] 7.3 Source nodes are subject to the same no-overlap rule (no exemption — sources sit at cluster centroid but the centroid is rare collision with another node thanks to the post-pass)

## 8. Verify

- [ ] 8.1 Run `node scripts/layout-world.mjs`; confirm exit 0; confirm `world.json` byte-stable across two consecutive runs
- [ ] 8.2 Run `node scripts/layout-scenes.mjs`; confirm exit 0
- [ ] 8.3 Run `node scripts/layout-lint.mjs`; confirm `lintWorldJson()` passes (zero overlap in world.json)
- [ ] 8.4 Capture a screenshot of vignette A's `finalise` beat (which now reveals the full canonical world per `world-view-canonical`) and visually confirm the silhouette reads as organic, not rectangular
- [ ] 8.5 Capture screenshots of B/C/D/E `world-opener` beats and confirm the painted graph is identical to A's finalise (per `world-view-canonical`'s same-canonical-across-openers rule)
- [ ] 8.6 Confirm wall-clock build time stays under 5 seconds (script + scene-layout + lint)

## 9. Spec sync

- [ ] 9.1 After implementation, archive this change via `openspec archive world-view-force-layout`; canonical spec at `openspec/specs/layout-discipline/spec.md` updates
- [ ] 9.2 The `natural-world-layout` change becomes algorithmically superseded by this one — but its scenarios (organic silhouette, cluster-radial relaxation) remain valid as motivating prior art; the new spec scenarios narrow the requirement (bbox-aware, hard no-overlap, canonical universe coverage)
