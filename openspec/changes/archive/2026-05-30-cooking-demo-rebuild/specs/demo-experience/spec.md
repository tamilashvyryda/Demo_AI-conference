## ADDED Requirements

### Requirement: Five-vignette structure

The demo SHALL consist of exactly five vignettes labelled A through E, in fixed order, sharing one underlying graph dataset.

#### Scenario: Vignette navigation
- **WHEN** the presenter clicks a vignette in the workspaces sidebar
- **THEN** the canvas substrate does not re-mount; the camera moves, the highlight mask changes, the dock content changes, but the underlying SVG node tree persists

#### Scenario: Continuous canvas
- **WHEN** the presenter switches from one vignette to another
- **THEN** the audience perceives one continuous app, not five separate apps

### Requirement: Vignette A — Ingest

Vignette A SHALL be the exception to the world-view-opener scene rhythm. It SHALL begin zoomed in on a single source document, then iteratively ingest each source by extracting its entities into graph nodes, then pan the camera to the next source's region, repeating until all sources are ingested. The final beat SHALL zoom out to the full-graph world view.

#### Scenario: Cold open blank canvas
- **WHEN** the demo loads at vignette A beat 0
- **THEN** the canvas is blank (only the chrome is visible); no source documents and no graph nodes are rendered yet; a primary CTA (labelled from copy.en.json, e.g. "Show first source") is the affordance to advance

#### Scenario: First source document appears
- **WHEN** the presenter clicks the cold-open CTA
- **THEN** the first source document fades or scales in to a near-fullscreen rendering of its generated alpha-cutout asset; the camera framing centres on it; the CTA updates to the next-beat action (e.g. "Extract entities")

#### Scenario: Source document centres on extracted-cluster centroid
- **WHEN** a source-document image is rendered in any `show-X` or `ingest-X` beat
- **THEN** its anchor position is the geometric centroid of the world-view positions of the nodes that extract from it (every node with an outgoing `extractedFrom` edge whose target is this source); the camera viewBox frames this centroid; the right-side rail position of the source NODE used by other vignettes' world view does not apply here

#### Scenario: Source-card sits in the top z layer while visible
- **WHEN** a source-document image is rendered in vignette A
- **THEN** it paints above every graph node and every edge in the SVG z-order; entities lifting off it during the ingestion animation animate underneath the card and become visible only once the card has shrunk / faded

#### Scenario: Source document carries an app-rendered attribution label
- **WHEN** a source document is displayed at near-fullscreen
- **THEN** an attribution label rendered by the app (e.g. "Tim Mälzer · Blog", "Cornelia Poletto · Magazin", "Steffen Henssler · Kochbuch") is overlaid near the source asset's edge in the demo's standard sans-serif chip styling; the chef name comes from `copy.en.json` keyed by the source's id; the label SHALL NOT be baked into the generated asset itself

#### Scenario: One-source ingestion beat
- **WHEN** the presenter clicks the primary CTA on a visible source-document beat
- **THEN** the visible source document shrinks toward the canvas edge or fades, and entities (recipes, ingredients, equipment, steps, dietary rules where present) lift off it and appear as graph nodes adjacent to where the source was; each new node carries an `extractedFrom` edge to the source

#### Scenario: extractedFrom edges render during the current ingest beat
- **WHEN** an `ingest-X` beat is active (the beat after `show-X`, while the source-card is shrinking and entities are lifting off)
- **THEN** every `extractedFrom` edge from a node in the freshly-ingested cluster to source `X` renders, and only those — earlier sources' extractedFrom edges do NOT re-render in this beat (their connection is implicit from the per-node source icon)
- **AND** the visible edge count for the beat stays under the global per-beat ceiling (`MAX_VISIBLE_EDGES`)

#### Scenario: First ingest animation runs slower than subsequent ones
- **WHEN** vignette A ingests its FIRST source document (the first time the audience sees the lift-off pattern)
- **THEN** the source-shrink + entities-lift-off sequence runs at an extended duration of approximately 3000 to 4000 ms so the audience can read the mechanism; subsequent source ingestions (sources 2 through N) run at approximately half that duration (1200 to 1800 ms)

#### Scenario: Camera pans to the next source
- **WHEN** the presenter advances past a source's ingestion beat and another source remains to be ingested
- **THEN** the camera pans (translation, optionally combined with a brief zoom-out) to a new region of the canvas where the next source document appears at near-fullscreen

#### Scenario: Repeat per source
- **WHEN** vignette A is in progress
- **THEN** the ingestion-then-pan loop repeats once for each generated source asset (five canonical sources: hand-written recipe card, recipe blog, magazine spread, tinned-food back-label, dietary guide)

#### Scenario: Final zoom-out to world view
- **WHEN** the presenter completes the last source ingestion beat
- **THEN** the camera zooms out to the full-graph world view; all ingested nodes are visible in their committed world-view positions; the source-document images are no longer rendered full-size and instead each surviving non-Source node displays a small per-node "source" icon in its top-right corner

### Requirement: Vignette B — Knowledge assistant

The system SHALL present a single typed prompt about a wilting ingredient, then on click produce a ranked answer that includes at least one "one swap away" alternative computed via canSubstituteFor edges.

#### Scenario: Prompt entry
- **WHEN** the demo loads at vignette B beat 0
- **THEN** the prompt bar pre-fills with the wilting-fennel question; no external system notifications are involved

#### Scenario: Answer composition
- **WHEN** the presenter clicks "Ask"
- **THEN** the relevant subgraph lights up; the right-hand dock fills with a numbered answer of three or four candidate recipes plus one explicitly marked "one swap away" candidate

