# visual-system Specification

## Purpose
TBD - created by archiving change cooking-demo-rebuild. Update Purpose after archive.
## Requirements
### Requirement: Product-app chrome

The demo SHALL present a persistent chrome consisting of a left sidebar (workspaces nav + ontology legend), a top bar (breadcrumb + beat dots + status + theme toggle in dev/capture modes), an optional right dock (per-vignette content), and a main canvas area.

#### Scenario: Chrome constant across vignettes
- **WHEN** the presenter switches between any two vignettes
- **THEN** the sidebar, top bar and dock pattern remain in place; only the canvas content and dock content change

#### Scenario: Single brand mark
- **WHEN** the chrome renders
- **THEN** the sidebar carries one wordmark / product name; no internal client or company name appears anywhere in audience-visible chrome

### Requirement: Bespoke SVG canvas

The graph canvas SHALL be a bespoke SVG composition, not a generic graph-library render. Node shapes, edge styles and per-type treatments are hand-designed and committed as SVG primitives.

#### Scenario: No graph-library default vocabulary
- **WHEN** the canvas renders
- **THEN** the visual vocabulary does not match Cytoscape, React Flow, Sigma, Cosmograph or Neo4j Bloom defaults; node shapes carry deliberate per-type design (rectangles for recipes, pills for ingredients, dashed tags for equipment, hex badges for dietary rules, dots for sources)

#### Scenario: Node-type design is committed code
- **WHEN** a new node type is added
- **THEN** its visual treatment is added as a dedicated SVG component / CSS class in the renderer, sharing tokens with the rest of the system

### Requirement: Sans-serif typography only

All audience-visible text SHALL be set in a sans-serif typeface. The system SHALL use Roboto for body and node labels, Roboto Mono for systemic content (time-axis ticks, source IDs, beat counters, debug overlays).

#### Scenario: No serif fonts in audience-visible text
- **WHEN** any text renders in stage or capture mode
- **THEN** the resolved font-family is Roboto or Roboto Mono; serif families (Newsreader, Times, etc.) do not appear

#### Scenario: Hierarchy via size + weight + colour
- **WHEN** a typographic hierarchy is needed (e.g., recipe name vs. recipe meta, step number vs. step instruction)
- **THEN** the hierarchy is achieved through size, weight and colour (all from tokens), not through font-family switching

### Requirement: Step node — two visual representations

The Step node type SHALL render with two distinct visual treatments according to the active scene's detail level.

#### Scenario: World-view step pill
- **WHEN** a Step node renders in a scene with `detail === "world"`
- **THEN** it appears as a compact phrase pill (pill-shaped, opaque, similar in size and weight to an Ingredient pill) carrying a sequence-number badge on the left and a short phrase label (e.g. `1 · Heat stock`); no equipment glyph, no duration, no source icon at this detail level

#### Scenario: Subgraph / process step box
- **WHEN** a Step node renders in a scene with `detail === "subgraph"` and the scene's `layout.kind === "process"`
- **THEN** it appears as a full process step box with the big numeral on the left, the full instruction text in body type, the duration in mono, and the equipment edges visible to nearby equipment nodes

#### Scenario: Morph between representations
- **WHEN** a scene transition moves a Step node from a `world` detail level to a `subgraph` + process detail level
- **THEN** the renderer transitions the node by attribute interpolation on width, height and rx (pill geometry → process-box geometry), text content via crossfade, and concurrently fades in the duration and equipment-link affordances; the underlying node identity is preserved across the transition

### Requirement: Level-of-detail rendering

Each scene SHALL declare a `detail` field with one of the values `world`, `subgraph`, or `inspector`. The renderer SHALL adjust the visibility and density of visual elements based on the active scene's detail level.

#### Scenario: Edge predicate labels respect detail level
- **WHEN** the active scene's detail is `world`
- **THEN** no edge predicate labels render, regardless of which predicates are visible

#### Scenario: Edge predicate labels on subgraph
- **WHEN** the active scene's detail is `subgraph`
- **THEN** edge predicate labels render for highlighted edges (e.g. `usesIngredient`, `canSubstituteFor`)

#### Scenario: Node sub-labels respect detail level
- **WHEN** the active scene's detail is `world`
- **THEN** Recipe meta lines ("7 steps · 8 ingredients"), Step duration meta, and source-attribution text are hidden; only the primary node label renders

