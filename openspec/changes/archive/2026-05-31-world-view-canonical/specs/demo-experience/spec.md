## MODIFIED Requirements

### Requirement: Scene rhythm

Vignettes B, C, D and E SHALL open with the same five-phase rhythm: camera zoomed out to the full-graph world view, prompt or notification surface appears in the top-centre bar with a character-by-character typing animation, the presenter advances the beat, the camera flies into the relevant subgraph as the answer composes, the dock fills with the deliverable. Vignette A is the exception (see Vignette A — Ingest).

The "world view" the camera shows SHALL be identical across B, C, D and E openers — the canonical world layout from `src/scenes/world.json`, with the canonical visible set (every canonical node except `DietaryRule`, which is hidden until vignette E). Vignette-specific framing happens via `focalCluster` dimming, NOT by curating different visible-node subsets per opener.

#### Scenario: World-view opener

- **WHEN** a vignette other than A begins
- **THEN** the camera shows the world view first (all canonical world-view nodes visible, dietary excluded for B/C/D, included for E) for at least 600ms before the prompt typing animation begins

#### Scenario: Same canonical world across openers

- **WHEN** the audience watches B's `world-opener`, then later C's, then D's
- **THEN** the painted graph is the same set of nodes at the same positions in all three; the only per-vignette difference is which `focalCluster` is highlighted (non-focal nodes dimmed via `is-dimmed`)

#### Scenario: World-view beats render structural edges

- **WHEN** a beat is a world-view beat (vignette A's `finalise` or vignettes B/C/D/E's `world-opener`)
- **THEN** the structural edges connecting the visible canonical world-view nodes render — at minimum `governedBy` (recipe → dietary rule, hidden for non-E vignettes because the endpoints are hidden), `extractedFrom` (recipe → source), `hasStep` (recipe → step), `usesIngredient` (step → ingredient), `usesEquipment` (step → equipment) — so the audience reads the graph as a connected knowledge structure, not a node cloud

#### Scenario: Typing animation in world view

- **WHEN** the world view is settled at the start of a vignette other than A
- **THEN** the prompt text types character-by-character in a prompt-bar that SPANS THE FULL WIDTH of the graph viewport (anchored at top-left + top-right of the canvas with a small inset) over approximately 1500ms to 2000ms; the world view remains visible behind the prompt during the typing

#### Scenario: Every post-A vignette opens with a user-typed prompt

- **WHEN** vignette B, C, D or E opens
- **THEN** the prompt-bar surfaces a typed-in user request that frames the upcoming action — no notification toasts, no chrome banners, no in-canvas CTA cards substitute for the prompt-bar in the opener; the presenter (in narrator role) speaks the request as if from the user

#### Scenario: Advance after typing completes

- **WHEN** the typing animation completes
- **THEN** the scene's primary CTA renders INSIDE the prompt-bar (Ask / Suggest / Plan / Apply) and becomes the affordance for the presenter to advance

#### Scenario: Zoom-in on answer

- **WHEN** the presenter advances after typing completes
- **THEN** the camera interpolates its viewBox to frame the relevant subgraph; nodes shared with the world view interpolate from canonical world positions toward their subgraph positions in lockstep with the camera (using precomputed deltas — see layout-discipline `Zoom-from-worldview node interpolation is precomputed`); nodes leaving the visible set fade out via `AnimatePresence`; nodes entering fade in at their subgraph positions; the dock fills with the deliverable

## ADDED Requirements

### Requirement: Cross-vignette cadence paints the canonical world

The cross-vignette cadence (per `Inter-vignette transitions route through the world view`) SHALL paint the canonical world layout at the midpoint of every transition. The visible node set at the midpoint is the canonical world set minus `DietaryRule` — identical across every cross-vignette transition regardless of source or destination.

#### Scenario: Canonical paint at cadence midpoint

- **WHEN** the cadence state is `leg1-out` or `leg1-hold`
- **THEN** the renderer paints every canonical node (except `DietaryRule`) at its `world.json` position; the outgoing vignette's per-scene positions and overrides are not used; the outgoing vignette's `visibleNodes` subset for its current beat does not apply to the midpoint paint

#### Scenario: Cadence visible set independent of destination

- **WHEN** the destination vignette is `b`, `c`, `d`, or `e`
- **THEN** the cadence midpoint paint is identical in all four cases (canonical set minus dietary at canonical positions); only the leg2-in destination camera + dietary fade-in (for E) differ

### Requirement: DietaryRule reveal is owned by the D → E cadence

`DietaryRule` nodes SHALL be hidden everywhere except vignette E. Their first appearance to the audience SHALL coincide with the camera's dive into vignette E — specifically the `leg2-in` of the D → E (or A/B/C → E) cadence — so the audience reads dietary rules as the contribution vignette E adds to the graph.

#### Scenario: Dietary invisible in vignettes A / B / C / D

- **WHEN** the audience watches any beat of vignette A, B, C, or D (including their world-view beats) AND the cadence is `idle`
- **THEN** no `DietaryRule` node is visible on screen

#### Scenario: Dietary invisible during cadence midpoint regardless of destination

- **WHEN** the cadence is in `leg1-out` or `leg1-hold` (midpoint paint)
- **THEN** no `DietaryRule` is visible, even if the destination vignette is `e`

#### Scenario: Dietary fades in during leg2-in to E

- **WHEN** the cadence enters `leg2-in` AND the destination vignette is `e`
- **THEN** every `DietaryRule` node animates opacity 0 → 1 over the leg2-in duration (~600ms), at its canonical world position; the camera dive frames vignette E's opener camera, framing dietary along with the recipe/source nodes E features

#### Scenario: Dietary visible throughout vignette E

- **WHEN** the active vignette is `e` AND the cadence is `idle`
- **THEN** every `DietaryRule` node is visible at its canonical position; subsequent beats within E may apply `focalCluster` dimming but do not hide dietary

### Requirement: Zoom-from-worldview interpolates nodes in lockstep with the camera

When the cadence settles to `idle` in a beat that declares `worldView: true` AND has a `zoomTarget`, the post-pause zoom SHALL interpolate node positions in lockstep with the camera spring. Nodes visible in both the world-view beat AND the next beat slide from canonical world position → next-beat position; nodes leaving the visible set fade out; nodes entering fade in at their destination positions.

#### Scenario: Shared nodes slide in sync with camera

- **WHEN** a worldView beat with a `zoomTarget` is settled and the post-pause spring fires
- **THEN** every node listed in `computed.nodeZoomTransitions[beatId]` interpolates its `(x, y, w, h)` from `from*` (canonical world) to `to*` (next beat subgraph position) on the same `t ∈ [0, 1]` parameter that drives the camera viewBox spring; no node arrives before or after the camera

#### Scenario: Out-of-frame nodes fade out concurrently

- **WHEN** the post-pause spring fires
- **THEN** canonical nodes visible at world-view but not at the next beat fade their opacity 1 → 0 across the same duration as the camera spring; their positions do NOT animate (they fade in place at canonical world coords)

#### Scenario: Next-beat-only nodes fade in at destination

- **WHEN** the next beat fires (after the user clicks the CTA)
- **THEN** nodes that were not visible at the world-view beat appear at their final positions and fade their opacity 0 → 1 via `AnimatePresence`; they do NOT animate from off-canvas or from a world position they never occupied

#### Scenario: No layout solver runs at runtime

- **WHEN** the demo bundle runs
- **THEN** no force-directed layout or constraint solver executes in the browser at any time; every position, including the interpolation `from*` and `to*` values, is read from precomputed JSON
