## MODIFIED Requirements

### Requirement: Per-scene layout reflow allowed

The renderer SHALL allow nodes to move to per-scene positions between scenes — BUT only for beats that do NOT declare `worldView: true`. World-view beats render at canonical positions read from `src/scenes/world.json`; per-scene position overrides do not apply to them.

#### Scenario: Subgraph relaxation

- **WHEN** a non-`worldView` beat declares per-scene positions (via `computed.positions` and/or `overrides.positions`)
- **THEN** the visible nodes adopt those positions for that beat

#### Scenario: World-view beats use canonical positions

- **WHEN** a beat declares `worldView: true`
- **THEN** every visible node's `(x, y)` AND default `(w, h)` are read from `src/scenes/world.json`; `scene.overrides.positions` SHALL NOT apply to any node in this beat; `scene.computed.positions` is consulted ONLY when its value for the node is identical to `world.positions` for that node (no overlay drift)

#### Scenario: Transitioning between world and subgraph

- **WHEN** a beat advance moves from a `worldView=true` beat to a `worldView!=true` beat (or vice versa)
- **THEN** nodes visible in BOTH beats interpolate position from canonical world → subgraph (or subgraph → canonical world) over the standard scene-transition duration; nodes visible in only one fade in / out via `AnimatePresence`

## ADDED Requirements

### Requirement: Canonical world layout is the single source of truth for world-view rendering

There is exactly one world-view layout for the demo, written to `src/scenes/world.json`. Every world-view rendering — vignette A's cumulative ingest, A's `finalise`, B/C/D/E's `world-opener`, and the cadence midpoint (`leg1-out` + `leg1-hold` of any cross-vignette transition) — SHALL render nodes at the positions in this file. No vignette is permitted to invent its own world layout.

#### Scenario: Same recipe in the same spot across all world views

- **WHEN** the audience navigates from vignette A's `finalise` through B's `world-opener`, C's `world-opener`, D's `world-opener`, E's `world-opener` and back
- **THEN** every recipe / source / step / ingredient / equipment node renders at the same `(x, y)` in every one of those views; the positions match `world.json` byte-for-byte

#### Scenario: Scene-level overrides do not leak into world-view beats

- **WHEN** a scene declares `overrides.positions` for a node AND a beat in that scene declares `worldView: true`
- **THEN** the override is ignored for that beat; the node renders at its `world.json` position

#### Scenario: Cadence midpoint paints canonical positions

- **WHEN** the cadence state machine is in `leg1-out` or `leg1-hold` (cross-vignette transition midpoint)
- **THEN** every rendered node sits at its canonical `world.json` position; the outgoing vignette's `computed.positions` and `overrides.positions` are not used for any node during this state

### Requirement: Canonical world set membership

The canonical world set SHALL be every node in `src/data/universe.json` whose `type` is one of `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`. Connector nodes (`Calendar`, `Pantry`, `ShoppingList`, `Budget`) SHALL NOT be part of the canonical world — they render as separate `ConnectorPanels` chrome.

#### Scenario: Every non-connector node has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** `world.positions` contains an `(x, y)` entry for every node in the universe whose type is in the canonical set; connector nodes have no entries

#### Scenario: A's finalise reveals the full canonical set except dietary

- **WHEN** vignette A's `finalise` beat resolves
- **THEN** its `visibleNodes` is exactly the canonical world set minus `DietaryRule` nodes; every entry resolves to a position in `world.json`

#### Scenario: B/C/D/E world-openers paint the same canonical visible set as A's finalise

- **WHEN** any of vignette B's / C's / D's `world-opener` beats resolves
- **THEN** the visible set is the canonical world set minus `DietaryRule` — identical membership to vignette A's `finalise`

- **WHEN** vignette E's `world-opener` resolves
- **THEN** the visible set is the full canonical world set (including `DietaryRule`)

#### Scenario: Per-beat focal curation uses focalCluster, not visibleNodes

