## Context

`scripts/layout-world.mjs` today produces `src/scenes/world.json` via:

1. Read recipe pin base positions from `src/data/world-pins.json` (5 quadrant-centred recipes, jittered ±60×40 per `natural-world-layout`).
2. Pin dietary rules to left rail (`x = 92`), evenly spaced vertically.
3. Pin sources to right rail (later overridden to cluster centroid via post-pass).
4. Seed step positions in a deterministic per-type arc around each recipe pin, radius range [120, 240].
5. Run d3-force with `forceLink` per predicate, `forceManyBody` repulsion `-450`, `forceCollide` with `(typeRadius + 32)`, `forceX/Y` cluster pull strength 0.25 toward each step's owning recipe pin, 800 iterations.
6. Post-relaxation pass: walk every pair, push apart along shortest separating axis if point-distance < `RELAX_PAD = 28`, up to 2000 passes.
7. Source centroid override: each source's `(x, y)` becomes the centroid of its `extractedFrom` neighbours.
8. Clamp every position to canvas viewport.

The output covers Recipe + DietaryRule + Source + Step. It does NOT place Ingredient or Equipment in `world.json`. Per-scene layouts compute their own ingredient/equipment positions inside `layout-scenes.mjs` (organic clustering around each scene's recipe).

This design has three concrete problems for the canonical-world contract:

1. **Ingredients + equipment aren't in `world.json`.** The canonical-world rules (companion change `world-view-canonical`) require every canonical node to have a world position. Status quo cannot satisfy that.
2. **Point-distance collision is insufficient.** Two rectangular nodes can sit at centre-distance 50 with non-overlapping centres but overlapping shapes. The post-relax pad operates on Euclidean distance between node centres, not on actual bbox geometry. With ~102 nodes (a 4× density increase), this becomes visibly broken.
3. **Recipe pins at quadrant centres dominate the silhouette.** Even with jitter, the audience reads the resulting layout as "five clusters arranged in a frame" because that's exactly what the pin pattern produces. Removing the pin grid lets the force pass discover an organic distribution.

## Goals / Non-Goals

**Goals:**

- Place every canonical-set node (every Recipe, DietaryRule, Source, Step, Ingredient, Equipment) at an `(x, y)` in `world.json`.
- Guarantee no axis-aligned bbox overlap between any two canonical-set nodes in the committed `world.json`. The guarantee is structural (proven by the post-pass resolver's termination criterion), not statistical.
- Produce a visibly organic outer silhouette: the bounding rectangle of all canonical nodes differs in aspect ratio from the canvas by ≥ 8%, and the alpha-shape of the populated regions has at least 3 distinct concave indentations (qualitative — visual inspection).
- Be byte-deterministic.
- Run at build time; no runtime layout code.
- Hold ≤ 5 seconds wall-clock on a laptop CPU (so the build remains fast).

**Non-Goals:**

- Not changing the runtime renderer. This is a build-time-only change.
- Not changing connector nodes (Calendar/Pantry/etc.) — they remain UI chrome, not graph nodes.
- Not changing the source-centroid post-pass conceptually — only the inputs (now includes ingredients + equipment among the `extractedFrom`-graph neighbours of each source).
- Not optimising for any one vignette's framing. Per-scene framing is handled downstream in `layout-scenes.mjs`.
- Not introducing a 3D layout or non-Euclidean projection.

## Decisions

**Drop the recipe pin grid by default. Recipes float in the force pass.**
`src/data/world-pins.json` becomes an opt-in hand-tune surface rather than a quadrant template. Hand-pin entries with `"pinned": true` are still honoured (immobile in the force pass). The default recipe entries (no `pinned`) become seed hints only — the force pass treats them as initial positions but lets them move freely.

Alternative considered: keep recipe pins but on a non-grid base layout (e.g. circular arrangement around canvas centre, per `91b3af0`'s octagonal experiment). Rejected because any geometric anchor pattern is detectable at projection scale. The force pass discovering its own anchor distribution produces a truly organic feel.

**Per-node bbox collision radius.**
For each node, the d3-force `forceCollide` radius is computed as:

```js
const bbox = NATURAL_BBOX[node.type];        // { w, h }
const r = Math.max(bbox.w, bbox.h) / 2 + COLLISION_MARGIN;
```

`COLLISION_MARGIN` ≈ 8 px (small visual gap between nodes). This treats every node as a circumscribed circle for the d3-force pass — over-cautious for wide-but-short pills (which become circles of radius ≈ pill.w/2) but never produces overlap; the post-pass tightens against true bbox geometry.

Alternative considered: rectangular collision via a custom `forceRect` implementation. Rejected — d3-force's iterative solver becomes unstable when collisions push along discontinuous bbox normals (e.g. corner-to-edge contact). The circle-then-rectangle two-pass approach converges reliably.

**Post-pass jitter resolver with bbox math.**
After d3-force settles, walk every node pair. Compute axis-aligned bbox overlap as:

```js
const overlapX = Math.max(0, (aW + bW) / 2 - Math.abs(aX - bX));
const overlapY = Math.max(0, (aH + bH) / 2 - Math.abs(aY - bY));
const overlapping = overlapX > 0 && overlapY > 0;
```

For each overlapping pair, push them apart along the axis of MINIMUM penetration depth (the "easiest escape" axis), by half the penetration distance each. Iterate the whole pair-walk; convergence when no overlap detected in a full pass. Cap at 200 iterations; if the cap is reached, fail the script (signal that the d3-force input parameters need tuning, not silently ship an overlapping layout).

Alternative considered: push along the centroid vector (radial outward from each cluster). Rejected because (a) without recipe pins, "cluster centre" isn't well-defined per-node, and (b) the radial push can cause oscillation when a node sits between two clusters.

**Deterministic tie-breaks.**
The resolver walks pairs in stable order (sorted by `(node.id, other.id)` lex). When penetration is equal along both axes, push along the x axis (tie-break on axis is `x`). When two pairs have identical penetration depth, the lower-id pair is resolved first. These deterministic choices keep the output byte-identical across runs.

**Stronger structural edge attractions.**
Edge forces by predicate:
- `hasStep`: distance 80, strength 0.6 (steps cluster tightly around their recipe)
- `usesIngredient`: distance 70, strength 0.5 (ingredients pull in toward their owning step)
- `usesEquipment`: distance 100, strength 0.4 (equipment slightly further)
- `extractedFrom`: distance 150, strength 0.3 (sources orbit their recipe's cluster)
- `governedBy`: distance 200, strength 0.2 (dietary rules adjacent but distinct)
- `canSubstituteFor`: distance 120, strength 0.15 (substitution pairs sit somewhat near each other)

Density multipliers per recipe (per the existing `natural-world-layout`) still apply, scaling these distances.

Alternative considered: uniform link distance + rely purely on collide for spacing. Rejected — uniform link distance produces visibly identical inter-cluster spacing, which itself reads as artificial.

**Ingredients + equipment placement.**
These nodes have no canonical world position today. The force pass seeds each at a random offset (±50 px) from the centroid of its `usesIngredient`/`usesEquipment` edges' step endpoints. The force pass then settles them. After convergence, each ingredient sits between/near the steps that use it; each equipment sits near its using steps but slightly further out (per the link-distance asymmetry).

The "same ingredient used by multiple recipes" case (e.g. `ing-onion` appears in bolognese, sisig, etc.) means the ingredient settles at a centroid-of-using-steps which may be far from any one recipe cluster. That's OK — at world-view scale the audience reads the dense interconnection; per-vignette beats already render their own per-step ingredient chip instances (the `chipInstances` mechanism for process scenes) so the world-position of `ing-onion` doesn't need to be near any one usage.

**Source centroid post-pass extended to canonical-graph neighbours.**
The source-centroid override remains. Inputs now include ingredients + equipment that the source's recipe(s) use, because those are part of the `extractedFrom`-graph reachability. Concretely: `source-blog` extractsFrom `recipe-pasta-fennel`; the post-pass computes the centroid over `recipe-pasta-fennel`, all 6 of its steps, all 9 of its ingredients, and both of its equipment. The result: sources sit deeper inside their cluster than today (where the centroid was only over recipe + steps).

**Layout-lint extension.**
`scripts/layout-lint.mjs` adds a `lintWorldJson()` step run before any per-scene lint. The check:

```js
for (const [aId, aPos] of Object.entries(world.positions)) {
  for (const [bId, bPos] of Object.entries(world.positions)) {
    if (aId >= bId) continue;
    if (bboxOverlap(aId, aPos, bId, bPos) > 0) {
      fail(`world.json bbox overlap: ${aId} ⟷ ${bId}`);
    }
  }
}
```

If `world.json` has no overlap, the per-scene checks become structurally easier (the canonical positions are guaranteed clean; per-scene drift is the only failure surface).

## Risks / Trade-offs

[**Removing recipe pins might cause clusters to drift into corners or pile in the centre.**] → mitigation: a weak `forceX(canvas.w/2, 0.02) + forceY(canvas.h/2, 0.02)` centre gravity keeps the overall mass centred; the per-edge attractions plus collision provide the structural anchoring. If clusters still drift visibly off-centre in dev, increase the centre-gravity strength.

[**With ~102 nodes packed inside 1700×980, collision-based layouts can take many iterations to converge.**] → mitigation: 800 d3-force iterations (current) plus ≤ 200 post-pass iterations = ≤ 1000 total iterations on a 102-node graph. Each iteration is O(n²) ≈ 10k pair checks. At ~10μs per pair check, that's ~100ms per iteration × 1000 = 100s worst case. Empirically expect ~5–15s based on d3-force convergence rates at this scale. Cap the build at 30 seconds (fail the script if exceeded).

[**Ingredient placement at "centroid of using steps" can put an ingredient FAR from any one step when the ingredient is shared.**] → mitigation: this is intentional. At world-view scale the audience reads "lots of inter-recipe connections" rather than "ingredient lives in recipe X's cluster". Per-vignette chip instances handle the legibility for closer beats.

[**The post-pass jitter resolver could fail to converge in 200 iterations on pathological inputs.**] → mitigation: failure is loud (script exits non-zero). The fix in that case is to tune d3-force parameters (more iterations, stronger collide) and re-run. The post-pass should not be a band-aid for unconverged d3-force.

[**Source centroid over the larger neighbour set may place sources FAR from their recipe pin.**] → mitigation: sources sit at the geometric centre of their cluster. With more cluster members, the centroid is more stable — less "edge of cluster", more "middle". This actually improves the source-on-cluster-card visual semantics.

[**Hand-pinning a node via `"pinned": true` while the rest float might leave the pinned node orphaned (no nearby cluster).**] → mitigation: hand-pins are an escape hatch; layout-lint surfaces resulting overlaps; the designer who set the pin is responsible for choosing a position that doesn't conflict. Default flow uses no pins.

[**The output `world.json` will not be diffable in a useful way across this change — every position changes substantially.**] → mitigation: by intent. The commit message should call out that `world.json` is a regenerated artifact, not a logical-diff target. Reviewers should focus on the script logic + the rendered before/after screenshots, not the JSON diff.
