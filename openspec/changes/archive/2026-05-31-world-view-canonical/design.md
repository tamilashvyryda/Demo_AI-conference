## Context

The codebase distinguishes "the world view" from "per-scene subgraph layouts" but the boundary leaks in three places:

1. **Scene-level position overrides apply across all beats including world-view beats.** `resolveFrame` in `src/data/loaders.ts` builds positions as `{ ...computed.positions, ...overrides.positions }`. The override always wins. Scene B's override of `recipe-bolognese` to `(450, 450)` for the `ask-clicked` subgraph layout therefore also moves bolognese in B's `world-opener`. The audience sees bolognese in a different spot than in C's, D's, E's world views.

2. **Per-beat `visibleNodes` curates the world view differently per scene.** Each scene's `world-opener` lists its own subset of recipes / dietary / sources (B: 5 recipes; C: 5 recipes + bol steps; D: 5 recipes; E: 5 recipes + dietary). What the audience reads as "the world" is actually five visibly-different graphs.

3. **Vignette A's cumulative ingest never reaches the canonical world.** A's `*-extract` beats mount entities at scene-A's organic-layout positions (clusters around the source card). A's `finalise` beat uses scene-A's positions. The transition from A→B via cadence's mid-flight state swap is the first moment the audience would see entities at canonical positions — but at that swap, the previous-vignette positions immediately disappear and the next-vignette ones appear. There's no "settled at canonical" frame in A's own narrative.

The corollary: the prior `cadence` change pulled the **camera** back to a world-view viewBox during transitions, and the prior `issue #1` fix swapped the **node set** to `Recipe + DietaryRule + Source` only during cadence. Neither addressed that the per-vignette world-opener beats themselves render distinct graphs.

This change picks one principle and enforces it everywhere: **there is one canonical world, defined by `world.json`. Every world-view rendering uses it. `worldView=true` beats render at canonical positions with the canonical visible-set membership rules.**

## Goals / Non-Goals

**Goals:**

