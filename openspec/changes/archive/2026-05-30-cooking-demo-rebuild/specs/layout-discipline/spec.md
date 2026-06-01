## ADDED Requirements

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

The world view's organic positions SHALL be produced by `scripts/layout-world.mjs`, a one-shot offline Node script that reads `src/data/universe.json`, runs d3-force with a fixed seed and pinned anchors, and writes the result to `src/scenes/world.json`. The runtime bundle SHALL NOT import d3-force.

#### Scenario: Deterministic positions
- **WHEN** `scripts/layout-world.mjs` runs twice with the same universe.json
- **THEN** the output `world.json` is byte-identical

#### Scenario: Pinned anchors honoured
- **WHEN** the script runs
- **THEN** dietary-rule nodes are pinned to the left rail; recipe nodes are pinned via `src/data/world-pins.json`; the simulation positions other nodes around those anchors

#### Scenario: Source node world position = cluster centroid
- **WHEN** the script writes `world.json`
- **THEN** each Source node's `(x, y)` is the geometric centroid of the positions of every node connected to it by an `extractedFrom` edge; the right-rail pinning used during the simulation phase is overridden by this centroid in the committed output so the source NODE visible after ingest sits inside its cluster, not in a side rail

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

The renderer SHALL allow nodes to move to per-scene positions between scenes. The global world-view layout SHALL NOT be required to be optimal for all five vignettes.

#### Scenario: Subgraph relaxation
- **WHEN** a vignette zooms in on a subgraph
- **THEN** the visible nodes MAY adopt positions optimised for that subgraph; on return to world view, nodes interpolate back to their world-view positions
