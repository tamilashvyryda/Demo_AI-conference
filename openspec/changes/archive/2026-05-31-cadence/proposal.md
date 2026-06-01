## Why

Today every vignette transition is implemented as either "advance to next beat" (intra-vignette) or "snap-cut to the new vignette's first beat" (inter-vignette via the sidebar). The audience sees two kinds of transition: smooth intra-vignette zoom-and-fade, and abrupt vignette switches. That asymmetry breaks the "one continuous app" promise of the canvas.

The masterclass story is that the **world view is the home position**, and each vignette is a temporary zoom into one corner of the world. Returning to the world between vignettes is what makes the audience feel they're navigating ONE graph, not five disconnected demos.

This change makes every vignette enter and exit through the world view. It also fixes the missing node-motion animation during these camera transitions (today, nodes pop into place rather than gliding).

## What Changes

- Every vignette switch (sidebar click, keyboard `1-5`, programmatic `jump`) routes through the world view: zoom OUT from current camera to world-view camera → zoom IN to the new vignette's opener camera, as one continuous motion (~1.2s total, shared easing).
- Within a vignette, the existing beat-by-beat zoom transitions stay (already smooth).
- Node positions animate during camera transitions — both the camera viewBox AND node `(x, y)` interpolate together when the new beat has different positions for nodes that exist in both. Today they snap.
- The cadence applies mid-flow too: clicking vignette D while on B's beat 2 plays the full out-then-in motion (not a snap).

## Capabilities

### Modified Capabilities

- `demo-experience`: the "Scene rhythm" requirement gains scenarios for the inter-vignette zoom-out-then-zoom-in transition and for the mid-flow sidebar-click behaviour.
- `layout-discipline`: the "Smooth scene transitions" requirement gains a scenario for node-position interpolation during cross-vignette transitions (the in-vignette case already covered).

## Impact

- `src/state/use-scene-state.ts` — `jumpVignette` becomes async-ish: instead of `setBeatIndex(0)` synchronously, it kicks off a two-phase transition (out to world, in to new opener). Implementation likely via an interstitial "in-flight" state or via the camera's animation completion callback.
- `src/components/Canvas/Canvas.tsx` — the camera-spring animation already interpolates the viewBox between beats; extend it to support a two-leg target (world view as midpoint) when crossing vignettes.
- `src/data/loaders.ts` — `resolveFrame` may need to expose the world-view camera as a separate computed field, so the in-flight phase has a target.
- All scene files may need a `worldView: true` flag on their first beat (already true for B/C/D/E openers; vignette A doesn't naturally have a world-view opener — see "vignette-a-extract" for how A integrates with this cadence).
- Node motion: already wired via `motion.g` in `NodeView`, but only triggers when the node's `(x,y)` changes between renders. Cross-vignette transitions need to render the new-vignette positions BEFORE the camera arrives, so the motion plays under the camera move.
