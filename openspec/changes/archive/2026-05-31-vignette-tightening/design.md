## Why these two new Beat fields (vs ad-hoc patches)

Both `positionOverrides` and `fadeNonFocalOnZoom` look small but address structural problems that previously forced ugly workarounds:

### `positionOverrides` solves layout-regen erasure

Per-beat coord nudges I'd put directly into `computed.beatPositions` or `computed.cameras` got wiped by the next `npm run build`. The script regenerates the `computed` block from scratch. Workarounds I considered and rejected:

- **Use `scene.overrides.positions`.** Applies to ALL non-worldView beats, not just the target beat. D classified (beat 2) and substituted (beat 3) both render the dietary node; we want different y values per beat.
- **Special-case the script for known beats.** Encodes per-beat magic numbers in the build script, gets stale fast.
- **Author the script's input via a sidecar file.** Splits the beat's render data across two files for no benefit.

A per-beat input field on `Beat` (in the scene JSON itself) is the minimal, scene-local way to make per-beat positions survive regen. The runtime reader (`loaders.ts`) already supports `beatPositions` so no consumer-side change is needed.

### `fadeNonFocalOnZoom` solves the "no real zoom, so no `zoomT`" gap

The existing `zoomT` mechanism (camera-spring-derived progress, drives `nodeZoomTransitions` lerp) silently degrades to 0 when a beat's `zoomTarget === camera`. B beat 1 hit exactly that case after we widened beat 1's viewBox to match beat 2's wider framing (so the world-graph isn't cropped when the cadence drops in). Workarounds I considered:

- **Re-narrow the beat-1 viewBox.** Would have re-introduced a visible camera widening between beat 1 and beat 2, which the spec round-2 explicitly removed.
- **Wrap the dimmed nodes in `motion.g animate={{opacity: 0}}`.** Animates correctly but fires on EVERY focal-cluster beat, including beats where dimming-not-fading is the right read. Needs an opt-in flag.
- **Always run a phantom zoom delta to force `zoomT` to animate.** Fragile and confusing — the camera doesn't actually move, but `zoomT` reads as if it did.

A mount-driven `beatT` spring (same 600 ms delay + 1300 ms duration as `zoomT`) merged via `progressT = max(zoomT, beatT)` means:
- Beats with a real zoom: both signals animate in lockstep, output identical.
- Beats without: `beatT` carries the lerp + fade. `nodeZoomTransitions` for ingredient inward-fly still work; the fade fires per the new flag.

## Why beat 3 of D drops `canSubstituteFor` but adds `usesIngredient`

The substitution story reads as: "recipe USES beef-mince today; we WANT vegetarian; here's the SUBSTITUTION reified". Three relationships matter:

1. `recipe-bolognese -[usesIngredient]-> ing-beef-mince` — the BEFORE state. Without this edge ing-beef-mince looks orphaned from bolognese.
2. `recipe-bolognese -[hasSubstitution]-> sub-bolognese-meat -[from]-> ing-beef-mince -[to]-> ing-lentils -[reason]-> dietary-partner-vegetarian` — the substitution path.
3. `dietary-partner-vegetarian -[governedBy]-> recipe-bolognese` — the constraint that triggered the substitution.

`ing-lentils -[canSubstituteFor]-> ing-beef-mince` is information already encoded in `sub-bolognese-meat`'s `from`/`to` pair. Showing both edges visually duplicates the relationship and adds a distracting non-substitution-system edge between two ingredient nodes that's hard to read at small scale. Drop it for clarity.

## Why beat 3 of D shrinks to 5 nodes (not just `is-dimmed` more)

`is-dimmed` lowers opacity but keeps the visual mass. With 13 dimmed nodes scattered across the larger D subgraph, the eye still tracks them. The substitution story needs ALL the audience's attention on 5 nodes + 6 edges. Cutting the visible set hard makes the canvas read as "this is the thing"; auto-shrinking the zoom viewport at the same time triples the apparent zoom on those 5 nodes. The two changes are not separable — without the visible-set cut, the zoom shrink would still render 13 dimmed nodes inside the viewport.

The `lintSkip: true` flag on this beat (already present from review-2-polish) keeps the layout linter from flagging the small visible set as suspicious.

## Why B beat 2's overrides also update `nodeZoomTransitions.toX/toY`

`nodeZoomTransitions['world-opener']` is precomputed by `layout-scenes.mjs` from `world.positions` (the `from*` values) and from the beat-2 resolved positions (the `to*` values). The layout script reads beat 2's `overrides.positions` for the `to*` values. So when I change `overrides.positions.ing-fennel`, the next `npm run build` regenerates `nodeZoomTransitions.toX` to match.

I noted this in the change because we manually edited the JSON before the build ran. The script-driven path stays consistent; the hand-edits I made are just what `npm run build` would have written.