#### Scenario: One-swap punchline
- **WHEN** the answer dock renders
- **THEN** at least one answer row is visually distinguished as the swap candidate, with a label or marker indicating the substitution edge that produced it

### Requirement: Vignette C — Process optimisation under a time constraint

The system SHALL present a "30 minutes less to cook this" prompt anchored on a recipe the audience has already seen, then on click rearrange the recipe-as-process into a process-flow layout with three optimisation moves visible in place: parallelise, skip, substitute.

#### Scenario: Process layout snap
- **WHEN** the presenter clicks "Suggest changes"
- **THEN** the recipe's step nodes detach from their world-view positions and snap into a left-to-right process composition; a time axis appears at the top of the canvas

#### Scenario: Three moves visible
- **WHEN** the process layout settles
- **THEN** one step is marked parallelised (sibling above main lane), one is marked skipped (strike-through), and one is marked substituted (accent outline)

#### Scenario: Impact reveal
- **WHEN** the presenter clicks "Show impact"
- **THEN** the dock fills with side-by-side numbers (original vs. compressed total time, taste-confidence indicator, equipment occupancy delta)

### Requirement: Vignette D — Autonomous multi-step automation

The system SHALL execute a multi-step "plan my dinners this week" agent task that visibly reads from external system connectors and writes to external system outputs, with the graph as the agent's reasoning surface.

#### Scenario: Single click trigger
- **WHEN** the presenter clicks "Plan my dinners this week"
- **THEN** an append-only agent-reasoning stack begins filling on the left edge of the canvas; the rest of the beat runs without further clicks

#### Scenario: External data fetches visible
- **WHEN** an agent step reads from an external system (Calendar, Pantry, Family Preferences, Budget)
- **THEN** the source connector panel briefly animates an arrow into the graph as data flows in

#### Scenario: External side effects visible
- **WHEN** the agent places the grocery order
- **THEN** a confirmation strap appears in the right-hand output panel; when the agent schedules the oven preheat, a "next action" chip appears in the canvas corner

### Requirement: Vignette E — Dynamic update with variant composition

The system SHALL absorb a partner-turned-vegetarian constraint, re-classify all rotation recipes in a single sweep, then compose vegetarian variants of three favourite recipes that visibly emerge from their parent recipe nodes.

The constraint MUST arrive as a user-typed prompt in the same prompt-bar surface that vignettes B/C/D use — NOT as a chrome notification toast. The presenter (in their narrator role) speaks the constraint as if from the user.

#### Scenario: User types the constraint as a prompt
- **WHEN** vignette E opens
- **THEN** the prompt bar types in the constraint (e.g. "Partner went vegetarian — adapt my rotation") and the primary CTA reveals as "Apply"; no toast / notification chrome appears

#### Scenario: Reclassification sweep
- **WHEN** the presenter clicks "Apply" after reviewing the proposed change
- **THEN** every visible recipe node ripples a colour change indicating its new classification (already works / one swap away / blocked) in a single coordinated animation

#### Scenario: Variant composition
- **WHEN** the presenter clicks "Compose variants"
- **THEN** three new recipe nodes visibly emerge from their parent recipes via canSubstituteFor traversal, with a "variant-of" edge linking back to the original

#### Scenario: Version history
- **WHEN** the variant composition completes
- **THEN** a version-history entry records the change with the constraint added, the recipes re-classified, and the variants composed

### Requirement: Click-driven, no auto-advance

Every state change SHALL be the consequence of a presenter action on a visible affordance. The demo SHALL NOT advance on a timer.

#### Scenario: Beat advance
- **WHEN** a beat is on screen and no presenter action occurs
- **THEN** the beat remains on screen indefinitely; no `setTimeout` advances it

#### Scenario: Presenter-visible CTAs
- **WHEN** a beat expects the presenter to advance
- **THEN** the affordance to advance is a visible in-product control (button, node, notification, CTA card); the audience can see what the presenter is about to click

### Requirement: Scene rhythm

Vignettes B, C, D and E SHALL open with the same five-phase rhythm: camera zoomed out to the full-graph world view, prompt or notification surface appears in the top-centre bar with a character-by-character typing animation, the presenter advances the beat, the camera flies into the relevant subgraph as the answer composes, the dock fills with the deliverable. Vignette A is the exception (see Vignette A — Ingest).

#### Scenario: World-view opener
- **WHEN** a vignette other than A begins
- **THEN** the camera shows the world view first (all canonical world-view nodes visible) for at least 600ms before the prompt typing animation begins

#### Scenario: World-view beats render structural edges
- **WHEN** a beat is a world-view beat (vignette A's `finalise` or vignettes B/C/D/E's `world-opener`)
- **THEN** the structural edges connecting the visible canonical world-view nodes render — at minimum `governedBy` (recipe → dietary rule) and `extractedFrom` (node → source) — so the audience reads the graph as a connected knowledge structure, not a node cloud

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
- **THEN** the camera interpolates its viewBox to frame the relevant subgraph; other nodes fade; the dock fills with the deliverable

### Requirement: Audience promises

The audience SHALL leave the demo able to say five things, in their own words:
1. A knowledge graph makes how a real domain actually works visible.
2. A newcomer can extract usable knowledge from one in seconds.
3. The graph helps you improve what you do, not just document it.
4. Agents can act on the graph because the graph holds the rules they need.
5. The graph absorbs constraints when the world changes and composes new content from rules it already knew.

#### Scenario: Promises landed
- **WHEN** the presenter completes the five vignettes
- **THEN** each of the five audience promises is grounded in a specific beat the audience has just seen
