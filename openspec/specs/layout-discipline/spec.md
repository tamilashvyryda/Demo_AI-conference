# layout-discipline Specification

## Purpose
TBD - created by archiving change cooking-demo-rebuild. Update Purpose after archive.
## Requirements
### Requirement: Scenes as committed data

Each scene's node positions, node sizes, visible nodes, visible edges, highlights, camera, dock content and detail level SHALL be declared in a committed JSON file at `src/scenes/scene-<vignette>.json`. The renderer SHALL NOT compute layout at runtime.

#### Scenario: Scene file exists per vignette
- **WHEN** the build runs
- **THEN** files exist at `src/scenes/scene-a.json`, `scene-b.json`, `scene-c.json`, `scene-d.json`, `scene-e.json`

#### Scenario: No runtime layout solver
- **WHEN** the renderer mounts a scene
- **THEN** no force simulation, no graph-library layout pass, no constraint solver runs at runtime; positions come from committed JSON only

#### Scenario: Per-scene position overrides
- **WHEN** a scene's `layout.kind === "organic"` and the scene declares a `positions` object
- **THEN** for any node id present in `positions`, the scene's `(x, y)` overrides the corresponding value from `src/scenes/world.json`; for any node id NOT present in `positions`, the world position is used

#### Scenario: Per-scene size overrides
- **WHEN** a scene's `positions[nodeId]` declares optional `w` and `h` fields
- **THEN** the renderer uses those dimensions for that node in that scene; if `w` and `h` are omitted, the node's natural per-type dimensions apply

#### Scenario: Process layout is the exception
- **WHEN** a scene's `layout.kind === "process"`
- **THEN** node positions are computed deterministically from `{lane, tStart, duration}` declared on each step node; the scene file MUST NOT declare an `(x, y)` for a step under `positions`; size overrides for process step boxes are likewise computed, not declared per node

### Requirement: Layout kinds

Each scene (or each beat within a scene) SHALL declare a `layout.kind` of `organic`, `process`, or `radial`. The renderer SHALL dispatch on this field.

#### Scenario: Organic layout
- **WHEN** `layout.kind === "organic"`
- **THEN** positions come from `src/scenes/world.json` (overridable by `positions` in the scene file)

#### Scenario: Process layout
- **WHEN** `layout.kind === "process"`
- **THEN** positions are computed deterministically from `{lane, tStart, duration}` declarations on each step node; overlap is mathematically impossible

#### Scenario: Radial layout
- **WHEN** `layout.kind === "radial"`
- **THEN** positions are computed from an anchor node and evenly-distributed angle slots for satellites

### Requirement: Per-scene defaults computed at build time

Each scene file SHALL contain three blocks: `intent` (the human-authored inputs: visible nodes, layout kind, anchor, focal padding, etc.), `computed` (build-script-generated values: positions, sizes, camera viewBox), and `overrides` (optional hand-tuned values applied on top of `computed`). The system SHALL provide a build script at `scripts/layout-scenes.mjs` that reads `intent` plus `src/data/universe.json` plus `src/scenes/world.json`, computes the `computed` block, and writes it back into the scene file. The script SHALL preserve `overrides` across runs.

#### Scenario: Scene file structure
- **WHEN** any scene file `src/scenes/scene-<vignette>.json` is inspected
- **THEN** it contains an `intent` block (human-edited), a `computed` block (script-generated), and optionally an `overrides` block (human-edited tweaks layered on top of `computed`)

#### Scenario: Computed defaults on first build
- **WHEN** a scene file has an `intent` block but no `computed` block
- **THEN** running `scripts/layout-scenes.mjs` produces a `computed` block with positions, sizes and a camera viewBox appropriate for the scene's `intent.layout.kind` (organic seeded from world positions; process computed from `lane`/`tStart`/`duration`; radial computed from anchor plus evenly-distributed angles)

#### Scenario: Computed camera frames the visible subgraph
- **WHEN** the script computes the `camera.viewBox` for a scene
- **THEN** the viewBox encloses the bounding box of all visible nodes with the scene's `intent.focalPadding` (defaulting to 80px) added on all sides

#### Scenario: Re-compute preserves overrides
- **WHEN** `scripts/layout-scenes.mjs` runs on a scene file that already has both `computed` and `overrides` blocks
- **THEN** the script overwrites the `computed` block but does not touch `overrides`

