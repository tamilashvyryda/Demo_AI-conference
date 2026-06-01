## Context

The current world layout (in `scripts/layout-world.mjs`, last meaningfully revised in `cooking-demo-rebuild`) takes 66 nodes and produces a viewable graph through five mechanisms layered on each other:

1. Recipe pins from `src/data/world-pins.json` at exact (320, 220), (1180, 220), (850, 500), (320, 780), (1180, 780).
2. Dietary rules pinned at left rail `x=92`, evenly spaced.
3. Sources pinned at right rail `x=1665`, evenly spaced (later moved to cluster centroids by a post-pass).
4. d3-force with deterministic radial seeding of satellites in a 110–220 px arc around each recipe, cluster pull at `forceX/forceY` strength 0.25, charge `-450`, link strength 0.4, collide radius `(type-radius + 32)` with 12 iterations.
5. A post-relaxation pass that walks every node pair and pushes them apart along the dominant separating axis until no overlap with `RELAX_PAD = 28`, plus a hard `CLAMP_PAD = 100` inner viewport clamp.

The result reads as a 2×3 grid because (a) the recipe pins ARE a grid, (b) per-type radial seeding produces concentric satellite rings around each pin, and (c) the inner clamp draws every overflow back to a rectangular boundary. The post-relaxation also tends to align pairs on grid axes because it pushes along the SHORTEST separating axis.

Two earlier attempts informed this:
- The pre-cooking-demo HR layout (HR domain) used pure d3-force without pin staggering and produced an organic blob, but layout-lint constantly failed because clusters drifted into each other.
- The current rebuild went hard the other direction: pin everything, post-relax mechanically. Fixed the lint failures but lost the organic feel.

The right answer is in between: pinned anchors for predictability + organic per-cluster shape, with relaxation that respects centroid direction rather than grid axes.

## Goals / Non-Goals

**Goals:**

- World view's outer silhouette reads as a natural blob, not a rectangle.
- Recipe-cluster shapes vary visibly between recipes (Bolognese ≠ Apfelkuchen ≠ Tomatensuppe at a glance).
- Layout remains deterministic and re-runnable (`world.json` byte-identical across runs).
- Layout-lint continues to pass on all scenes' non-`worldView` beats (no regression).
- Source nodes still settle at their cluster centroid (per the `cooking-demo-rebuild` amendment that's already merged).
- The 600+ms world-opener beat of vignettes B/C/D/E continues to render legibly at projection scale.

**Non-Goals:**

- Not changing scene layouts (`layout-scenes.mjs`); only `layout-world.mjs` and `world-pins.json`.
- Not changing the universe (`src/data/universe.json`); same 66 nodes.
- Not changing the renderer; positions come in via `world.json` like today.
- Not introducing runtime force / animation of the world layout — still one-shot offline.
- Not breaking the `worldView` lint exemption; that exemption was added because the world view legitimately tolerates pile-up. With the natural layout it should rarely need to fire, but the exemption stays.

## Decisions

**Recipe pins jitter off the 2×3 grid via a deterministic per-recipe perturbation.**
Each recipe's pin gets an offset of approximately ±60 px in x and ±40 px in y from its current value, derived from a hash of the recipe id (so re-runs produce identical positions). This breaks the visible-grid symmetry without abandoning the "each cluster has a quadrant" structure. Alternative considered: free-place recipes via force-only — rejected because cluster overlaps return.

**Per-type radial seeding becomes per-type variable-distance link force.**
The deterministic angular seeding stays (it keeps satellites visually grouped by type within each cluster), but the seed radius varies per node based on a hash of its id, in the range [120, 240]. This produces organic outer silhouettes per cluster instead of clean concentric rings. The force layout's link distance per predicate also widens: `usesIngredient: 110 → 90 ± 30`, `hasStep: 150 → 130 ± 40`, `usesEquipment: 150 → 170 ± 30`. Different link distances for different predicates means equipment sits at a different ring from ingredients, naturally.

**Drop the inner viewport clamp.**
The `CLAMP_PAD = 100` post-clamp was a safety net that pulled overflow back to a rectangle. Replace with: only clamp absolute viewport bounds (`PADDING = 8`), so the outer silhouette is whatever d3-force + relaxation produce, naturally ragged. The renderer's `?` camera framing in scenes still uses `intent.focalPadding`, so vignette-specific framing is unaffected.

**Post-relaxation pushes radially-outward-from-cluster-centre instead of along the shortest axis.**
For each colliding pair, compute the vector from the cluster centroid (recipe pin) toward each node; push each node along its outward vector by the overlap amount. This avoids the grid-alignment artifact where pairs always separate along x or y. Pairs near the cluster edge get pushed farther out; pairs at the centre get pushed apart laterally.

**Vary cluster density via per-recipe link-distance multiplier.**
Bolognese is a 7-step recipe with 9 ingredients — its cluster should breathe; multiplier 1.15. Tomatensuppe is 2-step with 5 ingredients — its cluster should be tight; multiplier 0.85. Apfelkuchen sits in the middle. This is read from per-recipe metadata already in the universe (`meta.steps` + `meta.ingredients`), so no new data input.

**Keep the existing `extractedFrom`-centroid post-pass for sources.**
The "source node lives at its cluster centroid" requirement (from cooking-demo-rebuild §14) is preserved. With recipe pins now jittered, source centroids will also shift — but the spec-level contract ("centroid of extractedFrom neighbours") stays exact.

## Risks / Trade-offs

[**Jittered recipe pins might collide with the dietary rail or canvas edge**] → mitigation: the per-recipe offset is computed AFTER the base pin, and clamped to `[180, CANVAS.w-180]` × `[150, CANVAS.h-150]` so the rail clearance is preserved.

[**Variable link distances + relaxed clamp might let large clusters overlap each other**] → mitigation: the cluster-radial-outward relaxation naturally pushes each cluster's overflow into the gaps between clusters; layout-lint still enforces no overlap for non-`worldView` beats. Worst case the `worldView` exemption catches the cumulative reveal in scene-a/finalise.

[**Re-running `layout-world.mjs` produces different positions than the committed `world.json`**] → mitigation: by spec ("Deterministic positions"), the new script SHALL still be byte-deterministic. The seed RNG threads through the perturbations explicitly so two runs produce identical output.

[**A more organic layout might make some scene-B/C subgraph zoom-ins read worse if their visible-node subset spreads more**] → mitigation: scenes use `intent.focalPadding` to frame; the per-scene `computed.cameras` regenerate from the new positions; visual review in dev mode after re-running both scripts.

[**The `world-pins.json` file becomes less useful as a manual hand-tune surface if pins jitter algorithmically**] → mitigation: keep `world-pins.json` as the BASE positions; the perturbation is applied on top. Hand-overrides still win — set `x`/`y` exactly and the jitter for that recipe is skipped.
