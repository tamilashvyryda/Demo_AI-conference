## Why

The world layout produced by the previous `natural-world-layout` change is *less* rectangular than its predecessor but still reads as rectangular at projection scale. Three reasons:

1. **Recipe pins are still anchored on a 2×3 grid** (with deterministic ±60×40 jitter applied per recipe). The jitter breaks strict alignment but the audience still perceives the underlying 2×3 quadrant structure because the jitter range is small relative to canvas dimensions (1700×980).
2. **Per-type seed radii (120–240) produce mostly-concentric satellite rings around each pin.** Variable distance widens the rings but they remain rings — concentric-around-each-pin structure dominates the visual.
3. **The post-relax pad operates on point-distance with a fixed `RELAX_PAD = 28`, not on actual bbox overlap.** A wide step pill (92×22) and a tall recipe card (200×56) at distance 50 have point-distance > 28 but their bboxes can still overlap. The result: a layout that lints clean on point-overlap but visibly overlaps node SHAPES at the projection.

Add to that: the companion change `world-view-canonical` raises the canonical visible-set from ~23 nodes (recipes + dietary + sources) to ~102 nodes (the above plus all 35 steps + all 37 ingredients + all 7 equipment). The existing layout pass doesn't place ingredients or equipment at all (only recipes, dietary, sources, and steps have entries in `world.positions`). The current layout cannot satisfy the canonical-world contract.

The audience-facing requirement: **the world view reads as an organic knowledge-graph blob, not as a wireframe diagram of clusters arranged in a frame, AND no two node shapes visibly overlap.** That requires both a different placement algorithm AND a stronger overlap-resolution pass.

## What Changes

- **Drop the recipe-pin grid from `src/data/world-pins.json`.** Hand-pins for individual nodes remain supported as opt-in via `"pinned": true`, but the default flow no longer anchors recipes at quadrant centres. Recipes float in the force pass alongside ingredients, equipment, and steps.
- **Extend the canonical universe coverage in `scripts/layout-world.mjs`.** The script SHALL place every node whose type is in the canonical set (`Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`). Today only recipes, dietary (rail-pinned), sources (rail then centroid), and steps are placed; ingredients + equipment SHALL also receive `(x, y)` entries.
- **Replace the post-relax pad with bbox-aware collision.** The d3-force `collide()` force SHALL use a per-node radius derived from the node's bounding box (`radius = max(bboxW, bboxH) / 2 + margin`). After d3-force converges, a deterministic post-pass SHALL detect any remaining axis-aligned bbox overlaps and iteratively nudge offending pairs apart along the bbox-separation vector; the resolver SHALL converge in ≤ 200 iterations.
- **Stronger edge attractions for structural relationships.** `hasStep`, `usesIngredient`, `usesEquipment`, and `extractedFrom` link forces pull related nodes together; combined with collision, the layout naturally clusters per-recipe satellites around their recipe without needing pin anchors.
- **Deterministic still.** A fixed seed threads through every random component (initial positions, jitter, post-pass tie-breaks). Two runs against the same `universe.json` produce byte-identical `world.json`.
- **Layout-lint extends to `world.json` itself.** A new lint check verifies no bbox overlap among canonical-set nodes in the committed `world.json`, independent of the per-scene checks. This catches drift between the layout pass and the rendered output.
- **Outer silhouette measurement codified.** A scenario asserts the layout's bounding-rectangle aspect ratio differs from the canvas aspect ratio by a measurable threshold (the silhouette is not flush against canvas edges; it leaves visible "ragged" outline).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `layout-discipline` — modify "World view from compile-time d3-force" requirement to cover the broader canonical set; modify "Pinned anchors honoured" to remove recipe-pin default; add "Bbox-aware no-overlap" requirement.

## Impact

- `scripts/layout-world.mjs` — significant rewrite: drop recipe pin grid, add ingredient + equipment placement, swap point-distance collision for bbox collision, add post-pass jitter resolver with hard no-overlap guarantee.
- `src/data/world-pins.json` — recipe entries become non-authoritative (kept as seed hints if non-empty); the `"pinned": true` opt-in still works for any node that genuinely must be at a fixed coordinate.
- `src/scenes/world.json` — rewritten with positions for all ~102 canonical nodes; the geometric layout changes substantially (recipes no longer at quadrant centres).
- `scripts/layout-scenes.mjs` — re-runs naturally; per-scene `computed.positions` regenerate from the new `world.json` for any node that derives from world coords (in particular the per-source-card centroid logic still applies but anchors shift).
- `scripts/layout-lint.mjs` — adds `lintWorldJson()` step that runs the bbox-overlap check against `world.json` before the per-scene checks; surfaces any overlap in the canonical layout immediately rather than waiting for a per-scene failure.
- `openspec/specs/layout-discipline/spec.md` — modified.

## Preserves

- **Determinism.** `world.json` SHALL remain byte-identical across re-runs against the same universe. The new seed threads through every random component; the post-pass jitter resolver uses a deterministic tie-break.
- **Runtime independence.** No d3-force in the browser bundle; the layout pass runs at build time only.
- **Hand-pin opt-in.** `"pinned": true` entries in `src/data/world-pins.json` still take effect; the force pass treats them as immobile constraints.
- **Source nodes at cluster centroid.** The post-layout source-centroid override (per `cooking-demo-rebuild`'s "Source node world position = cluster centroid") still runs; with the broader canonical set the centroid is computed over the recipe + its steps + ingredients + equipment (every `extractedFrom`-graph neighbour of the source).
- **Per-scene focal padding.** The per-scene `intent.focalPadding` continues to drive camera framing in `layout-scenes.mjs`; this change is upstream of camera computation.