#### Scenario: Renderer resolution order
- **WHEN** the renderer resolves a node's position, size, or the scene's camera viewBox at runtime
- **THEN** it reads in this priority order: scene `overrides` value if present, otherwise scene `computed` value, otherwise (for organic positions only) the value from `src/scenes/world.json`, otherwise the natural per-type default

#### Scenario: Universe change triggers re-compute
- **WHEN** the universe or world layout has changed and a scene's `computed` block may be stale
- **THEN** running `scripts/layout-scenes.mjs` refreshes the `computed` block while preserving the scene's `intent` and `overrides`

### Requirement: World view from compile-time d3-force

The world view's organic positions SHALL be produced by `scripts/layout-world.mjs`, a one-shot offline Node script that reads `src/data/universe.json`, runs d3-force with a fixed seed and bbox-aware collision, places every node in the canonical world set (Recipe, DietaryRule, Source, Step, Ingredient, Equipment), and writes the result to `src/scenes/world.json`. The runtime bundle SHALL NOT import d3-force.

#### Scenario: Deterministic positions

- **WHEN** `scripts/layout-world.mjs` runs twice with the same universe.json
- **THEN** the output `world.json` is byte-identical

#### Scenario: Pinned anchors honoured

- **WHEN** the script runs and `src/data/world-pins.json` declares a node with `"pinned": true` AND explicit `(x, y)`
- **THEN** that node's position in `world.json` is the pinned value; the force simulation treats it as immobile; non-pinned nodes (including recipes by default) are placed by the force pass

#### Scenario: Canonical universe coverage

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** `world.positions` contains an `(x, y)` entry for every node in the universe whose type is one of `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`; connector node types (`Calendar`, `Pantry`, `ShoppingList`, `Budget`) have no entries

#### Scenario: Source node world position = cluster centroid

- **WHEN** the script writes `world.json`
- **THEN** each Source node's `(x, y)` is the geometric centroid of the positions of every node reachable via the `extractedFrom`-graph (the recipe(s) it extracts to, plus those recipes' `hasStep` / `usesIngredient` / `usesEquipment` neighbours); the source node sits inside its cluster, not on a rail

#### Scenario: Runtime independence

- **WHEN** the demo runs in any mode
- **THEN** no d3-force code executes in the browser; only the committed `world.json` is read

### Requirement: Per-scene camera configuration

Each scene SHALL declare a `camera` block with `viewBox` (SVG-style `"x y w h"` string) AND optionally `zoom` (a numeric scale factor, default 1.0). The renderer SHALL interpolate the camera between scenes during transitions.

#### Scenario: Scene declares camera
- **WHEN** the build reads a scene file
- **THEN** the file contains a `camera` object with at minimum a `viewBox` field

#### Scenario: Camera interpolation between scenes
- **WHEN** a transition runs between scene A and scene B with different `camera.viewBox` values
- **THEN** the SVG `viewBox` interpolates as a string from A's value to B's value concurrently with node motion, over approximately 600ms with the shared scene-transition easing

#### Scenario: Pan vs zoom is implicit in viewBox
- **WHEN** scene A's viewBox dimensions equal scene B's viewBox dimensions but the centres differ
- **THEN** the camera operation reads as a pan (translation only)

- **WHEN** scene A's viewBox dimensions differ from scene B's viewBox dimensions
- **THEN** the camera operation reads as a zoom (or a zoom-and-pan if the centre also shifts)

### Requirement: Pre-flight lint

A script at `scripts/layout-lint.mjs` SHALL validate every committed scene file before the build completes. CI SHALL invoke it.

#### Scenario: Overlap rule
- **WHEN** any pair of nodes visible in the same scene has bounding boxes (with padding) that overlap
- **THEN** the lint fails the build and identifies the offending node pair

#### Scenario: Edge clearance rule
- **WHEN** a visible edge's straight-line path passes within the per-type clearance margin of a non-endpoint visible node
- **THEN** the lint fails and identifies the edge and the grazed node

#### Scenario: Edge count rule
- **WHEN** a scene declares more than 20 simultaneously visible edges
- **THEN** the lint fails and identifies the scene