#### Scenario: Node sub-labels on subgraph
- **WHEN** the active scene's detail is `subgraph`
- **THEN** Recipe meta lines, Step duration meta, source-attribution text and per-node source icons all render

#### Scenario: Inspector detail
- **WHEN** the active scene's detail is `inspector`
- **THEN** the full per-node property card renders for the anchored node, including all properties and all incoming and outgoing edges with their predicates

### Requirement: Camera operations include both zoom and pan

The renderer SHALL support camera viewBox interpolation in three modes: zoom (changing the viewBox dimensions while keeping its centre stable), pan (translating the viewBox centre while keeping its dimensions stable), and zoom-and-pan (concurrent interpolation of both). Vignette A uses pan between source-document beats; vignettes B, C, D, E use zoom for the world-view → subgraph transition.

#### Scenario: Pan between sources in vignette A
- **WHEN** vignette A advances from one source-document ingestion beat to the next
- **THEN** the camera viewBox translation interpolates from the current source's framing to the next source's framing at the same zoom level

#### Scenario: Zoom on world-view → subgraph
- **WHEN** vignettes B, C, D or E advance from world view to subgraph view
- **THEN** the camera viewBox dimensions interpolate from the world-view framing to the subgraph framing; the centre may shift concurrently if the subgraph is offset from the world's centroid

### Requirement: Process composition pattern

For process-layout scenes, the canvas SHALL render variable-width step boxes (proportional to duration), ingredient + equipment nodes as chips below each step lane (per the prior round), time-axis hairline + mono ticks at the top, and restrained optimisation marks (parallelise, substitute, skip). Each step's chip cluster SHALL be independent — repeated node references across steps produce repeated chips, one per step.

#### Scenario: Per-step chip clusters, no dedup

- **WHEN** the process layout renders chips for ingredient + equipment
- **THEN** the renderer iterates over EVERY step's outgoing usesIngredient + usesEquipment edges and renders a chip for each, regardless of whether that node id has already been rendered under another step; the visual result is N copies of a shared equipment chip if N steps reference it

#### Scenario: Parallelised lane-1 step right-aligned to simmer

- **WHEN** a step renders in lane 1 with override `state: 'parallelise'` and a tStart that places its end-time at the lane-0 reference step's end-time
- **THEN** the lane-1 step's right-edge x EQUALS the reference lane-0 step's right-edge x (within 2 px tolerance); the step is NOT centred on its left-edge x via the cumulative lane-0 minute mapping

### Requirement: Global theme switch

The visual system SHALL support exactly two themes (dark and light), selected globally by a single `data-theme` attribute on the document root. Chrome and canvas always share the same theme. No per-scene theme divergence.

#### Scenario: Theme flip
- **WHEN** `document.documentElement.dataset.theme` changes from `"dark"` to `"light"`
- **THEN** every CSS custom property defined in tokens.css resolves to its light-theme value within one animation frame; the chrome and canvas both update consistently

#### Scenario: No per-scene theme override
- **WHEN** any scene file declares its content
- **THEN** the scene MAY NOT include a `canvasTheme` or `chromeTheme` field; the renderer ignores any attempt to override the global theme per scene

#### Scenario: In-browser theme toggle in dev / capture
- **WHEN** the demo runs in `mode=dev` or `mode=capture`
- **THEN** a theme toggle affordance is present in the top bar; clicking it flips `data-theme` between `dark` and `light`

### Requirement: Reading from 30 metres

All audience-visible text SHALL be legible from row 30 of a 240-seat room at 1920×1080 projection.

#### Scenario: Minimum text size
- **WHEN** any audience-visible text is committed to the design
- **THEN** its rendered size at 1920×1080 native resolution is at least 14px (or its mapped token equivalent); smaller text appears only in dev-mode overlays

#### Scenario: Edge contrast
- **WHEN** an edge renders against the canvas background in dark mode
- **THEN** the edge stroke colour is at least `#7B8696` against the `--bg-1` value `#0F1419` (or the closest token equivalent), giving a relative luminance ratio that survives projector compression

### Requirement: Provenance affordance is always-visible

For every non-Source node rendered after vignette A, a small "source" icon SHALL appear in the node's top-right corner. The affordance SHALL NOT depend on hover state.

#### Scenario: Always visible
- **WHEN** a node renders on the canvas
- **THEN** the source icon is part of the static node design; it does not appear on hover and disappear on hover-out

