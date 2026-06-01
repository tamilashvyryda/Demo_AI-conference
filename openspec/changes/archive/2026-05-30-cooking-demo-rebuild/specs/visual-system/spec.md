## ADDED Requirements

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

For scenes whose content is a process (vignettes C and D step traversal), the canvas SHALL use a deterministic process-flow composition: horizontal lanes, a time-axis hairline at the top with Roboto Mono tick labels, big Roboto numerals (display size) as visual anchors for each step, and restrained marks for parallelise / skip / substitute moves.

#### Scenario: Time axis hairline
- **WHEN** a scene with `layout.kind === "process"` renders
- **THEN** a thin horizontal axis sits at the top of the canvas area; mono tick labels mark time intervals; the original total duration and the compressed duration are both labelled

#### Scenario: Big numeral per step
- **WHEN** a step node renders in process composition
- **THEN** a Roboto numeral at the spec's `--text-display` size anchors the step's left edge; the step's instruction text sits to the right of the numeral at body size

#### Scenario: Parallelise mark
- **WHEN** the agent suggests parallelisation
- **THEN** the parallel step renders in a sibling lane (above the main lane) with a dashed connector between the parallelised pair; both share the same time-axis interval

#### Scenario: Skip mark
- **WHEN** the agent suggests skipping a step
- **THEN** the skipped step renders with a strike-through on its name and a desaturated outline; the step occupies its original position in the sequence

#### Scenario: Substitute mark
- **WHEN** the agent suggests substituting a step
- **THEN** the substituted step renders with the accent-coloured outline; its name shows the new technique; its meta line indicates the original ("was: …")

#### Scenario: Restraint
- **WHEN** a process composition renders
- **THEN** no decorative gradients, glows, drop shadows on step nodes; the visual budget is spent on numerals, axis and marks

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