#### Scenario: Viewport containment rule
- **WHEN** any visible node's bounding box extends outside the canvas viewport
- **THEN** the lint fails and identifies the offending node

#### Scenario: Source nodes exempt from overlap check
- **WHEN** the overlap check runs against a pair where one endpoint is a `Source` node
- **THEN** that pair does NOT fail the lint; sources are intentionally placed at their cluster centroid and are expected to share space with the recipe pin they sit on

#### Scenario: World-view beat exemption
- **WHEN** a beat declares `worldView: true` (the cumulative zoomed-out reveal — vignette A's `finalise` and vignettes B/C/D/E's `world-opener`)
- **THEN** the lint skips the overlap, edge-clearance, and edge-count checks for that beat; the zoomed-out view is allowed dense edge overlay as the structural punchline; the viewport-containment check still applies

#### Scenario: Source-card beat exemption
- **WHEN** a beat declares a `sourceCard` (vignette A's `show-X` and `ingest-X` beats, where a near-fullscreen source image paints over the cluster in the top z layer)
- **THEN** the lint skips the edge-clearance and edge-count checks for that beat; edges from the cluster to the source are visually occluded by the source-card image, so geometric grazing of cluster members is not a perceived issue; overlap + viewport checks still apply

### Requirement: Per-scene edge predicate filtering

Each scene SHALL declare which edge predicates render. Edges from predicates not in the declared set SHALL be hidden, even if both endpoints are visible nodes.

#### Scenario: Process scene filters predicates
- **WHEN** vignette C renders
- **THEN** only `hasStep` and `usesEquipment` edges are visible; `extractedFrom`, `governedBy`, `canSubstituteFor` are hidden

#### Scenario: Knowledge assistant scene
- **WHEN** vignette B renders
- **THEN** only `usesIngredient` and `canSubstituteFor` edges are visible; structural predicates are hidden

### Requirement: Smooth scene transitions

Scene transitions SHALL animate in exactly four phases: hide edges → move nodes + interpolate camera viewBox → show edges. Total duration approximately 800ms. Shared easing across all phases: `cubic-bezier(0.4, 0, 0.2, 1)`.

#### Scenario: Edges hide before nodes move
- **WHEN** a scene transition begins
- **THEN** all currently visible edges fade their opacity to zero over approximately 120ms before any node position interpolation begins

#### Scenario: Nodes interpolate via Framer Motion
- **WHEN** node positions differ between the outgoing and incoming scenes
- **THEN** each node's `(x, y)` interpolates smoothly via Framer Motion's `animate` prop on a `motion.g` SVG group over approximately 480ms

#### Scenario: Node sizes interpolate alongside positions
- **WHEN** node sizes (`w`, `h`) differ between the outgoing and incoming scenes (including the world view's natural sizes vs. a scene's override)
- **THEN** the dimensions interpolate concurrently with the position via attribute animation on the underlying SVG primitive (rect `width`/`height`, pill `rx`); shape-family morphs (recipe card → step box, pill → rect) ride this same mechanism

#### Scenario: Camera interpolates concurrently
- **WHEN** the outgoing and incoming scenes have different `camera.viewBox` values
- **THEN** the SVG `viewBox` interpolates as a string concurrently with node motion over approximately 600ms

#### Scenario: New edges fade in last
- **WHEN** node positions have settled at the new scene
- **THEN** edges visible in the new scene fade their opacity from zero to full over approximately 160ms; no edge path interpolation is performed

#### Scenario: Entering / exiting nodes
- **WHEN** a node is visible in one scene but not the other
- **THEN** the node fades in (entering) or out (exiting) via `AnimatePresence`, not via position interpolation from off-canvas

#### Scenario: Recipe-card-grows-and-fades during zoom into process view
- **WHEN** a scene transition zooms into a recipe's process view from the world view
- **THEN** the recipe card simultaneously scales up by approximately 1.4× and fades its opacity to zero, while the step nodes belonging to that recipe interpolate their shape (pill → process step box) via attribute interpolation on width, height and rx, and grow into their committed process-flow positions

#### Scenario: Cinematic vignette-A ingestion
- **WHEN** vignette A advances within a single source-document ingestion beat
- **THEN** the source document scales toward the canvas edge while its opacity fades, concurrently with the extracted entity nodes mounting via `AnimatePresence` at positions adjacent to where the source was rendered; the camera does not pan during this beat

#### Scenario: Pan between vignette-A sources
- **WHEN** vignette A advances from one source's post-ingestion state to the next source's pre-ingestion state
- **THEN** the camera viewBox translates from the previous source's framing to the next source's framing without changing zoom level; previously-ingested nodes remain visible at their committed positions and pass through the viewport during the pan

### Requirement: Dev-mode scene picker

In `?mode=dev`, the demo SHALL expose a scene picker overlay that lets a developer cycle through every (vignette, beat) combination.

#### Scenario: Picker availability
- **WHEN** the demo runs with `?mode=dev`
- **THEN** a scene picker overlay is visible on the canvas; selecting a scene jumps to that scene without going through prior beats

#### Scenario: Picker hidden in stage and capture
- **WHEN** the demo runs in `stage` or `capture` mode
- **THEN** the scene picker is absent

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

### Requirement: Organic world-view silhouette

The world-view positions written to `src/scenes/world.json` SHALL produce a visibly organic graph — the outer silhouette is ragged (not a rectangle), the recipe-cluster centres are visibly off-axis from each other (not a 2×3 grid), and individual cluster shapes differ in spread depending on the recipe's satellite count.

#### Scenario: Non-rectangular outer silhouette

- **WHEN** the world view renders the full graph (vignette A's finalise beat or vignettes B/C/D/E's world-opener)
- **THEN** the bounding rectangle around all visible nodes is at least 12% wider OR taller than the tightest bounding rectangle around the nodes that fit inside a non-clamped concentric envelope; the script SHALL NOT apply a single inner-viewport clamp that pulls every overflow back to a fixed rectangle

#### Scenario: Recipe pins jitter off the grid

- **WHEN** `scripts/layout-world.mjs` writes recipe positions
- **THEN** no three recipe pins share a horizontal axis within 20 px AND no three recipe pins share a vertical axis within 20 px; the base positions in `src/data/world-pins.json` are perturbed by a deterministic per-recipe offset derived from the recipe id

#### Scenario: Per-cluster spread varies with satellite count

- **WHEN** a denser recipe cluster (more steps + ingredients, e.g. Bolognese) is laid out alongside a sparser cluster (fewer satellites, e.g. Tomatensuppe)
- **THEN** the denser cluster's average satellite distance from its recipe pin is at least 15% greater than the sparser cluster's average satellite distance from its pin; cluster spread reflects cluster size

#### Scenario: Outer clamp is the viewport boundary, not an inner safety rectangle

- **WHEN** the layout script's post-relaxation pass finishes
- **THEN** the only position clamp applied is the absolute canvas viewport (per-node bbox edge ≥ 0 and ≤ `canvas.w` / `canvas.h`); the previous `CLAMP_PAD = 100` inner-rectangle clamp SHALL NOT apply

#### Scenario: Hand-pins override jitter

- **WHEN** a node id appears in `src/data/world-pins.json` with explicit `x` AND `y` fields
- **THEN** the perturbation pass is skipped for that node; the hand-tuned position lands in `world.json` verbatim

### Requirement: Cluster-radial relaxation pass

The post-relaxation step in `scripts/layout-world.mjs` SHALL push overlapping pairs along the radial vector from each node toward its cluster centroid, NOT along the shortest axis. This avoids grid-aligned separation artifacts.

#### Scenario: Overlap resolved radially from cluster centre

- **WHEN** the relaxation pass detects an overlapping pair where at least one node has a defined cluster (via the `recipeOf` map)
- **THEN** the pair separates along the vector from cluster centre to each node; nodes farther from the centre move farther; the pair does not align on the canvas x or y axis as a side effect of separation

#### Scenario: Determinism survives the new relaxation

- **WHEN** `scripts/layout-world.mjs` runs twice on the same input
- **THEN** the output `src/scenes/world.json` is byte-identical (existing determinism contract preserved by the new relaxation strategy)

### Requirement: Manual pan and zoom on the canvas

The graph canvas SHALL support presenter-driven pan and zoom via standard pointer gestures, layered on top of the scripted camera. Manual viewport state is transient.

#### Scenario: Wheel zoom anchored on cursor

- **WHEN** the presenter rolls the mouse wheel (or pinches with ctrl-modified scroll) while the cursor is over the canvas
- **THEN** the camera viewBox scales by approximately `1 + deltaY * 0.001`, with the canvas-space point under the cursor remaining fixed under the cursor after the zoom; the spring interpolates to the new target

#### Scenario: Drag to pan

- **WHEN** the presenter presses pointer-down on the canvas, moves more than 5 px, and releases
- **THEN** the camera viewBox `(x, y)` translates by the cursor delta projected into canvas space; the move-threshold prevents accidental pan on click-through to per-node affordances

#### Scenario: Pinch to zoom (touch and trackpad)

- **WHEN** the presenter uses a two-finger pinch gesture (touch or trackpad)
- **THEN** the camera zooms with the midpoint of the two pointers as the anchor; the gesture works in both directions (pinch-in zooms out, pinch-out zooms in)

### Requirement: Manual camera resets on beat advance

The manual pan/zoom state SHALL NOT persist across beat advance, retreat, vignette jump, or beat jump. The next scripted camera applies as if no manual interaction had occurred — animated via the existing camera spring.

#### Scenario: Beat advance clears manual viewport

- **WHEN** the presenter has manually panned/zoomed during a beat AND clicks the prompt-bar CTA to advance
- **THEN** the scripted camera target for the next beat takes effect immediately; the camera spring interpolates from the manual viewport to the scripted target

#### Scenario: Vignette switch clears manual viewport

- **WHEN** the presenter has manually panned/zoomed AND clicks a different vignette in the sidebar
- **THEN** the two-leg cross-vignette transition (per `cadence` change) plays starting from wherever the manual viewport left the camera, routing through world view to the new vignette's opener

### Requirement: Pan/zoom bounds

The manual viewBox SHALL stay within rough bounds so the presenter cannot lose the graph offscreen.

#### Scenario: Pan clamped to keep the canvas in view

- **WHEN** the presenter attempts to pan such that the canvas viewBox centre would leave the `[0, canvas.w] × [0, canvas.h]` rectangle
- **THEN** the pan is clamped at the boundary; the viewBox centre remains inside the canvas extent

#### Scenario: Zoom clamped to a sensible range

- **WHEN** the presenter attempts to zoom such that the viewBox width would go below 200 px OR above twice the canvas width
- **THEN** the zoom is clamped; further wheel/pinch input in that direction has no effect until the user zooms the other way

### Requirement: Bbox-aware no-overlap guarantee in world.json

The world layout SHALL produce zero axis-aligned bbox overlap between any two canonical-set nodes. The d3-force pass uses per-node collision radii derived from each node's bounding box; a deterministic post-pass jitter resolver eliminates any residual overlap; the lint enforces the invariant.

#### Scenario: d3-force collide uses per-node bbox radius

- **WHEN** `scripts/layout-world.mjs` configures the d3-force `forceCollide`
- **THEN** the collision radius for each node is `max(bbox.w, bbox.h) / 2 + COLLISION_MARGIN` where `bbox` is the node's `NATURAL_BBOX` entry for its type; the margin is small (≈ 8 px) and constant

#### Scenario: Post-pass jitter resolver eliminates residual overlap

- **WHEN** d3-force convergence completes
- **THEN** a post-pass walks every node pair in stable order; for each pair with non-zero axis-aligned bbox overlap, the resolver pushes the pair apart along the axis of minimum penetration depth by half the penetration each; the pass iterates until no overlap is detected

#### Scenario: Post-pass converges within bounded iterations

- **WHEN** the post-pass jitter resolver runs
- **THEN** it converges within 200 iterations OR the script exits non-zero (silent overlapping output is forbidden); the cap surfaces parameter-tuning failures rather than producing a quietly-broken layout

#### Scenario: Deterministic tie-breaks

- **WHEN** two penetration directions are equal OR two overlapping pairs have identical penetration depth
- **THEN** the resolver uses stable tie-breaks (axis → prefer x; pair-order → lex-min node-id pair first); two consecutive runs produce identical `world.json`

#### Scenario: Source nodes exempt from world.json overlap check

- **WHEN** the world.json bbox-overlap check or the resolver evaluates a pair where one or both endpoints are `Source` nodes
- **THEN** that pair SHALL NOT be considered an overlap; sources sit at their cluster centroid (typically on top of the recipe pin) and render as a small icon on the recipe card, not as a separate node demanding its own footprint (consistent with existing layout-discipline §Source nodes exempt from overlap check)

#### Scenario: Layout-lint verifies no bbox overlap in world.json

- **WHEN** `scripts/layout-lint.mjs` runs
- **THEN** it performs a bbox-overlap check across every pair of entries in `world.json` BEFORE running the per-scene checks; pairs involving a `Source` node are exempt; any non-exempt overlap fails the build and identifies the offending pair by node id

### Requirement: Organic world-view silhouette via force-discovered placement

The world layout's outer silhouette SHALL read as organic — not a rectangle, not a grid of clusters. Recipes are placed by the force pass alongside ingredients, equipment, steps; no quadrant-pin grid anchors the layout.

#### Scenario: Recipes float in the force pass

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** recipe positions emerge from the force pass + collision + edge attractions; recipes SHALL NOT be anchored at predetermined quadrant centres; `src/data/world-pins.json` recipe entries without `"pinned": true` are treated as seed hints only (initial positions, not constraints)

#### Scenario: Non-rectangular outer silhouette

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** the bounding rectangle around all positions differs in aspect ratio from the canvas (`1700 / 980 ≈ 1.73`) by at least 8% — i.e. the layout uses less than 92% of the canvas in at least one axis; the silhouette is visibly inset from the canvas frame

#### Scenario: Per-cluster spread varies organically

- **WHEN** a denser recipe (more steps + ingredients, e.g. Bolognese with 7 steps + 9 ingredients + 2 equipment = 18 neighbours) is laid out alongside a sparser recipe (e.g. Apfelkuchen with 2 steps + 6 ingredients + 2 equipment = 10 neighbours)
- **THEN** the bounding box around the dense recipe's `extractedFrom`-graph neighbours has area at least 15% greater than the sparse recipe's neighbour bounding box; cluster spread reflects cluster size emergently

### Requirement: Ingredient and equipment placement in world layout

The world layout SHALL place every `Ingredient` and `Equipment` node in the universe at an `(x, y)` in `world.json`. Placement is by the same force pass that places recipes and steps; collision and edge attraction govern the result.

#### Scenario: Every ingredient has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** every node in `universe.json` whose type is `Ingredient` has an entry in `world.positions`

#### Scenario: Every equipment has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** every node in `universe.json` whose type is `Equipment` has an entry in `world.positions`

#### Scenario: Shared ingredients settle at a sensible centroid

- **WHEN** an ingredient is used by multiple recipes (e.g. `ing-onion` appears in bolognese AND sisig AND chickpea-curry)
- **THEN** the force pass settles it at a position influenced by all three usages — typically between the three recipes' clusters; the result MAY be far from any one recipe's cluster centre and that is acceptable at world-view scale

### Requirement: Structural edge attractions in world layout

The world layout's edge forces SHALL pull related nodes toward each other with per-predicate distance and strength. The combination of edge attractions, bbox collision, and weak centre gravity produces the organic clustering without grid pins.

#### Scenario: Structural edges have non-trivial link forces

- **WHEN** `scripts/layout-world.mjs` configures d3-force link forces
- **THEN** at minimum the following predicate forces are configured with positive strength: `hasStep`, `usesIngredient`, `usesEquipment`, `extractedFrom`, `governedBy`, `canSubstituteFor`; the distances differ per predicate so different relationship types produce different visible spacings

#### Scenario: Weak centre gravity keeps the layout on canvas

- **WHEN** the force pass runs
- **THEN** a weak `forceX` toward `canvas.w / 2` AND a weak `forceY` toward `canvas.h / 2` apply to every node; the strength is low enough that local cluster structure dominates but high enough that the overall layout doesn't drift to a corner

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

The canonical world set SHALL be every node in `src/data/universe.json` whose `type` is one of `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`, `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution`. Connector node types (`Calendar`, `Pantry`, `ShoppingList`, `Budget` — the LEGACY chrome types) SHALL NOT be part of the canonical world; their functionality is replaced by `Tool` nodes (which ARE in the canonical world).

#### Scenario: Every canonical-typed node has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** `world.positions` contains an `(x, y)` entry for every node in the universe whose type is in the canonical set (now 11 types)

#### Scenario: Legacy Connector type still excluded

- **WHEN** the script runs and the universe is read
- **THEN** any node typed `Calendar` / `Pantry` / `ShoppingList` / `Budget` (the legacy types, if any remain) has NO position entry; the new `Tool` nodes (which replace this functionality) DO have positions

#### Scenario: Class nodes participate in layout

- **WHEN** Phase 1 force-layout runs
- **THEN** `class-recipe` and `class-dietary` are placed by the force pass; their positions act as anchors for instance hub-and-spoke (instances connect via `isA` and naturally cluster around the class node)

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

### Requirement: Two-phase scaffold-then-instances force-layout

`scripts/layout-world.mjs` SHALL run the force-layout pass in two ordered phases: first the scaffold subgraph alone, then the full graph with scaffold nodes pinned. The post-pass bbox-overlap resolver runs once at the end. This produces a stable scaffold anchor with instances organically distributed around it.

#### Scenario: Phase 1 force-lays-out the scaffold subgraph alone

- **WHEN** `scripts/layout-world.mjs` runs
- **THEN** the first force-simulation pass operates ONLY on the scaffold node set (`domain-process`, `proc-home-cooking`, the 4 ProcessSteps, the 2 Class nodes, the 4 Tool nodes, and `dietary-partner-vegetarian`) and ONLY the scaffold edges among them (`isA`, `hasStep`, `uses`); instance nodes (recipes, steps, ingredients, equipment, sources) are NOT involved in this pass

#### Scenario: Phase 1 settles before Phase 2 starts

- **WHEN** Phase 1's d3-force simulation completes (≥ 300 iterations)
- **THEN** every scaffold node's `(x, y)` is recorded; the scaffold nodes are marked immobile (`fx` = current x, `fy` = current y) before Phase 2 begins

#### Scenario: Phase 2 force-lays-out instances with scaffold pinned

- **WHEN** Phase 2 begins
- **THEN** all canonical nodes are loaded (scaffold + instances); ALL canonical edges are loaded; the d3-force simulation runs per the existing world-view-force-layout settings (≥ 800 iterations); scaffold nodes do not move because they're pinned via `fx`/`fy`

#### Scenario: Post-pass bbox-overlap resolver runs once after Phase 2

- **WHEN** Phase 2 completes
- **THEN** the existing bbox-overlap post-pass jitter resolver runs over the full node set; scaffold-vs-scaffold pairs are guaranteed not to overlap (Phase 1's collide handled them); scaffold-vs-instance overlaps move only the instance (pinned-vs-free push); instance-vs-instance pairs resolve normally

#### Scenario: Deterministic across runs

- **WHEN** `scripts/layout-world.mjs` runs twice with the same `src/data/universe.json`
- **THEN** the output `src/scenes/world.json` is byte-identical; both phases are seeded; tie-breaks are stable

#### Scenario: Phase 1 + Phase 2 + post-resolver converges in bounded time

- **WHEN** the script runs end-to-end
- **THEN** wall-clock time stays under 5 seconds on a modern laptop CPU; post-resolver converges in ≤ 300 iterations — the cap is raised from the previous world-view-force-layout's 200-iteration cap because the broader canonical set (112 nodes including the ontology layer) has more layout constraints to resolve; script exits non-zero if not converged, per the existing no-silent-overlap rule

### Requirement: New node types have canonical bbox dimensions

The canonical-bbox tables in `scripts/layout-world.mjs` (`BBOX`), `scripts/layout-scenes.mjs` (`NATURAL_BBOX`), and `src/data/loaders.ts` (`CANONICAL_BBOX`) SHALL include entries for the 5 new node types. The dimensions match the visual treatments defined in the visual-system delta.

#### Scenario: Bbox entries for new types

- **WHEN** the BBOX / NATURAL_BBOX / CANONICAL_BBOX tables are inspected
- **THEN** every table has entries for:
  - `Process`: 200 × 56
  - `ProcessStep`: 160 × 44
  - `Class`: 140 × 40
  - `Tool`: 140 × 56
  - `Substitution`: 120 × 32

### Requirement: Canonical-set and canonical-predicates extended

`src/data/loaders.ts` `CANONICAL_NODE_TYPES` SHALL include the 5 new types. `CANONICAL_PREDICATES` SHALL include the 6 new predicates. This propagates the new ontology into the canonical world set, the cadence-midpoint paint, and every `worldView=true` beat.

#### Scenario: CANONICAL_NODE_TYPES includes new types

- **WHEN** `CANONICAL_NODE_TYPES` is inspected
- **THEN** it contains `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`, `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution` (11 types total)

#### Scenario: CANONICAL_PREDICATES includes new predicates

- **WHEN** `CANONICAL_PREDICATES` is inspected
- **THEN** it contains `governedBy`, `extractedFrom`, `hasStep`, `usesIngredient`, `usesEquipment`, `isA`, `uses`, `hasSubstitution`, `from`, `to`, `reason` (11 predicates total)

#### Scenario: World view renders scaffold + instances

- **WHEN** any `worldView=true` beat resolves (cadence midpoint, A finalise, B/C/D/E openers)
- **THEN** `visibleNodeIds` includes every canonical node (scaffold + instances) excluding dietary unless we're in vignette E (or D after the swap); `visibleEdges` includes every structural edge among visible nodes per the canonical edge filter

#### Scenario: Cadence midpoint paint includes scaffold

- **WHEN** cadence is in `leg1-out` or `leg1-hold`
- **THEN** the painted nodes include the scaffold (visible) plus instances (visible); dietary still hidden (`dietary-partner-vegetarian` opacity 0); Tools optionally hidden depending on the destination vignette per E-Automate's reveal contract

### Requirement: Vignette B ingredient overrides for fennel + celery placement

Scene-b.json's `ask-clicked` beat SHALL include `overrides.positions` for `ing-fennel` and `ing-celery` placing them off the recipe axis so the `canSubstituteFor` substitution edge between them does not pass through any visible recipe's bounding box. Recipe positions SHALL NOT be overridden (they stay at canonical world positions per `review-2-ontology`'s canonical-positions rule).

#### Scenario: Ingredient overrides present

- **WHEN** `src/scenes/scene-b.json` is read
- **THEN** `overrides.positions` contains entries for `ing-fennel` and `ing-celery` placing them in canvas region (300-1400 x, 600-900 y) — below the recipe axis at y < 500

#### Scenario: No recipe overrides

- **WHEN** the same file is read
- **THEN** `overrides.positions` does NOT contain entries for any Recipe-typed node; recipes use canonical positions from world.json

### Requirement: Per-beat camera framing consumes the per-beat overlay

The build script SHALL frame the per-beat static camera (`scene.computed.cameras[beat.id]`) over the MERGED position map for that beat: `{ ...positions, ...(beatPositions[beat.id] ?? {}) }`. Framing a camera over the canonical positions while the runtime renders the per-beat positions causes a visible jump at the moment the camera spring settles; merging removes the jump.

#### Scenario: Organic beat with per-beat overlay

- **WHEN** a beat in an organic-layout scene has `visibleNodes` AND `computed.beatPositions[beat.id]` is non-empty (e.g. populated by `Beat.positionOverrides`)
- **THEN** `computed.cameras[beat.id]` SHALL frame the merged (canonical + overlay) positions; the overlay's coords SHALL win where keys collide

#### Scenario: Process beats already merge — no change

- **WHEN** a beat in a process-layout scene runs through the camera-framing pass
- **THEN** the existing merge behaviour (already in place for process beats with per-beat step overrides) SHALL be preserved unchanged

### Requirement: Zoom-target framing consumes the per-beat overlay

`zoomTargets[beat.id]` SHALL also frame over the merged position map. Without this merge, a beat that uses `positionOverrides` to lift a node into the focal cluster's bounding box would zoom to the canonical (un-overridden) position and the moved node would render outside the viewport.

#### Scenario: Focal cluster contains an overridden node

- **WHEN** a beat carries `focalCluster: [A, B, C]` and `positionOverrides.B = {x: X, y: Y}`
- **THEN** `computed.zoomTargets[beat.id]` SHALL frame the cluster with B at `(X, Y)`, not at its canonical position