- **WHEN** a world-view beat needs to draw audience attention to a subset (e.g. C's bolognese chain, B's substitution candidates, E's dietary rules)
- **THEN** the beat declares that subset in `focalCluster`; non-focal canonical nodes render dimmed (`is-dimmed` class) but do not disappear from the visible set

### Requirement: Vignette A reveals canonical entities progressively per source

Vignette A's `*-extract` beats SHALL mount the entities extracted from that source AT THEIR CANONICAL WORLD POSITIONS, not at scene-A-local positions. The cumulative union of all entities revealed up to and including a given `*-extract` beat is that beat's `visibleNodes`.

#### Scenario: Each extract beat is cumulative + canonical

- **WHEN** vignette A advances from `<source-N>-show` to `<source-N>-extract`
- **THEN** the `<source-N>-extract` beat mounts the new entities (recipe + its steps + its ingredients + its equipment + the source) at their canonical `world.json` positions; previously-revealed entities remain visible at their canonical positions; nothing moves from a prior position

#### Scenario: Finalise = full canonical reveal minus dietary

- **WHEN** vignette A reaches `finalise`
- **THEN** every canonical entity is visible at its canonical position; no `DietaryRule` is visible; `worldView: true` is set on this beat so canonical-rendering rules apply

#### Scenario: Per-source visibleNodes derivable from universe

- **WHEN** `scripts/layout-scenes.mjs` builds the cumulative `visibleNodes` arrays for vignette A's `*-extract` beats
- **THEN** the per-source extraction list is derived from the universe (recipe + its `hasStep` targets + its `usesIngredient` targets + its `usesEquipment` targets + the source the recipe `extractedFrom`); the scene file does NOT hand-list the union — the build computes it

### Requirement: DietaryRule canonically placed, hidden until vignette E

`DietaryRule` nodes occupy canonical positions in `world.json` (they participate in the force-layout pass) BUT they SHALL render as visually hidden (zero opacity, no pointer events) for every beat across vignettes A / B / C / D. They become visible during the **D → E cadence transition**, fading in during `leg2-in` synchronously with the camera's dive into vignette E's opener. They remain visible for every beat within vignette E.

#### Scenario: Dietary force-laid-out at canonical positions

- **WHEN** `scripts/layout-world.mjs` runs
- **THEN** every `DietaryRule` node has an `(x, y)` entry in `world.positions` produced by the same force-layout pass as the other canonical nodes; no rail-pinning special case

#### Scenario: Dietary hidden in vignettes A / B / C / D

- **WHEN** the active vignette is `a`, `b`, `c`, or `d` AND the cadence state is `idle` (or `leg1-out` / `leg1-hold` regardless of destination)
- **THEN** all `DietaryRule` SVG node groups have opacity 0 AND `pointer-events: none`; they exist in the DOM at their canonical positions but are not perceivable

#### Scenario: Dietary fades in during D → E cadence

- **WHEN** the cadence state is `leg2-in` AND the destination vignette is `e`
- **THEN** all `DietaryRule` SVG node groups animate opacity 0 → 1 over the leg2-in duration (~600ms); they remain at their canonical positions throughout

#### Scenario: Dietary visible in vignette E

- **WHEN** the active vignette is `e` AND the cadence state is `idle`
- **THEN** all `DietaryRule` SVG node groups have opacity 1 AND pointer events enabled

### Requirement: Zoom-from-worldview node interpolation is precomputed

For every beat with `worldView: true` AND `focalCluster` declared, `scripts/layout-scenes.mjs` SHALL emit a `nodeZoomTransitions` map in the scene's `computed` block. The runtime SHALL interpolate node positions in lockstep with the camera spring during the zoom-from-worldview phase; no runtime layout, no per-node spring math beyond a single shared `t ∈ [0, 1]` parameter.

#### Scenario: Build emits nodeZoomTransitions

- **WHEN** `scripts/layout-scenes.mjs` processes a beat with `worldView: true` AND a non-empty `focalCluster` AND a non-null `zoomTarget`
- **THEN** the output scene file's `computed.nodeZoomTransitions[beatId]` is a map keyed by node id, where each entry contains `{ fromX, fromY, toX, toY, fromW, fromH, toW, toH }`; `from*` reads from `world.positions` (with `NATURAL_BBOX` for dimensions); `to*` reads from the NEXT beat's position lookup (with that beat's `computed.positions` + `overrides.positions` applied, since the destination is a non-worldView subgraph)

#### Scenario: Only shared nodes get transitions

- **WHEN** the build emits `nodeZoomTransitions[beatId]`
- **THEN** the map contains only node ids that are visible at BOTH the world-view beat AND the next beat; nodes only-at-world or only-at-next are absent (the runtime fades them via `AnimatePresence`)

#### Scenario: Runtime interpolates in lockstep with the camera

- **WHEN** the cadence settles to `idle` AND a beat with `nodeZoomTransitions` becomes active AND no manual camera is engaged
- **THEN** the renderer derives a single `t ∈ [0, 1]` from the camera's spring progress (e.g. `t = (cameraW - worldW) / (targetW - worldW)`) AND applies `lerp(from*, to*, t)` to every entry's `(x, y, w, h)` for that node; the lerp is the only motion the node performs during this phase (no separate per-node spring)

#### Scenario: No runtime force or layout solver

- **WHEN** the demo bundle runs
- **THEN** no force-directed layout, constraint solver, or layout algorithm executes in the browser; every position used during a zoom-from-worldview transition is read from precomputed JSON (`world.json` and the scene file's `computed.nodeZoomTransitions`)
