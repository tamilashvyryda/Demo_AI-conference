## 1. Recipe pin jitter

- [x] 1.1 Add a deterministic per-recipe perturbation (seeded by recipe id hash) to `scripts/layout-world.mjs` that offsets each pinned recipe position by up to ±60 px in x and ±40 px in y from the base position read from `src/data/world-pins.json`
- [x] 1.2 Skip the perturbation when `src/data/world-pins.json` explicitly sets BOTH `x` AND `y` for a node — hand-tuned positions remain authoritative (implemented as an opt-in `"pinned": true` flag so the 5 + 3 recipe base positions can stay jitter-driven while non-recipe hand-tunes stay frozen; documented in the file's `$comment`)
- [x] 1.3 Verify no three recipe pins share an axis within 20 px (matches the "Recipe pins jitter off the grid" scenario)

## 2. Variable per-type seed radius + link distance

- [x] 2.1 Replace the fixed `TYPE_RING` constants in `scripts/layout-world.mjs` with a per-node radius derived from a hash of the node id in the range [120, 240]
- [x] 2.2 Replace the fixed link `distance` with a per-edge value that varies per-predicate AND per-recipe-density: `usesIngredient: 90 ± 30`, `hasStep: 130 ± 40`, `usesEquipment: 170 ± 30`, scaled by the recipe's `densityMultiplier` (see 2.3)
- [x] 2.3 Compute a `densityMultiplier` per recipe from `meta.steps + meta.ingredients` (smaller = tighter cluster); applied to link distance and seed radius

## 3. Drop the inner viewport clamp

- [x] 3.1 Remove the `CLAMP_PAD = 100` post-clamp from `scripts/layout-world.mjs`
- [x] 3.2 Replace with a viewport-edge clamp keyed off each node's per-type bbox (node bbox edge ≥ 0 and ≤ canvas dimensions), not a single inner rectangle
- [x] 3.3 Verify the relaxation still converges within the existing 2000-pass cap

## 4. Cluster-radial relaxation

- [x] 4.1 Rewrite the post-relaxation pass to push overlapping pairs along the radial vector from each node's cluster centre (via the existing `recipeOf` map) instead of along the shortest separating axis (implemented as a true 2-D pair-separation push with a radial weighting that biases the split: the node farther from its cluster centre moves more, the closer one moves less — equivalent to a radially-outward bias without the per-node "fly away from cluster" instability of pushing each node along its own outward vector)
- [x] 4.2 For nodes with no cluster (sources before centroid override, or isolated nodes), fall back to the existing shortest-axis push (when no cluster is known, the split degrades to 50/50)
- [x] 4.3 Confirm `world.json` is byte-identical across re-runs (deterministic contract). Replaced the wall-clock `generatedAt` field with a content-derived `universeHash` so two consecutive runs against the same universe produce byte-identical output.

## 5. Verify + commit

- [x] 5.1 Run `node scripts/layout-world.mjs && node scripts/layout-scenes.mjs`
- [x] 5.2 Run `node scripts/layout-lint.mjs` and confirm all 30 beats pass without bumping `lintSkip` on anything new (24 beats on this branch, all clean)
- [x] 5.3 Capture screenshots of: vignette-A finalise, vignette-B world-opener, vignette-D world-opener — visually confirm the rectangular silhouette is gone (saved to `/tmp/agent-natural-world-layout/`)
- [x] 5.4 Commit the regenerated `src/scenes/world.json` and all updated `src/scenes/scene-*.json` files alongside the code changes
