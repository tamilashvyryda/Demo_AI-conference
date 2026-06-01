## Why

Every vignette currently invents its own world view. Scene B's `world-opener` shows the 5-recipe + dietary + sources subset at scene-b's `computed.positions` — which inherit scene-b's `overrides.positions` (e.g. `recipe-bolognese` pulled to `(450, 450)` for the subgraph layout). The result is that bolognese sits in a visibly *different* spot in B's world view than in C's, D's, or E's. The audience cannot use the world view as a stable reference frame because it isn't stable — it drifts from vignette to vignette.

Two further leaks reinforce the problem:

1. The cadence camera fix (`leg1-out` / `leg1-hold`) pulls the camera back to the world-view viewBox, but with my prior change (`worldViewNodeIds` etc.) the cadence-time visible set is `Recipe + DietaryRule + Source` — which doesn't match what any vignette's `worldView=true` beat actually paints (each beat carries its own `visibleNodes` + `visiblePredicates`). The cadence world view and the per-beat world views look like *different graphs*.
2. Vignette A's `finalise` beat ends on the cumulative ingest reveal, but ingest only mounts entities at scene-A positions; recipes / steps / ingredients / equipment do not appear at the canonical positions they will need to occupy when B/C/D/E paint the world. So the "transition through world view" is the first moment a viewer sees those entities at their canonical home — and it disagrees with what they just saw at A's finalise.

The audience-facing promise the demo lands on is "all this knowledge is in here, and every vignette is a lens into the SAME graph". The implementation contradicts that promise.

## What Changes

- **Define the canonical world.** Every node in `src/data/universe.json` except connectors has a canonical position in `src/scenes/world.json`. That position is the single source of truth for any rendering at world scale.
- **`worldView: true` beats render canonical positions, period.** `scene.overrides.positions` SHALL NOT apply to nodes inside a `worldView` beat. `intent.visibleNodes` controls which canonical nodes paint; positions are read from `world.json`.
- **Cumulative per-source reveal in vignette A.** Each `*-extract` beat in A reveals — at canonical world positions — the entities extracted from that source (recipe + its steps + its ingredients + its equipment + the source itself). By A's `finalise`, the visible set is every canonical node EXCEPT `DietaryRule` (which does not exist for the audience yet).
- **Dietary rules: laid out, invisible.** `DietaryRule` nodes are placed at canonical positions by the world-layout pass but are rendered with `display: none` (or equivalent) for every beat across vignettes A / B / C / D. They become visible during the **D → E cadence**, fading in concurrently with `leg2-in` so the audience reads "E's new contribution" as the rule appears in the spot it always lived in canonically.
- **Zoom-from-worldview node interpolation.** When a `worldView=true` beat has a `zoomTarget` (the post-pause spring destination), nodes that are visible at both the world-view beat AND the next beat SHALL interpolate their position from canonical world → next-beat position in sync with the camera spring. Nodes only at world fade out; nodes only at the next beat fade in at their final positions. The per-node `(fromX, fromY, toX, toY, fromW, fromH, toW, toH)` deltas are precomputed by `scripts/layout-scenes.mjs`; the runtime applies a single shared `t ∈ [0,1]` parameter driven by the same spring that drives the camera. No runtime force, no runtime layout.
- **Cadence visible-set rules** (refining the cadence change):
  - Default: the cadence world view (`leg1-out` + `leg1-hold`) renders every canonical node EXCEPT `DietaryRule`, at canonical positions, with structural edges (`governedBy`, `extractedFrom`, `hasStep`, `usesIngredient`, `usesEquipment`).
  - Exception: when the destination vignette is `e`, `DietaryRule` nodes mount during `leg2-in` (synced with the camera dive) rather than appearing at the cadence midpoint or popping in at beat-fire.
- **Layout-discipline spec update.** The existing "Per-scene layout reflow allowed" requirement is scoped to non-worldView beats. A new requirement codifies "canonical positions for worldView beats". A new requirement codifies "DietaryRule canonical-placement-but-hidden-until-E". A new requirement codifies "zoom-from-worldview node interpolation precomputed".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `layout-discipline` — add canonical-world rules; restrict per-scene reflow to non-worldView beats; add zoom-node-interpolation precompute requirement.
- `demo-experience` — modify cadence visible-set scenarios; add dietary-reveal scenario; add zoom-from-worldview node-motion scenario.

## Impact

- `src/data/loaders.ts` — `worldViewNodeIds` / `worldViewPositions` / `worldViewVisibleEdges` extended to cover all canonical types (not just Recipe/Dietary/Source); a dietary-hidden filter applied at the cadence-default site; new export for per-beat zoom node-transitions consumed by the renderer.
- `src/state/use-scene-state.ts` — cadence override consumes the broader canonical set; D→E branch fades dietary in during `leg2-in`.
- `src/data/resolveFrame` (in `loaders.ts`) — when `beat.worldView` is true, ignore `scene.overrides.positions`; resolve every position from `world.json` directly.
- `src/components/Canvas/Canvas.tsx` — during the zoom-from-worldview spring, interpolate per-node `(x, y, w, h)` using the precomputed deltas; co-time the interpolation with the camera spring.
- `scripts/layout-scenes.mjs` — emit per-beat `nodeZoomTransitions` map for every `worldView+zoomTarget` beat, populated from `world.positions` (from) + the next-beat's positions (to) for nodes visible in both.
- `src/scenes/scene-a.json` — every `*-extract` beat lists extracted-entity ids; the `finalise` beat lists every canonical entity except dietary.
- `src/scenes/scene-b.json` / `scene-c.json` / `scene-d.json` / `scene-e.json` — `world-opener` beats trust canonical positions; any redundant per-beat position artefacts are dropped from `computed.beatPositions`.
- `src/styles/app.css` — DietaryRule hidden-state styling (e.g. `[data-dietary-visible="false"] .node-dietary { display: none }`).
- `openspec/specs/layout-discipline/spec.md` — modified per the change above.
- `openspec/specs/demo-experience/spec.md` — modified per the change above.

## Preserves

The following are unchanged and SHALL NOT regress as a side-effect of this work:

- **Edges sit beneath nodes in z-order** (per `cooking-demo-rebuild`; re-asserted by `fixups: edge z-order` commit `91b3af0`). The new per-node interpolation rides under the same SVG group ordering — `Edges` group BEFORE the `NodeView` group BEFORE the chip-pills group.
- **Determinism** of `world.json` (per `natural-world-layout`'s "Deterministic positions" scenario). This change consumes `world.json` and does not require a particular layout algorithm — the companion change `world-view-force-layout` may change the layout, but `world.json` MUST remain byte-deterministic.
- **Single source of truth for camera frames** (per `cadence`'s "Inter-vignette transitions route through the world view"). The cadence camera continues to spring through `worldViewCamera`; this change refines what nodes paint during that spring, not the camera math itself.
- **Source-card layer** for vignette A (per `vignette-a-two-phase`). The cumulative reveal of recipe + steps + ingredients + equipment happens at canonical world positions WITHOUT disturbing the source-card layer.