- A single, byte-stable canonical world layout consumed by every world-view rendering (cadence, per-vignette world-openers, A's finalise).
- Scene-level position overrides have ZERO effect on world-view beats.
- Vignette A's progressive ingest places entities at canonical world positions (not scene-A-local positions). A's `finalise` shows the canonical world.
- DietaryRule nodes are part of the canonical layout (the force-layout pass places them) but are HIDDEN until vignette E reveals them — fading in concurrently with the D→E cadence's `leg2-in`.
- Zoom-from-worldview is smooth: nodes interpolate from canonical world position → next-beat position in sync with the camera spring, using deltas precomputed at build time.
- The runtime executes zero force-layout / layout-solver code. Everything is a read from precomputed JSON.

**Non-Goals:**

- Not redefining what "the canonical world layout" looks like geometrically. The companion change `world-view-force-layout` covers the algorithm; this change covers the rules around USING it.
- Not collapsing per-vignette subgraph layouts into the world layout. Scene B's `ask-clicked` keeps its organic subgraph; only its world-view-flagged beats are canonical-bound.
- Not adding a runtime layout pass for the zoom interpolation. All deltas are precomputed by `layout-scenes.mjs` and stored in `scene-*.json`.
- Not changing the cadence camera math (the two-leg spring through `worldViewCamera`). Only the painted contents change.
- Not changing vignette A's narrative structure (`*-show` + `*-extract` pair per source). This change tightens what positions A's ingest mounts entities at.

## Decisions

**Canonical world membership = every node in `universe.json` except connectors.**
Concretely: 8 Recipes + 4 DietaryRules + 11 Sources + 35 Steps + ~37 Ingredients + 7 Equipment ≈ 102 nodes. Connector nodes (Calendar / Pantry / ShoppingList / Budget) are vignette-D UI chrome, not part of the knowledge graph proper — they continue to render as `ConnectorPanels` on top, not as graph nodes.

Alternative considered: keep canonical narrow (just Recipes + Dietary + Sources, as my issue-#1 fix). Rejected because vignette A's narrative reveals everything per-source; the audience has already seen the steps + ingredients + equipment by the end of A, and they need to appear in the same spots when B/C/D paint the world.

**`worldView: true` is the gate for canonical rendering.**
A beat carrying `worldView: true` triggers four behaviours at resolution time:
1. Positions read from `world.json` directly — `scene.overrides.positions` does not apply.
2. Bounding-box sizes default to canonical (per-type `NATURAL_BBOX`), not from `scene.computed.positions`.
3. `scene.computed.beatPositions[beatId]` overlay is allowed (so steps/ingredients/equipment can already be at canonical positions via the pre-existing world-overlay pass in `computeProcessBeatPositions`), but only when the values match `world.positions` — the lint enforces this.
4. The visible-edge filter operates on `world.json`-derived endpoint positions, not scene-positions.

Alternative considered: introduce a new beat property `usesCanonicalLayout: true` separate from `worldView`. Rejected because `worldView` already semantically means "render at world scale" — splitting the flag would create two gates that need to stay in sync.

**Cumulative per-source reveal in vignette A.**
Each `*-extract` beat declares its `visibleNodes` as the cumulative union of all canonical entities revealed up to and including that source's extraction. The renderer mounts new entities at canonical positions (because `worldView: true` will be true for these beats too — see below). Concretely:
- `malzer-extract` reveals: `recipe-pasta-fennel` + its 6 steps + its 9 ingredients + its 2 equipment + `source-blog`.
- `grandma-extract` adds: `recipe-apfelkuchen` + its 2 steps + its 6 ingredients + its 2 equipment + `source-handwritten`.
- ... etc through `labels-extract`.
- `finalise` reveals all canonical entities EXCEPT DietaryRule.

The `*-show` beats (source-card foreground) stay as today: source card paints over an unchanged background of previously-revealed canonical entities.

Alternative considered: keep A's organic per-source clusters, then animate them to canonical positions during `finalise`. Rejected because the animation would compete with the source-card narrative and the cadence into B would re-shuffle them again.

**Dietary canonical-but-hidden.**
DietaryRule nodes occupy canonical positions in `world.json` but render with `visibility: hidden` (or equivalent — `display: none` excludes them from layout; we want them in the SVG tree so framer-motion can fade them in). The renderer reads a single boolean `dietaryVisible` from `useSceneState`:

```ts
const dietaryVisible = vignetteId === 'e' || (transitionState === 'leg2-in' && nextDestination === 'e');
```

Alternative considered: omit DietaryRule from `world.json` entirely until vignette E, then mount them via a separate scene-E-specific positions file. Rejected because that bifurcates the layout pipeline and makes "where does dietary live" depend on which vignette you're in — exactly the problem this change is solving.

**Zoom-from-worldview node interpolation is precomputed.**
For every beat with `worldView: true` AND `focalCluster` declared, `layout-scenes.mjs` emits:

```jsonc
"nodeZoomTransitions": {
  "world-opener": {
    "recipe-bolognese": { "fromX": 841, "fromY": 484, "toX": 450, "toY": 450, "fromW": 200, "fromH": 56, "toW": 200, "toH": 56 },
    "recipe-pasta-fennel": { /* ... */ },
    // ...
  }
}
```

`from` = canonical world position. `to` = the next beat's `computed.positions` for the same node (with scene overrides applied because the destination is a non-worldView subgraph beat — overrides only get blocked at world-view beats, not at subgraph beats they zoom INTO).

The runtime in `Canvas.tsx` already has a spring that drives the camera from `worldViewCamera` to the beat's `zoomTarget` after cadence settles. The same spring value (a `t ∈ [0, 1]` derived from the spring's progress, OR a second spring with identical timing seeded from the camera spring's `useMotionValue`) is applied to each node listed in `nodeZoomTransitions[beatId]`:

```ts
node.x = lerp(transition.fromX, transition.toX, t);
node.y = lerp(transition.fromY, transition.toY, t);
node.w = lerp(transition.fromW, transition.toW, t);
node.h = lerp(transition.fromH, transition.toH, t);
```

Nodes NOT in the next-beat's visible set fade out via `AnimatePresence` (entering=false at t=1). Nodes NOT in the world-view beat's visible set but IN the next beat (e.g. ing-fennel / ing-celery for B's `ask-clicked`) fade in at their `to` positions when the next beat fires (separate from the world-view-beat's zoom transition).

Alternative considered: run the zoom as camera-only (no node motion), then animate node positions at next-beat-fire via framer-motion's existing layout animation. Rejected because the user explicitly wants nodes to interpolate IN SYNC with the camera zoom — the existing behaviour reads as a snap when the next beat takes over.

**Cadence dietary handling.**

| Cadence stage | Source vignette | Destination vignette | DietaryRule visibility |
|---|---|---|---|
| `leg1-out` + `leg1-hold` | any | any | hidden (always, regardless of destination) |
| `leg2-in` | any | non-`e` | hidden |
| `leg2-in` | any | `e` | fades in over the leg2-in duration (~600ms) |
| `idle` in vignette E | n/a | n/a | visible |
| `idle` in non-E vignette | n/a | n/a | hidden |

Alternative considered: dietary visible during the whole cadence when destination is E (i.e. fades in during `leg1-out`). Rejected because the source vignette (D) does not have dietary in its visible set; introducing dietary while the camera is still framed on D's content would read as a leak.

## Risks / Trade-offs

[**Existing scenes (B/C/D/E) carry per-beat `visibleNodes` for their world-opener beats. If we keep those subset lists and add the canonical positions, the rendering is still curated — but the audience sees a narrower world than at A's finalise.**] → mitigation: by spec, B/C/D world-openers SHALL list the same canonical visible set as A's `finalise` (every canonical node except dietary). The per-vignette curation moves to the `focalCluster` field (already supported) which dims non-focal nodes via `is-dimmed` rather than hiding them. Tasks include updating each scene's `world-opener` to the full canonical visible set.

[**Vignette A's `*-extract` beats become very large `visibleNodes` arrays as they accumulate.**] → mitigation: this is acceptable scene-data growth (10s → 100s of node ids); JSON size remains well under 1MB for the full bundle. Each beat's array is the cumulative union; computing them at build time from per-source extraction lists (rather than hand-writing each cumulative array) avoids the human-error surface — see tasks.

[**The zoom-from-worldview interpolation runs concurrently with the camera spring. If the springs are not perfectly co-timed, nodes appear to drift relative to the framing.**] → mitigation: the same `useMotionValue` that drives the camera's `w` (viewport width) seeds the node-position lerp parameter `t`, so by construction they share timing. Implementation note: read `t = (cameraW.current - worldW) / (targetW - worldW)` and apply it to every node in `nodeZoomTransitions[beatId]` inside a `useTransform` chain.

[**Dietary hidden via `visibility: hidden` (not `display: none`) keeps the nodes in the SVG tree.**] This means hit-testing reaches them. → mitigation: also set `pointer-events: none` for the hidden-dietary state. Visual reviewer should confirm during dev mode that no tooltips fire from hidden dietary.

[**Layout-lint must allow `worldView`-beats to skip the per-beat overlap check because dense canonical reveal will overlap (especially in vignette A's later extracts).**] → mitigation: the lint already has a `worldView` exemption (`layout-discipline §World-view beat exemption`). With the canonical layout, that exemption stays in place — but the `world.json` produced by `layout-world.mjs` is itself lint-checked for no-overlap (covered by the companion `world-view-force-layout` change).

[**Vignette C's `world-opener` currently lists step-bol-* in its `visibleNodes` so the focal cluster zoom dives into Bolognese's process chain. With the canonical-visible-set rule, every step (35 of them) is visible at world-opener, and the focal cluster mechanism dims the non-bol ones. Visually denser than today.**] → mitigation: by spec accepted. The user's framing: "Can be crowded, that's fine. The message is that there's a lot of information there." The focal cluster's `is-dimmed` styling carries the "look at this subset" intent.

[**Vignette A's progressive ingest may produce visually-cluttered intermediate states.**] → mitigation: each `*-extract` beat's source-card layer is on top during the extract animation, occluding most of the background reveal; once the source-card fades and the camera frames the cumulative cluster, the audience sees the additive growth. If a specific intermediate beat reads too dense, the scene can mark that beat with `lintSkip` (existing mechanism) AND/OR adjust the camera framing to focus on the newly-added cluster.