#### Scenario: Clickable
- **WHEN** the presenter clicks the source icon on a node
- **THEN** the node's detail pane opens and displays its source list

### Requirement: Image-generated visual assets

Source documents in vignette A, recipe-card hero images and the dietary-guide PDF SHALL be generated visual assets via OpenAI `gpt-image-2`. Generation prompts SHALL steer palette, stroke weight, corner radius and style consistency.

#### Scenario: Asset generation script exists
- **WHEN** asset generation runs
- **THEN** a committed script at `scripts/generate-assets.mjs` (or equivalent) iterates a list of per-asset prompts and writes output to `src/assets/generated/`

#### Scenario: No real brand names in generated output
- **WHEN** a generated asset is reviewed before commit
- **THEN** the asset contains no real-world brand names, real-world logos, or recognisable faces; if any appear, the asset is regenerated

#### Scenario: Style consistency
- **WHEN** multiple assets in the same scene render side by side
- **THEN** they share a deliberate style budget (palette, paper feel, photo treatment) declared in the generation prompts

#### Scenario: Source-document image z-order
- **WHEN** a source-document image is visible on the canvas (vignette A's `show-X` / `ingest-X` beats)
- **THEN** the image is the last child of the canvas SVG tree (top z-order); every graph node group and every edge group sits beneath it; node-entry transitions during ingestion play under the card and become visible to the audience only as the card shrinks / fades

### Requirement: Modes

The demo SHALL run in one of three modes selected by a `?mode=` URL parameter: `stage` (default), `capture`, or `dev`.

#### Scenario: Stage mode
- **WHEN** the URL has `?mode=stage` or no `mode` parameter
- **THEN** the workspaces sidebar is visible; the beat counter is hidden; in-context CTAs are clickable; this is what the presenter drives live

#### Scenario: Capture mode
- **WHEN** the URL has `?mode=capture`
- **THEN** the workspaces sidebar is hidden; the demo looks like a consistent product driven by typed prompts; scenarios advance via keyboard shortcuts (arrow keys, 1–5); this is used for screenshots, embedded clips and headless PNG capture

#### Scenario: Dev mode
- **WHEN** the URL has `?mode=dev`
- **THEN** stage mode plus beat counter, current-beat indicator, and debug overlays are visible; a theme toggle is available

### Requirement: Multi-source card placement uses target cluster centroids

When a vignette-A show beat renders multiple source-cards simultaneously, each card SHALL be positioned at its source node's world-view position (the extractedFrom-neighbour centroid). Cards SHALL NOT be laid out in a uniform row at canvas mid-height.

#### Scenario: Cards land in their cluster regions

- **WHEN** a multi-source show beat renders
- **THEN** each card's `(x, y)` centre equals `world.positions[sourceId]` for the corresponding source node; cards appear spread across the canvas in their natural cluster regions

#### Scenario: Card scale prevents intra-cluster overlap

- **WHEN** 2–3 source-cards render together
- **THEN** each card uses scale 0.7 (default card width × 0.7); when 4 or more cards render together they use scale 0.55

#### Scenario: Card position hands off to source-node position on extract

- **WHEN** an extract beat begins (after a show beat)
- **THEN** the source NODE renders at the same canvas position the source-card occupied during the show beat; the card's shrink-and-fade animation visually hands off to the small source-node at the same anchor

### Requirement: Split-screen before/after process comparison

For vignette C's impact beat, the canvas SHALL render two process compositions simultaneously on a SHARED time scale: original (top half, dimmed) extending across the canvas width, optimised (bottom half, full colour) extending proportionally less.

#### Scenario: Single shared time axis above the top half

- **WHEN** the impact beat renders
- **THEN** exactly one time-axis hairline + tick label row renders, positioned above the top half (y ~150); ticks emit at every 30-min interval from 0 to 150 plus a final tick at 158; the bottom half does NOT carry its own axis

#### Scenario: Shared pxPerMin across both halves

- **WHEN** the impact beat computes positions for both halves
- **THEN** both halves use the SAME pxPerMin value (computed from the original's 158 min); the optimised half is visibly shorter because its 48-min total at the same scale takes proportionally less horizontal space

#### Scenario: Vertical separation between halves ≥ 200 px

- **WHEN** the impact beat renders both halves with their chip clusters
- **THEN** the gap between the bottom of the top-half chip cluster (highest y of any chip) and the top of the bottom-half lane (lowest y of any step box) is at least 200 px; the audience can visually separate the two halves

### Requirement: Distinct visual treatments for ontology node types

The renderer SHALL render each of the new ontology node types (`Process`, `ProcessStep`, `Class`, `Tool`, `Substitution`) with a visually distinct shape and treatment so the audience can read abstraction level (process / step / class / tool / substitution) at a glance. Instance-level nodes (`Recipe`, `Step`, `Ingredient`, `Equipment`, `Source`, `DietaryRule`) keep their existing treatments.

#### Scenario: Process node visual

- **WHEN** a `Process` node renders
- **THEN** it is an outlined rounded rectangle with a DOUBLE border (two concentric stroke lines, ~3px apart); fill is `bg-3`; border colour is `accent-2`; dimensions 200 × 56; label text is the node's display name in the standard text-base font

#### Scenario: ProcessStep node visual

- **WHEN** a `ProcessStep` node renders
- **THEN** it is a FILLED rounded rectangle; fill is `accent-2`; text colour is `text-inverse`; dimensions 160 × 44; label is the node's display name

#### Scenario: Class node visual

- **WHEN** a `Class` node renders
- **THEN** it is an outlined rounded rectangle with a DASHED border (stroke-dasharray `4 3`); fill is `bg-3`; border is `edge-default`; dimensions 140 × 40; label is the node's display name

#### Scenario: Tool node visual

- **WHEN** a `Tool` node renders
- **THEN** it has a card-with-icon-corner silhouette (rectangle with a small triangular notch clipped from the top-right corner suggesting an app icon); fill is `accent-4`; text colour is `text-inverse`; dimensions 140 × 56; label is the node's display name

#### Scenario: Substitution node visual

- **WHEN** a `Substitution` node renders
- **THEN** it is a rounded chip (high border-radius) with a small swap-arrow glyph at the centre or left edge; fill is `accent-1`; text colour is `text-inverse`; dimensions 120 × 32; label is short text (e.g. "swap" or the from→to ingredient pair as mono text)

#### Scenario: New CSS classes / tokens

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains CSS rules for `.type-Process`, `.type-ProcessStep`, `.type-Class`, `.type-Tool`, `.type-Substitution` that apply the visual treatments above; `src/styles/tokens.css` carries any required new tokens (e.g. `--accent-4-soft` for Tool node hover states if needed)

### Requirement: Edge label rendering

When a beat carries `showEdgeLabels: true`, every visible edge SHALL render a `<text>` element at the edge midpoint. The text content reads from a per-predicate map. The label has a small background fill (so it reads over the edge line and underlying nodes) and renders in a mono font at projection-readable size.

#### Scenario: Label element shape

- **WHEN** an edge label renders
- **THEN** the SVG output is a `<text>` element with `text-anchor="middle"`; CSS class `edge-label` + `mono`; coordinates `(x1 + x2) / 2, (y1 + y2) / 2 - 6` (slight vertical offset above the line); the text content is the predicate-label-map lookup

#### Scenario: Label background

- **WHEN** an edge label renders
- **THEN** a `<rect>` element renders BEHIND the text with fill `bg-3` and rounded corners, sized to fit the text + 6px padding; this gives the label a chip-like background that reads over edges and nodes

#### Scenario: Label fade

- **WHEN** the active beat changes from `showEdgeLabels: true` to a beat without the flag
- **THEN** every label's opacity animates from 1 to 0 over ~600ms via framer-motion; once faded, labels stop rendering (component unmounts via `AnimatePresence`)

#### Scenario: Label colour matches dim state

- **WHEN** the edge that owns the label is dimmed (per the existing `is-dimmed` rule)
- **THEN** the label opacity drops to ~0.4; it does not animate the colour separately

### Requirement: NATURAL_BBOX + canonical bbox tables include new types

The bbox tables in `scripts/layout-world.mjs`, `scripts/layout-scenes.mjs`, and `src/data/loaders.ts` SHALL carry matching dimensions for the 5 new node types. The dimensions match the visual treatments above.

#### Scenario: Single source of truth

- **WHEN** the bbox tables are inspected
- **THEN** the dimensions for `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution` match across all three files; any mismatch would cause layout vs rendering drift

### Requirement: Substitution outbound edges have predicate-specific stroke treatments

Each of the 4 Substitution edge predicates SHALL render with a distinct stroke treatment so the audience reads the substitution structure ("which is the source", "which is the target", "what triggered it", "where is it anchored") at a glance.

#### Scenario: hasSubstitution edge stroke

- **WHEN** an edge with predicate `hasSubstitution` renders
- **THEN** stroke is `var(--accent-1)`, stroke-width 2.2, solid; matches the Substitution node's fill color visually

#### Scenario: from / to edge stroke

- **WHEN** an edge with predicate `from` or `to` renders
- **THEN** stroke is `var(--edge-default)`, stroke-width 1.6, solid; matches the standard edge appearance

#### Scenario: reason edge stroke

- **WHEN** an edge with predicate `reason` renders
- **THEN** stroke is `var(--accent-3)`, stroke-width 1.4, dasharray `4 4`; matches the governedBy edge family (which it semantically belongs to — the rule that caused the substitution)

#### Scenario: New CSS classes

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains rules for `.predicate-hasSubstitution`, `.predicate-from`, `.predicate-to`, `.predicate-reason` matching the strokes above

### Requirement: App-screenshot assets exist + render at projection-readable size

E's `take-actions` beat SHALL render action visuals exclusively in the right-edge sidebar (the existing `StreamingContextPanel`). It SHALL NOT use canvas-anchored overlay assets (no per-action PNGs, no app-screenshot PNGs anchored to Tool nodes). The only asset PNGs E may reference are two small app-icon PNGs (`app-icon-calendar.png`, `app-icon-shopping.png`, ~32 px render size) embedded inside the sidebar cards.

#### Scenario: Only two PNG assets, both small icons

- **WHEN** `src/assets/generated/` is scanned for E-related assets after this change lands
- **THEN** exactly two files SHALL exist for E: `app-icon-calendar.png` and `app-icon-shopping.png`; no `calendar-app.png`, no `shopping-list-app.png`, no per-card calendar/shop PNGs from any prior iteration

#### Scenario: Icons are chromakeyed transparent

- **WHEN** an app-icon PNG is inspected
- **THEN** its outer background is transparent (alpha = 0 outside the icon glyph); the icon itself is a solid coloured rounded-square with a contrasting glyph; generated via `assetgen --transparent`

#### Scenario: Icon legibility at 32 px

- **WHEN** an app icon renders inside an `ActionCard` at its target size (~32 × 32)
- **THEN** the icon SHALL read as the intended app type (calendar / shopping) at audience distance; if a 32 px render is illegible the asset SHALL be regenerated, not rescaled larger

### Requirement: Pulse animation for context-reading visual

The renderer SHALL support a pulse animation on individual nodes. In vignette E this drives two distinct beats:

- Beat 2 (`read-context`): a beat-mount pulse sequence walks `tool-pantry` → `tool-calendar` → `tool-budget` (3 Tools only; `tool-shopping-list` is excluded as a write-only destination). Each pulse fires for ~600 ms with a ~400 ms stagger. A sidebar card streams in alongside each pulse (synchronised via the same scheduler).
- Beat 3 (`take-actions`): pulses fire per-action — each `actionCards` entry's `toolId` field drives a pulse on that Tool simultaneous with the card's sidebar entry. 5 calendar-card arrivals → 5 `tool-calendar` pulses; 3 shopping-card arrivals → 3 `tool-shopping-list` pulses.

#### Scenario: read-context tools pulse sequence

- **WHEN** the `read-context` beat resolves
- **THEN** `tool-pantry`, `tool-calendar`, `tool-budget` SHALL pulse in that order with ~400 ms stagger; `tool-shopping-list` SHALL NOT pulse in this beat

#### Scenario: take-actions per-card pulse

- **WHEN** each `actionCards` entry mounts in the sidebar
- **THEN** the Tool named in the entry's `toolId` field SHALL pulse for ~600 ms simultaneously with the card's appearance; the two animations SHALL share a single scheduler (no independent timers that could drift)

#### Scenario: Pantry-pulse also flashes the 3 named ingredients

- **WHEN** the `tool-pantry` pulse fires in `read-context`
- **THEN** alongside the Tool pulse, the 3 ingredient nodes `ing-lentils`, `ing-celery`, `ing-fennel` SHALL flash for ~600 ms (the same `node-pulse` animation); they are the structural elements the pantry-read narration names

#### Scenario: CSS class for pulse

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains `.node-pulse` keyframe + animation rules; the keyframe duration matches the per-beat pulse stagger so animations don't overlap their successors

### Requirement: Streaming side-panel for context data

The renderer SHALL support a per-beat `streamingContextLines: string[]` field. When present, the Canvas renders a side-panel on the right edge of the canvas displaying these lines one-by-one with a brief typing-in animation. Used by the `read-context` beat to show the data the agent collected from each tool.

#### Scenario: Beat declares streamingContextLines

- **WHEN** a beat carries `streamingContextLines: ['Pantry → 12 staples available', 'Calendar → 4 nights free', 'Budget → €60 remaining', 'Dietary → partner-vegetarian active']`
- **THEN** a panel renders on the canvas right edge (anchored to viewport, like ConnectorPanels were); lines stream in one per ~400ms; previously-shown lines remain visible; the panel exits on beat-out

### Requirement: hasStep edge color is default-edge (retroactive coverage of c7a8941)

The `hasStep` predicate SHALL render with the default edge color (`--edge-default`), NOT the process-blue color (`--edge-process`). World view paints recipe→step edges for every recipe; using process-blue created a sea of bright-blue connectors. Process beats filter `hasStep` edges out via `visiblePredicates`, so the blue accent was only ever visible in world-view beats where it confused.

#### Scenario: hasStep stroke

- **WHEN** any visible edge has predicate `hasStep`
- **THEN** its stroke color is `var(--edge-default)`; not `var(--edge-process)`

### Requirement: Source-card halo renders visibly

The source-card image overlay SHALL render with a visible drop-shadow halo so it reads as an object on the canvas surface, not as a flat overlay. The implementation MAY use CSS `filter: drop-shadow(...)` OR an SVG `<filter>` element with `<feDropShadow>`; whichever path produces a halo reliably across modern browsers.

#### Scenario: Visible drop-shadow on source-card image

- **WHEN** a source-card renders in the canvas (vignette A *-show beats)
- **THEN** the image element has a visible drop-shadow halo (sized per the existing `--source-card-shadow` token); the shadow is perceivable from the back of a projection room (i.e. extends ≥ 16px from the image edge with sufficient contrast)

#### Scenario: Fall back to SVG filter if CSS filter is broken

- **WHEN** the implementation uses `filter: drop-shadow(...)` via CSS AND the shadow does not render in the canvas's browser context
- **THEN** the implementation SHALL switch to an SVG `<filter>` definition (defined once in a `<defs>` block) with `<feDropShadow>` parameters matching the token; the image element references it via `filter="url(#source-shadow)"`

### Requirement: Suggestion cards visual treatment (B redesign)

Vignette B's suggestion cards SHALL have a uniform visual treatment: same width and font size across all 3 cards; title row at ≥ 18px; action-line row at ≥ 16px; cards arranged in a horizontal or vertical row (the existing dock layout) with consistent spacing.

#### Scenario: Card uniformity

- **WHEN** B's `ask-clicked` beat resolves
- **THEN** all 3 suggestion cards have identical width, padding, and font sizes; no card is visually smaller or larger than the others

#### Scenario: Action-line typography

- **WHEN** the action-line text renders
- **THEN** the font size is ≥ 16px; the line MAY wrap if needed (max-width is the card width); ellipsis is NOT applied (audience reads complete text)

### Requirement: Equipment-substitution dual-render in C

In vignette C's `process-optimised` beat, when a step has its equipment substituted via `stepOverrides.equipment`, BOTH the original and the substitute equipment chips SHALL render: original with `is-dimmed` class; substitute at full opacity. The chip-instances renderer SHALL be extended to emit both instances per substituted step.

#### Scenario: Both equipment chips render

- **WHEN** C's `process-optimised` beat resolves AND a step has `equipment` override
- **THEN** the chip-instances for that step include BOTH the original equipment (with `is-dimmed`) AND the substitute (without `is-dimmed`); 2 chips render, not 1

#### Scenario: Chip edges render for both

- **WHEN** both chips render
- **THEN** each chip has its own straight edge back to the owning step; the two edges visually stack but don't visually conflict at projection scale (lint exempts this case via the existing chip-overlap exemption)

### Requirement: beatT progress signal is independent of camera zoom

The Canvas SHALL expose a `beatT` motion value that animates 0 → 1 over 1300 ms starting 600 ms after each `[scene.id, beat.id]` change. The timing matches `zoomT` (the existing camera-spring-derived progress signal) so beats with both signals stay in lockstep. `beatT` SHALL fire even when the beat's `zoomTarget` equals its static camera (no camera delta → `zoomT` stays at 0).

`progressT = max(zoomT, beatT)` SHALL drive `nodeZoomTransitions` lerp AND `fadeNonFocalOnZoom` opacity. This makes both effects available on beats that don't carry a real camera zoom.

#### Scenario: Beat with a real camera zoom

- **WHEN** a beat has `zoomTarget` ≠ static camera AND `nodeZoomTransitions` populated
- **THEN** `progressT` SHALL animate 0 → 1; node positions SHALL lerp from `fromX/fromY` to `toX/toY`; visual outcome SHALL match the pre-existing zoom-coupled behaviour

#### Scenario: Beat without a camera zoom

- **WHEN** a beat has `zoomTarget` === static camera (or no zoomTarget) AND `nodeZoomTransitions` populated AND `fadeNonFocalOnZoom: true`
- **THEN** `progressT` SHALL still animate 0 → 1 (driven by `beatT`); node positions SHALL still lerp; non-focal nodes/edges SHALL still fade

### Requirement: fadeNonFocalOnZoom renders dimmed nodes/edges with progressT-driven opacity

When a beat carries `fadeNonFocalOnZoom: true` and `focalCluster`, the Canvas SHALL render each visible node outside the focal cluster wrapped in a `<g>` whose inline `opacity` equals `Math.max(0, 1 - progressT)`. The `<Edges>` component SHALL receive `dimmedFadeOpacity={Math.max(0, 1 - progressT)}` and multiply it into the `animate.opacity` of each edge whose endpoint is in `dimmedNodeIds`.

#### Scenario: Non-focal node fades

- **WHEN** `fadeNonFocalOnZoom: true` and `progressT` reaches 1
- **THEN** every node not in `focalCluster` SHALL render at opacity 0; the focal-cluster nodes SHALL remain at opacity 1

#### Scenario: Non-focal edge fades

- **WHEN** `fadeNonFocalOnZoom: true` and `progressT` reaches 1
- **THEN** every edge with at least one endpoint not in `focalCluster` SHALL render at opacity 0; edges with both endpoints in `focalCluster` SHALL remain at opacity 1

#### Scenario: Inline opacity over motion.g for the fade wrapper

- **WHEN** the renderer wraps a dimmed node for the fade
- **THEN** it SHALL use a plain `<g style={{ opacity: ... }}>` (NOT a `motion.g` with an `animate` prop) so the opacity stays driven by React state every frame the camera spring updates `beatT`/`zoomT`; a `motion.g animate` would start an independent animation that decouples from the progress signal

### Requirement: Sidebar action-card visual treatment

Beat 3's action cards in the right-edge `StreamingContextPanel` SHALL share a consistent visual treatment: a small app icon (~32 px square, PNG from the bundled set) on the left, a bold title text (font-weight ≥ 600), and a muted subtitle text (font-weight 400, lower contrast) on a second row. Cards SHALL have a subtle background fill or border that distinguishes them from the bare panel; no drop-shadow inside the panel.

#### Scenario: Two-row card with icon

- **WHEN** an action card renders
- **THEN** it contains an `<img>` element referencing the bundled app-icon PNG (via static import), a bold `<span>` for the title, and a muted `<span>` for the subtitle; the layout is icon-on-left + two stacked text rows; no third row, no inline chip, no per-card shadow

#### Scenario: Calendar vs shopping cards visually distinguishable

- **WHEN** calendar-icon cards render alongside shopping-icon cards
- **THEN** the visual distinction MAY come from the icon itself (orange-accented calendar vs green-accented shopping) and/or from a subtle accent-colour treatment on the card border; the cards SHALL NOT use radically different shapes or layouts

### Requirement: Sidebar context-card visual treatment (beat 2)

Beat 2's context cards in the same panel SHALL use a distinct, simpler treatment: a small coloured dot prefix (~8 px diameter) on the left, conversational text in the agent's voice, NO icon, NO subtitle row. The dot colour matches the tool the card is reporting on (Pantry: muted blue, Calendar: muted blue, Budget: muted blue — uniform dot colour acceptable since the text names the tool). Distinct from beat-3 action cards by virtue of "dot vs icon" and "single text vs title+subtitle".

#### Scenario: Single-row card with dot prefix

- **WHEN** a beat-2 context card renders
- **THEN** it contains a small coloured dot element + a single text span; no icon, no second row; the visual differs clearly from beat-3 action cards so the audience reads "this is reading" vs "this is acting"

### Requirement: Sidebar auto-scroll on card arrival

The `StreamingContextPanel` SHALL auto-scroll its inner content on each new card mount so the most-recently-mounted card sits pinned at the bottom of the visible viewport. CSS `scroll-behavior: smooth` SHALL drive the animation. Older cards SHALL scroll off the top once the panel fills; no manual scrollbar is exposed.

#### Scenario: Latest card pinned at bottom

- **WHEN** a new card mounts in the panel after the panel content already fills the viewport
- **THEN** the panel SHALL smoothly scroll so the new card is fully visible at the bottom edge; the oldest card(s) scroll out of view at the top; the panel SHALL NOT render a visible scrollbar

#### Scenario: Final state shows recent cards only

- **WHEN** the take-actions beat completes (all 8 cards have mounted) and the panel viewport holds fewer than 8 cards
- **THEN** the visible state SHALL show the most recent ~3-4 cards (the exact count depends on viewport height); the older cards are scrolled out of view but remain in the DOM (no card is destroyed during the beat)

### Requirement: Tools opacity gate carve-out for E's beat-1 intra-beat reveal

The existing `toolsOpacityTarget` gate (which hides Tool nodes outside vignette E) SHALL be extended to support an intra-beat reveal: when vignette is `e` AND beat is `world-opener`, Tools render at opacity 0 by default, but flip to opacity 1 when `useSceneState.toolsRevealed` is `true`. The flag is reset to `false` on every beat-1 mount; the connect-CTA handler flips it to `true`.

#### Scenario: Tools hidden at beat-1 entry

- **WHEN** vignette E is freshly entered (cadence leg2-in or jumpBeat) AND beat is `world-opener` AND no CTA has been clicked yet
- **THEN** `toolsOpacityTarget === 0`; all 4 Tool nodes render at opacity 0

#### Scenario: Tools revealed by CTA click

- **WHEN** the user clicks `e.cta.connect` on the `world-opener` beat
- **THEN** `useSceneState.toolsRevealed` is set to `true`; on the next render `toolsOpacityTarget === 1`; the 4 Tools fade in over ~600 ms via the existing fade transition on the Tool node group

#### Scenario: Tools-revealed flag survives the advance

- **WHEN** the connect handler advances to `read-context` (~600 ms after the flag flip)
- **THEN** Tools remain at opacity 1 in `read-context` (per the existing gate: outside `world-opener` Tools are always opacity 1 in vignette E); the `toolsRevealed` flag is no longer load-bearing past beat 1 but it does no harm if it persists

### Requirement: revealNonFocalOnMount beat flag

A new optional boolean field `Beat.revealNonFocalOnMount` SHALL govern beat-2-style "fade everything in on mount" behaviour. When `true`, every visible canonical node NOT in `focalCluster` (and every edge with at least one such endpoint) SHALL fade IN from opacity 0 to opacity 1 over ~800 ms when the beat mounts. This is the inverse polarity of the existing `fadeNonFocalOnZoom` (which fades OUT during a zoom dive). The two flags SHALL NOT be set on the same beat simultaneously.

#### Scenario: Non-focal nodes fade in

- **WHEN** a beat carries `revealNonFocalOnMount: true` and `focalCluster: [...]`
- **THEN** on beat mount, every visible node not in the focal cluster opacity-animates 0→1 over ~800 ms; focal cluster nodes (which were already visible from the previous beat) remain at opacity 1 throughout

#### Scenario: Non-focal edges fade in

- **WHEN** `revealNonFocalOnMount: true`
- **THEN** every edge whose endpoints contain at least one non-focal visible node SHALL also opacity-animate 0→1 in lockstep with the node fade; edges between two focal-cluster nodes stay at opacity 1

#### Scenario: Mutually exclusive with fadeNonFocalOnZoom

- **WHEN** a beat declares both `revealNonFocalOnMount: true` AND `fadeNonFocalOnZoom: true`
- **THEN** behaviour is undefined; the configuration SHALL be considered a lint failure and SHOULD be caught by `npm run lint:layout` or similar

