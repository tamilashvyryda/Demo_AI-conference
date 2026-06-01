# demo-experience Specification

## Purpose
TBD - created by archiving change cooking-demo-rebuild. Update Purpose after archive.
## Requirements
### Requirement: Five-vignette structure

The demo SHALL consist of exactly five vignettes labelled A through E, in fixed order, sharing one underlying graph dataset.

#### Scenario: Vignette navigation
- **WHEN** the presenter clicks a vignette in the workspaces sidebar
- **THEN** the canvas substrate does not re-mount; the camera moves, the highlight mask changes, the dock content changes, but the underlying SVG node tree persists

#### Scenario: Continuous canvas
- **WHEN** the presenter switches from one vignette to another
- **THEN** the audience perceives one continuous app, not five separate apps

### Requirement: Vignette A — Ingest

Vignette A SHALL show progressive ingestion of cooking knowledge. It opens on the pre-existing ontology scaffold (the agent's competence model of cooking as a process); each subsequent beat ingests one source and attaches its extracted entities (recipes + their steps + ingredients + equipment + source) at canonical world positions, joined to the scaffold via `isA` edges from each recipe to `class-recipe`. The final beat shows the full canonical world (scaffold + all instances) minus the Tools (hidden until vignette E) and minus the dietary instance (hidden until vignette D after the swap).

#### Scenario: A opens with scaffold visible

- **WHEN** vignette A begins
- **THEN** the camera frames the scaffold; the scaffold renders at canonical positions; edge labels are visible per the `showEdgeLabels` requirement

#### Scenario: Per-source extract attaches recipe via isA

- **WHEN** any `*-extract` beat resolves
- **THEN** the recipe ingested by that beat appears at its canonical world position with a visible `isA` edge to `class-recipe`; the recipe's steps + ingredients + equipment also appear at their canonical positions; the source node appears at its canonical position with `extractedFrom` edges from the recipe; the scaffold stays visible

#### Scenario: A finalise shows scaffold + all instances minus dietary + Tools

- **WHEN** vignette A's `finalise` beat resolves
- **THEN** every canonical node except `dietary-partner-vegetarian` (opacity 0) and every Tool node (opacity 0) is visible at its canonical position; all canonical structural edges among visible nodes render; no edge labels

#### Scenario: Voice-over narration lands the recursion

- **WHEN** the presenter narrates the opener beat
- **THEN** the script lands the recursive abstraction explicitly: "knowledge graphs represent process knowledge — cooking is a process, and so are individual recipes; here's the agent's competence-level model of cooking, and we're about to attach YOUR recipes to it" (verbatim wording is the presenter's call; the spec captures the intent)

### Requirement: Vignette B — Knowledge assistant

The system SHALL present a single typed prompt about a wilting ingredient, then on click produce a three-candidate answer that includes one direct match and one explicitly hero-styled "one swap" alternative computed via the canSubstituteFor edge between fennel and celery. The vignette title in audience-visible chrome SHALL be "B — Reason" (replacing the earlier "B — Ask").

#### Scenario: Title is "Reason"

- **WHEN** vignette B appears in the sidebar OR the top-bar breadcrumb
- **THEN** its label is "B — Reason"; the previous "B — Ask" label SHALL NOT appear

#### Scenario: Prompt entry

- **WHEN** the demo loads at vignette B's world-opener beat
- **THEN** the prompt bar types in "Help me use up the fennel before it goes bad." (no "pantry staples" qualifier)

#### Scenario: Answer composition

- **WHEN** the presenter clicks "Ask" (in the prompt-bar, per the `prompt-bar` change)
- **THEN** the camera zooms to a tight 5-node subgraph: ing-fennel, ing-celery, recipe-pasta-fennel, recipe-bolognese, recipe-tomatensuppe; the canSubstituteFor edge between fennel and celery renders highlighted; the right-hand dock fills with three candidate rows

#### Scenario: Three candidate recipes

- **WHEN** the answer dock renders
- **THEN** three rows are shown: (1) Pasta with fennel sauce (direct match), (2) Spaghetti Bolognese (one swap, hero row), (3) Tomatensuppe (creative garnish)

#### Scenario: Bolognese row is the hero

- **WHEN** the bolognese row renders
- **THEN** it uses `--text-xl` (26 px) bold + accent colour and carries an inline sub-note: "fennel → celery in soffritto"; the visual hierarchy makes it the dominant row

#### Scenario: Other rows are larger than body default

- **WHEN** the pasta-fennel + tomatensuppe rows render
- **THEN** they use `--text-lg` (20 px); larger than body default but smaller than the bolognese hero row

#### Scenario: No literal "one swap away" text

- **WHEN** the answer dock renders
- **THEN** no row carries the literal text "one swap away"; the substitution is conveyed visually (highlighted edge + inline soffritto note + accent styling on the hero row) and reinforced by narrator voice

### Requirement: Vignette C — Process optimisation under a time constraint

The system SHALL present a natural-language question about compressing the bolognese cooking time, then play the full optimisation arc per the prior round's structure (world-view opener with camera zoom, process-original, process-optimised, impact). This round tightens four specific behaviours:

#### Scenario: Camera zoom-from-world visible even when entering via cadence

- **WHEN** the presenter clicks vignette C in the sidebar while on another vignette
- **THEN** after cadence's two-leg cross-vignette transition completes (camera arrives at C's opener world-view camera), the zoom-target spring SHALL pause at world view for at least 500 ms before beginning the zoom-to-bolognese animation; the audience sees: cadence inbound → world-view pause (≥500ms) → camera zooms to bolognese cluster over ~1300ms

#### Scenario: Every step shows its own equipment + ingredient chips, even when nodes repeat across steps

- **WHEN** any process beat (process-original, process-optimised) of vignette C renders
- **THEN** each visible step has its own chip cluster below it; the eq-dutch-oven chip appears UNDER steps 1, 2, 3, 4, 5, and 7 (six instances of the same equipment node, one per step that uses it); the chip dedup that limits a node id to one instance per beat SHALL NOT apply

#### Scenario: Parallelised pasta is right-aligned with simmer

- **WHEN** the process-optimised beat renders the parallelised pasta in lane 1
- **THEN** the pasta box's right edge x EQUALS the simmer (lane-0) box's right edge x to within 2 px; visually the pasta sits in lane 1 above the simmer's right half, ending at the same point on the time axis

#### Scenario: Beat 4 has ONE shared time axis spanning the original duration

- **WHEN** the impact beat renders
- **THEN** there is exactly ONE time axis hairline + tick labels, positioned ABOVE the top (original) half; it spans 0 min to 158 min with ticks at every 30 min interval + a final tick at 158; the optimised (bottom) half SHALL NOT have its own axis

#### Scenario: Beat 4 uses one shared pxPerMin so optimised lane is visibly shorter

- **WHEN** the impact beat renders the two halves
- **THEN** both halves use the SAME pxPerMin (computed from the ORIGINAL's 158 min); the optimised half's right edge x is at approximately 31% of the canvas width relative to the original's full width — making the saving visually obvious; the optimised lane occupies a fraction of the canvas's horizontal extent

#### Scenario: Beat 4 chip clusters don't bridge the gap between halves

- **WHEN** the impact beat renders chips for both halves
- **THEN** there is at least 200 px of vertical clearance between the bottom of the top half's chip cluster and the top of the bottom half's lane; no chip from either half overlaps a node in the other half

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

### Requirement: Click-driven, no auto-advance

Every state change SHALL be the consequence of a presenter action on a visible affordance. The demo SHALL NOT advance on a timer.

#### Scenario: Beat advance
- **WHEN** a beat is on screen and no presenter action occurs
- **THEN** the beat remains on screen indefinitely; no `setTimeout` advances it

#### Scenario: Presenter-visible CTAs
- **WHEN** a beat expects the presenter to advance
- **THEN** the affordance to advance is a visible in-product control (button, node, notification, CTA card); the audience can see what the presenter is about to click

### Requirement: Scene rhythm

Cross-vignette cadence midpoints SHALL render the canonical world view for vignettes B, C, D. Vignette A and Vignette E SHALL be explicit exceptions: both SHALL open on the scaffold-only set (the 7 ontology nodes), NOT the full canonical world.

#### Scenario: A and E openers are scaffold-only

- **WHEN** the cadence leg2-in's destination is vignette `a` OR vignette `e`
- **THEN** the camera SHALL frame the scaffold-only viewBox; the visible-set SHALL be the 7-node ontology scaffold; the full canonical world SHALL NOT render at the destination's opener

#### Scenario: B/C/D openers unchanged

- **WHEN** the cadence leg2-in's destination is `b`, `c`, or `d`
- **THEN** the existing canonical-world-view behaviour SHALL apply unchanged (the canonical visible set paints at the opener camera, possibly subject to per-vignette focal-cluster dimming)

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

### Requirement: Inter-vignette transitions route through the world view

When the active vignette changes (sidebar click, keyboard `1`–`5`, or programmatic `jump`), the camera SHALL animate from its current viewBox to the world-view viewBox, then immediately animate to the new vignette's opener viewBox — as one continuous motion approximately 1.2 seconds long with shared `cubic-bezier(0.4, 0, 0.2, 1)` easing.

#### Scenario: Sidebar click during the natural end of a vignette

- **WHEN** the presenter clicks vignette B's sidebar entry while on vignette A's final beat
- **THEN** the camera animates from A's final viewBox to the world-view viewBox over approximately 600ms, then from world-view to B's opener viewBox over approximately 600ms, with no pause between the two legs

#### Scenario: Mid-flow sidebar click

- **WHEN** the presenter clicks vignette D's sidebar entry while on vignette B beat 2 (mid-vignette)
- **THEN** the same two-leg cadence plays — out to world view, then into D's opener — without snapping or jumping

#### Scenario: New-vignette nodes mount at world-view zoom level

- **WHEN** the camera reaches the world-view mid-point of a cross-vignette transition
- **THEN** the outgoing vignette's nodes that are not in the new vignette fade out via `AnimatePresence` AND the new vignette's nodes mount at their committed positions; the fades + mounts happen at world-view zoom so they read as visible to the audience

### Requirement: Node positions interpolate during camera transitions

When a beat (or cross-vignette transition) brings a node into a position different from its previous render, the node's `(x, y)` SHALL interpolate via Framer Motion concurrently with the camera viewBox interpolation — not snap to the new position.

#### Scenario: Within-vignette position change interpolates

- **WHEN** a beat advance changes a visible node's `(x, y)` (e.g. layout reflow between organic and process beats)
- **THEN** the node's `motion.g` animates from old to new position over the same duration as the camera motion

#### Scenario: Cross-vignette shared nodes interpolate from world position

- **WHEN** a node exists in both the outgoing and incoming vignettes' beats at the world-view midpoint of a transition
- **THEN** the node's position interpolates from its outgoing-vignette position to its incoming-vignette position, with the world-view position as the visual midpoint

### Requirement: Chrome stays static during canvas transitions

The chrome layer (sidebar, top bar, dock) SHALL NOT animate during cross-vignette or beat-to-beat transitions. Only the canvas (SVG root + its children) animates. The dock's content swap on beat change is a discrete change, not an animation.

#### Scenario: Sidebar + top bar + dock visually static

- **WHEN** a cross-vignette or beat-to-beat transition runs
- **THEN** the chrome elements maintain their layout positions, sizes, and (apart from the active-state highlight on the vignette item) visual styling for the duration of the canvas animation

### Requirement: Dock supports per-row hero styling

The Dock component SHALL render an answer row in a hero style (larger font + accent colour + tinted background) when the row's copy key carries the `*Hero` suffix convention OR when the row is explicitly marked hero in the scene's dockKeys configuration.

#### Scenario: Hero row rendering

- **WHEN** a dock row's copy key ends in `Hero` (e.g. `b.answers.bolognesePunchHero`)
- **THEN** the row renders with `--text-xl` font, bold weight, accent colour text, and accent-soft background tint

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

### Requirement: No system-state label during user typing

The prompt-bar SHALL NOT render any system-state label (e.g. "Thinking…", "Processing…") during the typing animation. The typing animation represents the human user typing — surfacing system state would lie about who is acting.

#### Scenario: Typing in progress shows only the caret

- **WHEN** the prompt-bar is in the typing-animation phase of a beat
- **THEN** the only animated affordance is the input caret; no status text appears next to or below the prompt-input

### Requirement: Primary CTA lives in the prompt-bar

When a prompt-bar is visible AND the beat has a primary CTA, the CTA SHALL render at the right edge of the prompt-bar. No vignette SHALL render its primary advance affordance in the dock, the canvas, or as a floating overlay separate from the prompt-bar.

#### Scenario: CTA position is consistent across vignettes

- **WHEN** vignette A, B, C, D or E displays a beat with a typed prompt and an advance affordance
- **THEN** the affordance is a button INSIDE the prompt-bar, anchored to the right edge

#### Scenario: Dock no longer carries a primary CTA

- **WHEN** the dock renders content for a beat
- **THEN** the dock contains only header + content rows; no CTA button row is appended

#### Scenario: Vignette A no longer uses a floating CTA bar

- **WHEN** vignette A renders any beat
- **THEN** the previous `IngestCta` bottom-centre button SHALL NOT appear; vignette A advances via prompt-bar CTAs

### Requirement: Vignette A opens on the pre-existing scaffold, not a blank canvas

Vignette A's first beat SHALL render the ontology scaffold (`domain-process`, `proc-home-cooking`, the 4 ProcessSteps, `class-recipe`, `class-dietary`) with edge labels visible. The scaffold reads as the agent's pre-existing competence — the abstract knowledge of cooking as a process — onto which the per-source ingest beats attach Recipe instances via `isA` edges. The blank-canvas opener of the previous implementation is gone.

#### Scenario: Opener visible set is the scaffold

- **WHEN** vignette A's `world-opener` beat resolves
- **THEN** `visibleNodeIds` is exactly: `domain-process`, `proc-home-cooking`, `pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook`, `class-recipe`, `class-dietary` (8 nodes — NO Tools, NO instances, NO `dietary-partner-vegetarian` which stays hidden via opacity gate)

#### Scenario: Opener visible edges are scaffold-only

- **WHEN** the opener resolves
- **THEN** `visibleEdges` includes ONLY the scaffold edges (`isA` for the two `Class → Process` edges + the `proc-home-cooking → domain-process` edge; `hasStep` for the 4 root→step edges; `uses` for the 9 step→tool/class edges where the to-endpoint is a visible class — i.e. `pstep-cook → class-recipe` and `pstep-plan → class-dietary` — Tools are hidden so the rest of the `uses` edges don't render); zero `extractedFrom`, zero `usesIngredient`, zero `usesEquipment`, zero `governedBy`

#### Scenario: Opener shows edge labels

- **WHEN** vignette A's `world-opener` beat resolves
- **THEN** the beat carries `showEdgeLabels: true`; every visible edge renders a centred mono-font label at its midpoint reading the per-predicate phrase (`isA` → "is a", `hasStep` → "has step", `uses` → "uses")

#### Scenario: Per-source ingest beats attach recipes via isA

- **WHEN** any of vignette A's `*-extract` beats (`malzer-extract`, `grandma-extract`, `mixed-extract`, `labels-extract`) resolves
- **THEN** the recipes revealed by that extract beat have their `isA` edge to `class-recipe` in the visible edge set; the scaffold remains visible; the existing `extractedFrom` edges from the revealed recipe to its source also become visible

#### Scenario: Edge labels fade out on beat-out from the opener

- **WHEN** vignette A advances from `world-opener` to its second beat (the first `*-show` beat)
- **THEN** edge label opacity animates from 1 to 0 over ~600ms; no edge labels render in any subsequent beat in any vignette

### Requirement: Edge label rendering controlled by per-beat flag

A beat MAY declare `showEdgeLabels: true` to enable edge-midpoint label rendering for that beat. The renderer SHALL show labels when the flag is true and SHALL hide them otherwise. The label text comes from a static per-predicate map.

#### Scenario: Beat with showEdgeLabels renders labels

- **WHEN** any beat with `beat.showEdgeLabels === true` resolves
- **THEN** every visible edge renders a `<text>` element at its midpoint with the per-predicate label and CSS class `edge-label`

#### Scenario: Beat without flag renders no labels

- **WHEN** a beat without `showEdgeLabels` (or `showEdgeLabels: false`) resolves
- **THEN** no edge-label `<text>` elements render

#### Scenario: Predicate-label vocabulary

- **WHEN** the renderer resolves a label for a predicate
- **THEN** the lookup table is: `isA` → "is a"; `hasStep` → "has step"; `uses` → "uses"; `usesIngredient` → "uses"; `usesEquipment` → "uses"; `extractedFrom` → "from"; `canSubstituteFor` → "substitutes"; `governedBy` → "governed by"; `hasSubstitution` → "swap"; `from` → "from"; `to` → "to"; `reason` → "because"

### Requirement: Tool nodes hidden outside E-Automate

`Tool` nodes SHALL render with opacity 0 in vignettes A / B / C / D. They become visible during the cadence into E-Automate (the finale vignette after the D/E swap, owned by `review-2-polish`). The reveal mechanism mirrors the existing dietary-reveal: per-vignette opacity gate driven by `useSceneState`.

#### Scenario: Tools invisible in A/B/C/D

- **WHEN** the active vignette is `a`, `b`, `c`, or `d` AND the cadence is `idle`
- **THEN** all `Tool` SVG node groups have opacity 0 AND `pointer-events: none`; they exist in the DOM at their canonical positions but are not perceivable

#### Scenario: Tools fade in during cadence to E

- **WHEN** the cadence is in `leg2-in` AND the destination vignette is `e` (the Automate finale after the swap)
- **THEN** all `Tool` SVG node groups animate opacity 0 → 1 over the leg2-in duration (~600ms); they remain at their canonical positions throughout

#### Scenario: uses-edges to Tools fade with the Tools

- **WHEN** Tool nodes are at opacity 0
- **THEN** every visible `uses`-edge with a Tool endpoint also has opacity 0 (so orphan edges don't render); the edge opacity animates in lockstep with the Tool opacity

### Requirement: Vignette D (Adapt) — 3-beat reified-substitution mutation

After the D/E swap (owned by `review-2-polish`), the vignette under letter `d` SHALL be the Adapt vignette. It SHALL comprise exactly 3 beats: `world-opener`, `classified`, `substituted`. Each beat carries either a prompt-with-CTA or end-of-vignette content. The vignette mutates the graph in two visible ways: (1) reveals `dietary-partner-vegetarian` + writes `governedBy` edges; (2) writes 3 Substitution nodes + 5 supporting edges + 2 new ingredient instances visibly.

#### Scenario: Beat structure

- **WHEN** vignette `d` (the Adapt vignette) is read
- **THEN** it has exactly 3 beats with ids `world-opener`, `classified`, `substituted` in that order

#### Scenario: world-opener beat content

- **WHEN** the `world-opener` beat resolves
- **THEN** `worldView: true`; visible set is the full canonical world MINUS Tools (per existing Tool-opacity gate) MINUS dietary instances (per existing dietary-opacity gate); prompt key resolves to "My partner went vegetarian. Which recipes already fit?"; CTA key resolves to "Classify"; the camera frames the canonical world

#### Scenario: classified beat content

- **WHEN** the `classified` beat resolves
- **THEN** `dietary-partner-vegetarian` opacity animates 0 → 1 (per the dietary-reveal contract triggered by leg2-in to E being repurposed here); 5 `governedBy` edges fade in from `dietary-partner-vegetarian` to `recipe-pasta-fennel`, `recipe-caponata`, `recipe-apfelkuchen`, `recipe-tomatensuppe`, `recipe-chickpea-curry`; the 3 meat recipes (`recipe-bolognese`, `recipe-stifado`, `recipe-sisig`) visually pulse / receive an `is-attention` class to draw the eye

#### Scenario: classified beat prompt + CTA

- **WHEN** the `classified` beat resolves
- **THEN** a second prompt types into the prompt-bar: "Adapt the others so we can keep them in rotation."; CTA "Substitute" follows; the first beat's prompt is REPLACED, not appended

#### Scenario: substituted beat content

- **WHEN** the `substituted` beat resolves
- **THEN** the following NEW content fades in (~600ms): 3 Substitution nodes (`sub-bolognese-meat`, `sub-stifado-meat`, `sub-sisig-meat`) at their canonical positions; 2 new Ingredient nodes (`ing-mushrooms`, `ing-jackfruit`) at canonical positions; 2 new `canSubstituteFor` edges (mushrooms→beef-shank; jackfruit→pork-belly); 4 outbound edges per Substitution (`hasSubstitution` from owning recipe, `from`, `to`, `reason`); 3 new `governedBy` edges from `dietary-partner-vegetarian` to bolognese / stifado / sisig

#### Scenario: substituted beat shows edge labels for substitution edges

- **WHEN** the `substituted` beat resolves
- **THEN** the beat carries `showEdgeLabels: true`; edge labels render for ALL new substitution edges (`hasSubstitution`, `from`, `to`, `reason`) AND for the new `governedBy` edges; labels for pre-existing edges in the beat also render (the flag governs ALL visible edges in the beat); labels fade out when advancing to the next vignette

#### Scenario: substituted beat ends the vignette

- **WHEN** the `substituted` beat resolves
- **THEN** `ctaKey: null`; the end-of-vignette "Continue" CTA renders in the prompt-bar (per the existing end-of-vignette pattern)

#### Scenario: All 4 Substitution outbound edges render visibly

- **WHEN** any Substitution node is visible
- **THEN** all 4 of its connections render with their type-specific styles: `hasSubstitution` from recipe (thick accent-1), `from` (default edge style), `to` (default edge style), `reason` (dashed accent-3); none of the 4 SHALL be hidden or rendered as faint metadata

### Requirement: Substitution context is contextual per recipe

The 3 Substitution instances SHALL pair recipes with DIFFERENT substitute ingredients per the recipe's meat type — same dietary rule, different `to`-ingredient per Substitution. This demonstrates that graph-stored relationships carry context (in contrast to RAG which retrieves text fragments without structural relationships).

#### Scenario: Bolognese substitution

- **WHEN** `sub-bolognese-meat` is added to the universe
- **THEN** its edges are: `recipe-bolognese -[hasSubstitution]-> sub-bolognese-meat`; `sub-bolognese-meat -[from]-> ing-beef-mince`; `sub-bolognese-meat -[to]-> ing-lentils`; `sub-bolognese-meat -[reason]-> dietary-partner-vegetarian`

#### Scenario: Stifado substitution

- **WHEN** `sub-stifado-meat` is added to the universe
- **THEN** its edges are: `recipe-stifado -[hasSubstitution]-> sub-stifado-meat`; `sub-stifado-meat -[from]-> ing-beef-shank`; `sub-stifado-meat -[to]-> ing-mushrooms`; `sub-stifado-meat -[reason]-> dietary-partner-vegetarian`

#### Scenario: Sisig substitution

- **WHEN** `sub-sisig-meat` is added to the universe
- **THEN** its edges are: `recipe-sisig -[hasSubstitution]-> sub-sisig-meat`; `sub-sisig-meat -[from]-> ing-pork-belly`; `sub-sisig-meat -[to]-> ing-jackfruit`; `sub-sisig-meat -[reason]-> dietary-partner-vegetarian`

#### Scenario: Each Substitution has a distinct `to` ingredient

- **WHEN** the 3 Substitutions are inspected
- **THEN** their `to` ingredients are 3 different node ids; the reified `to` relationship per recipe is the visible demonstration of context-bearing substitution

### Requirement: Vignette E (Automate) — 4-beat autonomous-action narrative

The vignette under letter `e` SHALL be the Automate vignette and the demo's finale. It SHALL comprise exactly **3 beats** in order: `world-opener`, `read-context`, `take-actions`. Down from 4 beats (the previous `outputs` beat is collapsed into `take-actions`; its dock content is replaced by the action-card stream that beat 3 already carries). The vignette opens on the ontology scaffold only (no Tools, no canonical world); the connect-CTA reveals the 4 Tool nodes; beat 2 reveals the full canonical world in one fade and visualises the agent reading context from 3 Tools; beat 3 streams 8 action cards into the side panel with synchronised Tool pulses.

#### Scenario: Beat structure

- **WHEN** vignette `e` is read
- **THEN** it has exactly 3 beats with ids `world-opener`, `read-context`, `take-actions` in that order; only `take-actions` carries `ctaKey: null` (the trailing `Continue` end-of-vignette CTA fires from the existing `nextVignetteFor` mechanism; in E this is the demo terminus)

#### Scenario: world-opener beat — scaffold-only opener

- **WHEN** the `world-opener` beat resolves
- **THEN** the visible-node set is identical to vignette A's `scaffold-opener` — exactly 7 nodes: `domain-process`, `proc-home-cooking`, the 4 ProcessSteps (`pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook`), and `class-recipe`; `visiblePredicates` is exactly `["isA", "hasStep", "uses"]`; no Tools, no recipes, no ingredients, no equipment, no sources, no dietary node are visible; the prompt frames a request about connecting external apps (copy key `e.prompts.connect` = "Connect to my kitchen apps."); CTA is "Connect" (`e.cta.connect`)

#### Scenario: world-opener — Tools (and their edges) are hidden until the CTA fires

- **WHEN** the `world-opener` beat is settled and BEFORE the CTA is clicked
- **THEN** the 4 Tool nodes (`tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget`) SHALL be at opacity 0 (hidden via the `toolsOpacityTarget` gate); the `uses` edges from ProcessSteps to those Tools SHALL NOT render at all (the renderer drops edges where either endpoint is a Tool when `toolsOpacityTarget === 0`) — so when the CTA fires, both the nodes AND their edges fade IN together via AnimatePresence rather than the edges popping in pre-drawn

#### Scenario: world-opener CTA click — intra-beat reveal then advance

- **WHEN** the user clicks the `e.cta.connect` CTA on the `world-opener` beat
- **THEN** the click handler SHALL flip a `toolsRevealed` state flag to `true`, causing the 4 Tool nodes + their `uses` edges to fade in to opacity 1 over ~600 ms at their canonical world positions; the handler SHALL ALSO advance to the `read-context` beat after a ~600 ms delay (matching the fade duration) so the audience sees the Tools appear before the beat transition. ONE click drives both the reveal AND the advance — there is NO intermediate `apps-connected` sub-beat.

#### Scenario: read-context beat — camera and visible set unchanged from beat 1

- **WHEN** the `read-context` beat resolves
- **THEN** `visibleNodes` is exactly the same 11-node scaffold + Tools set as beat 1's `world-opener`; `visiblePredicates` is `["isA", "hasStep", "uses"]`; the camera SHALL stay at beat-1's viewBox (`483 890 1118 770`) — NO pan, NO zoom; the only visual change vs beat 1's end state is the streaming sidebar fill + the per-pulse Tool glow + flow animations; CTA is "Plan" (`e.cta.plan`) and renders after the 3 context pulses complete

#### Scenario: read-context types its own prompt

- **WHEN** the `read-context` beat resolves
- **THEN** the prompt-bar SHALL type `e.prompts.plan` = "Help me plan my dinners this week." (typing animation); the previous beat's `e.prompts.connect` text is REPLACED, not appended; this prompt persists into beat 3 as completed (non-typing) text

#### Scenario: read-context mounts in an idle state

- **WHEN** the `read-context` beat mounts AND the `Plan` CTA has not been clicked yet
- **THEN** the sidebar SHALL be empty (no header card, no context cards, no Tool pulses); the prompt-bar SHALL render the typed `e.prompts.plan` text + the `Plan` CTA; the user must explicitly click `Plan` to start the gathering animation. The beat SHALL NOT auto-start any animation on mount. The scene-file's `pulseSequence` field for this beat is OMITTED — all pulses route through the sidebar's `onLineMount` callback so the gathering-flag gate is honoured.

#### Scenario: Plan CTA triggers the gathering animation

- **WHEN** the user clicks `e.cta.plan`
- **THEN** the click handler SHALL flip `contextGathering` to `true` (causing the sidebar to start streaming the 4 cards) AND schedule a beat advance after ~8200 ms (matches the actual delay schedule: gathering header at t=0, then `HEADER_PAUSE_MS + (i-1) * STAGGER_MS_LINES` for the 3 tool reads + a ~800 ms post-last-flow buffer). The CTA SHALL be hidden during the gathering animation; the audience cannot click anything while it runs.

#### Scenario: Pause after the gathering header is half the normal stagger

- **WHEN** the gathering-context cards stream into the sidebar
- **THEN** the pause between card 0 (the silent "Gathering context…" header) and card 1 (the first real tool read) SHALL be `HEADER_PAUSE_MS` = 1200 ms — half the `STAGGER_MS_LINES` value of 2400 ms used between subsequent tool reads. Header has no flow animation, so its tail-pause can be tighter without breaking the "each flow plays in full before the next" rule. Final schedule: line 0 at t=0, line 1 at t=1200, line 2 at t=3600, line 3 at t=6000.

#### Scenario: read-context sidebar starts with a "Gathering context…" header card

- **WHEN** `contextGathering` is true
- **THEN** the FIRST sidebar card SHALL be `e.read.gathering` = "Gathering context…" with NO accompanying graph animation (no Tool pulse, no edge flow). It functions as a narration header that primes the audience for the per-tool reads that follow.

#### Scenario: read-context pulse sequence — Pantry, Calendar, Budget only

- **WHEN** the `read-context` beat's pulse sequence runs
- **THEN** exactly 3 Tools pulse in order: `tool-pantry` → `tool-calendar` → `tool-budget`. `tool-shopping-list` SHALL NOT pulse in this beat (it is a write-only destination; reading from an empty shopping list has no narrative). After the silent "Gathering context…" card, each subsequent context card streams into the sidebar simultaneously with its tool pulse + edge-flow animation; per-card stagger is ~2400 ms so each ~1.2 s flow animation completes fully (with a ~700 ms pause after) before the next card + pulse begins. Total beat-2 read sequence ≈ 9.6 s (4 cards × 2400 ms).

#### Scenario: Tool pulse renders as a flow / glow animation, NOT a blink

- **WHEN** a Tool pulses (in beat 2 read or beat 3 write)
- **THEN** the Tool node SHALL apply a CSS `tool-reading` class that animates a soft outward glow via `drop-shadow` (no scale, no opacity blink); simultaneously the connected `uses` edges SHALL apply an edge-flow class that animates `stroke-dashoffset` "marching dashes" along the edge stroke — the visual reads as data flowing through the edges, not as the node disappearing-and-reappearing

#### Scenario: Edge flow direction reflects read vs write

- **WHEN** a Tool pulses in `read-context` (beat 2 — agent gathering context)
- **THEN** the connected edges SHALL apply class `edge-flowing-reverse` whose keyframe animates `stroke-dashoffset 0 → +32`; the visual reads as dashes flowing FROM the Tool toward the ProcessStep (data flowing OUT of the Tool)
- **WHEN** a Tool pulses in `take-actions` Phase 2 (beat 3 — agent writing actions)
- **THEN** the connected edges SHALL apply class `edge-flowing` whose keyframe animates `stroke-dashoffset 0 → -32`; the visual reads as dashes flowing FROM the ProcessStep toward the Tool (data flowing INTO the Tool)

#### Scenario: read-context per-pulse sidebar card + node highlight

- **WHEN** each pulse in the `read-context` sequence fires
- **THEN** simultaneously: (a) a sidebar card streams into the right-edge `StreamingContextPanel` carrying the agent's conversational narration for that tool, and (b) if the read names structural elements, those elements flash in the graph. Specifically:
  - Pantry pulse: sidebar card "Checking pantry… missing lentils, celery and fennel."; the 3 ingredient nodes `ing-lentils`, `ing-celery`, `ing-fennel` flash for ~600 ms.
  - Calendar pulse: sidebar card "Looking at calendar… dinners free all week."; no graph node highlight.
  - Budget pulse: sidebar card "Budget allows the full plan."; no graph node highlight.

#### Scenario: read-context does not mutate the graph

- **WHEN** the `read-context` beat is active
- **THEN** no new nodes are added; no edges are added; the visible-set fade-in at beat mount is an opacity reveal of pre-existing universe nodes (not a write); pulses + flashes are visual only

#### Scenario: take-actions has TWO phases — Execute CTA splits them

- **WHEN** the `take-actions` beat first mounts (Phase 1)
- **THEN** the sidebar continues to show beat-2's 3 context lines (not cleared); the panel header still reads "Agent context"; the prompt-bar CTA is `e.cta.execute` = "Execute"; NO action cards render yet; the camera stays at beat-1's viewBox `483 890 1118 770` (NO pan, NO zoom across vignette E)

#### Scenario: Execute CTA flips into Phase 2 without advancing the beat

- **WHEN** the user clicks `e.cta.execute`
- **THEN** the handler SHALL flip `actionsExecuted` to true; the beat SHALL NOT advance (the beat list is unchanged); on the next render the sidebar header switches to `e.actionPanel.header` = "Agent actions"; the beat-2 context lines fade out; the 8 action cards begin streaming in one per 400 ms; each card pulses its parent Tool via the same flow + glow animation as beat 2

#### Scenario: take-actions Phase 2 — 8 cards stream into sidebar with Tool pulses

- **WHEN** `actionsExecuted` is true
- **THEN** exactly 8 action cards stream into the sidebar slot one per 400 ms (~3.2 s total) in narrative order; each card carries an app icon, a bold title, and a muted subtitle; as each card streams in, its parent Tool pulses (cards 1–5 pulse `tool-calendar`, cards 6–8 pulse `tool-shopping-list`)

#### Scenario: take-actions action card set

- **WHEN** the `take-actions` beat's `actionCards` are read
- **THEN** the array contains exactly 8 entries in this order:
  1. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-mon.title', subtitleKey: 'e.actions.cal-mon.subtitle'}` — "Calendar event added" / "Mon · Pasta with fennel sauce"
  2. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-tue.title', subtitleKey: 'e.actions.cal-tue.subtitle'}` — "Calendar event added" / "Tue · Bolognese (lentils)"
  3. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-tue-preheat.title', subtitleKey: 'e.actions.cal-tue-preheat.subtitle'}` — "Preheat reminder set" / "Tue 18:42 · 200°C"
  4. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-wed.title', subtitleKey: 'e.actions.cal-wed.subtitle'}` — "Calendar event added" / "Wed · Caponata"
  5. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-fri.title', subtitleKey: 'e.actions.cal-fri.subtitle'}` — "Calendar event added" / "Fri · Tomatensuppe"
  6. `{toolId: 'tool-shopping-list', iconKey: 'shopping', titleKey: 'e.actions.shop-lentils.title', subtitleKey: 'e.actions.shop-lentils.subtitle'}` — "Added to shopping list" / "+ lentils"
  7. `{toolId: 'tool-shopping-list', iconKey: 'shopping', titleKey: 'e.actions.shop-fennel.title', subtitleKey: 'e.actions.shop-fennel.subtitle'}` — "Added to shopping list" / "+ fennel"
  8. `{toolId: 'tool-shopping-list', iconKey: 'shopping', titleKey: 'e.actions.shop-celery.title', subtitleKey: 'e.actions.shop-celery.subtitle'}` — "Added to shopping list" / "+ celery"

#### Scenario: take-actions CTA timing

- **WHEN** the `take-actions` beat is in Phase 2 mid-flight (cards still streaming)
- **THEN** no CTA SHALL render in the prompt bar (the Execute CTA is consumed, the Done CTA is not yet earned); the audience reads the action stream undistracted
- **WHEN** all 8 cards have landed
- **THEN** the prompt-bar MAY render `e.cta.done` (no-op handler — E is the terminal vignette) as a "demo finished" affordance

#### Scenario: take-actions sidebar auto-scroll

- **WHEN** the sidebar accumulates more action cards than fit in its viewport
- **THEN** the panel SHALL auto-scroll on each new card mount so the most recent card sits pinned at the bottom; older cards SHALL scroll off the top once the panel fills; final state SHALL show the most recent ~3-4 cards visible without manual scroll

#### Scenario: Preheat is an inline card, not a separate chip

- **WHEN** the `take-actions` beat's action stream resolves
- **THEN** the Tuesday 18:42 preheat reminder SHALL appear as card #3 in the action-card array (titleKey `e.actions.cal-tue-preheat.title`); the previously-spec'd standalone `NextActionChip` SHALL NOT render in any E beat; the `e.nextAction` copy key SHALL be removed

#### Scenario: Outputs beat is removed

- **WHEN** vignette E is read
- **THEN** there SHALL be no beat with id `outputs`; the previously-spec'd dock content (week-plan summary, shopping summary, next-action chip) SHALL be considered subsumed by the take-actions sidebar; the corresponding `e.outputs.*` copy keys SHALL be removed from `copy.en.json`

### Requirement: ToolActionCard component

The renderer SHALL include a `ToolActionCard` component analogous to `SourceCard` for the app-screenshot overlays. The component takes a tool id, an asset href, a position, and an optional scale; renders the PNG as an SVG `<image>` with a drop-shadow filter; animates entry / exit via framer-motion.

#### Scenario: ToolActionCard renders an image with drop-shadow

- **WHEN** a `ToolActionCard` mounts
- **THEN** it renders an `<image>` element inside a `<motion.g>`; entry: opacity 0 → 1 + scale 0.9 → 1; exit: opacity 1 → 0 + scale 1 → 0.85; duration ~600ms; transform-origin at the card's position; the `<image>` carries the `--source-card-shadow` filter (re-using the existing drop-shadow token)

#### Scenario: Three asset slots wired

- **WHEN** the `take-actions` beat renders
- **THEN** Canvas reads `beat.toolActionCards: Array<{ toolId, assetKey, scale? }>` and renders one `ToolActionCard` per entry; assetKey resolves to a static lookup (`calendar-app` → `calendarAppPng`; `shopping-list-app` → `shoppingListAppPng`)

### Requirement: D/E content swap completes the final mapping

The vignette letter→content mapping SHALL be A=Ingest, B=Reason, C=Optimise, D=Adapt, E=Automate. The implementation SHALL ensure scene files and copy keys reflect this mapping; the sidebar reads vignette order from the loaders' `scenes` array, which preserves A→B→C→D→E by file order.

#### Scenario: scene-d.json holds Adapt content

- **WHEN** `src/scenes/scene-d.json` is read
- **THEN** its top-level `id` is `d`, `title` is `vignettes.d.title`, and `vignettes.d.title` in copy resolves to "D — Adapt"

#### Scenario: scene-e.json holds Automate content

- **WHEN** `src/scenes/scene-e.json` is read
- **THEN** its top-level `id` is `e`, `title` is `vignettes.e.title`, and `vignettes.e.title` in copy resolves to "E — Automate"

#### Scenario: No stale d.* references to Automate content

- **WHEN** the codebase is grepped for `d.cta` / `d.dockHeader` / `d.agent` / `d.outputs` / `d.nextAction` / `d.connectors`
- **THEN** the references point to Adapt content (the new D-Adapt narrative) or are absent; obsolete `d.agent.*` etc. keys from the old Automate narrative have been migrated to `e.*`

### Requirement: Vignette B uses pasta-fennel + bolognese + caponata

The 3 focal recipes for vignette B's ask-clicked beat SHALL be `recipe-pasta-fennel`, `recipe-bolognese`, `recipe-caponata`. Tomatensuppe is removed from the recipe set (it has no fennel or celery edge in the universe; including it was a narrative gap).

#### Scenario: B's focal recipe set

- **WHEN** vignette B's `ask-clicked` beat resolves
- **THEN** the focal recipes (intent.visibleNodes for the subgraph + the 3 cards) are pasta-fennel, bolognese, caponata; tomatensuppe is NOT in this set

#### Scenario: Suggestion cards carry recipe + imperative action

- **WHEN** vignette B's suggestion cards render
- **THEN** each card displays: a title row with the recipe display name; a body row with an imperative action line: pasta-fennel → "Cook pasta with fennel sauce"; bolognese → "Cook bolognese — swap celery for fennel in soffritto"; caponata → "Cook caponata — swap celery for fennel"; NO separate small-text hint line below the cards (the action line absorbs that role)

#### Scenario: Card fonts projection-readable + consistent

- **WHEN** B's suggestion cards render at projection scale
- **THEN** the title font size is ≥ 18px (projection-safe); the action-line font size is ≥ 16px; all 3 cards share font sizes; no card has smaller hint text

### Requirement: Vignette B mutes background canonical graph

In vignette B's `ask-clicked` beat, the canonical non-focal nodes SHALL render with the existing `is-dimmed` class (grayscale + 0.3 opacity) — NOT hidden / removed from the DOM. The focal 5 nodes (3 recipes + ing-fennel + ing-celery) and their visible edges render at full opacity.

#### Scenario: Non-focal canonical nodes muted

- **WHEN** vignette B's `ask-clicked` beat resolves
- **THEN** every canonical node NOT in the focal set has `is-dimmed` applied; nodes remain in the DOM and at their canonical positions; only their visual treatment is muted

#### Scenario: Focal nodes + edges at full opacity

- **WHEN** the beat resolves
- **THEN** pasta-fennel, bolognese, caponata, ing-fennel, ing-celery render without `is-dimmed`; the fennel↔celery `canSubstituteFor` edge + the 3 usesIngredient edges (recipes → their fennel-or-celery ingredient) render at full opacity

#### Scenario: Substitution edge clears recipe bboxes

- **WHEN** the substitution edge between ing-fennel and ing-celery renders
- **THEN** the line path does NOT pass through any visible recipe's bounding box (lint enforces edge-clearance for non-worldView beats; ingredient overrides may be needed in scene-b.json to position fennel/celery off-axis from the recipes)

### Requirement: Vignette C splits zoom from rearrangement

Vignette C SHALL have 4 beats (unchanged count): `world-opener` (zoom to bolognese, NO rearrangement), `process-original` (rearrange to timeline THIS beat + show original chips), `process-optimised` (substitute + parallelise; original chips remain visible dimmed), `impact` (split-screen comparison). The rearrangement that previously happened during `world-opener` moves to `process-original`. Beat count stays at 4.

#### Scenario: world-opener zooms only, doesn't rearrange

- **WHEN** vignette C's `world-opener` beat resolves
- **THEN** nodes stay at canonical positions; `worldView: true`; focalCluster lists bolognese + its 7 steps; the camera zooms in on the focal cluster via the existing zoomTarget mechanism; nodes do NOT rearrange to timeline layout in this beat

#### Scenario: process-original rearranges to timeline

- **WHEN** vignette C's `process-original` beat resolves (advance from world-opener)
- **THEN** bolognese steps rearrange into the timeline layout (existing process-layout positions); equipment chips appear under each step; non-bolognese canonical nodes fade out via AnimatePresence

#### Scenario: process-optimised keeps original equipment visible (dimmed)

- **WHEN** vignette C's `process-optimised` beat resolves
- **THEN** for each step whose equipment is substituted (e.g. step-bol-5 dutch-oven → pressure-cooker), BOTH chips render: original equipment with `is-dimmed` class; substitute equipment at full opacity; this gives the audience a visible before/after on the substitution itself

### Requirement: Fade transitions apply on all hide/show

All visible-node hiding (per-beat visibleNodes changes) and all dim-state transitions SHALL animate via opacity over ≥ 300ms. No node SHALL pop-out or pop-in via instantaneous opacity change.

#### Scenario: Node hide animates

- **WHEN** a node is in the visible set on beat N but not on beat N+1
- **THEN** on beat advance, the node's opacity animates 1 → 0 over ~400ms via AnimatePresence's exit prop

#### Scenario: Node dim transition animates

- **WHEN** a node's `is-dimmed` state changes (added or removed)
- **THEN** the CSS transition on `.node-group` animates the opacity + filter change over ~400ms (`transition: opacity 0.4s, filter 0.4s` in stylesheet)

#### Scenario: Edge hide animates

- **WHEN** an edge is in the visible set on beat N but not on beat N+1
- **THEN** the edge's opacity animates 1 → 0 over ~160ms via AnimatePresence on `<motion.line>`

### Requirement: Continue CTA short form (retroactive coverage of c7a8941)

The end-of-vignette CTA in the prompt-bar SHALL read "Continue" (not "Continue to <next title>"). The full vignette-name is omitted to keep the button compact and avoid implying a chain-link to a specific next state.

#### Scenario: End-of-vignette CTA copy

- **WHEN** the prompt-bar renders the end-of-vignette next-vignette CTA
- **THEN** the button label is exactly "Continue" (per copy key `chrome.continueTo`); on click the cadence advances to the next vignette in the `scenes` array

### Requirement: Prompt-bar chevron + persistent caret (retroactive coverage of c7a8941)

The prompt-bar SHALL render a leading chevron glyph at the start of the typing area + a blinking caret that follows the typing edge during typing AND continues to blink after typing completes (until the beat changes or the prompt-bar unmounts).

#### Scenario: Chevron leading glyph

- **WHEN** the prompt-bar renders with non-null promptKey
- **THEN** the first visible element inside the typing area is a chevron glyph (`›` or equivalent) in the accent-1 colour

#### Scenario: Caret follows typing edge

- **WHEN** the typing animation is in progress
- **THEN** the caret renders to the RIGHT of the most-recently-typed character; it blinks via CSS keyframe animation (~1Hz)

#### Scenario: Caret persists after typing

- **WHEN** the typing animation completes
- **THEN** the caret continues to blink in the same position (end of the typed text); the caret does NOT hide; it persists for the remainder of the beat

### Requirement: Vignette B beat 1 — focal cluster expands to the full beat-2 visible set

Vignette B's `world-opener` beat SHALL carry `focalCluster` = `[recipe-pasta-fennel, recipe-bolognese, recipe-caponata, ing-fennel, ing-celery]` — the exact 5-node set that beat 2 (`ask-clicked`) renders. Earlier the focal cluster was only the 3 recipes; the 2 ingredients were treated as non-focal which caused them to fade out (when `fadeNonFocalOnZoom: true`) instead of flying inward toward their override positions.

#### Scenario: All beat-2 nodes are in beat-1 focal cluster

- **WHEN** B beat 1 (`world-opener`) resolves
- **THEN** `focalCluster` SHALL contain the 3 recipes AND `ing-fennel` AND `ing-celery`; no other node SHALL be in the focal cluster

### Requirement: Vignette B beat 1 — fadeNonFocalOnZoom dissolves the cadence-world background

Vignette B's `world-opener` beat SHALL carry `fadeNonFocalOnZoom: true`. The cadence drops the audience into the full canonical-world visible set; over the first ~1.9 s of beat 1 every node NOT in the focal cluster (and every edge with at least one such endpoint) SHALL fade to opacity 0. By beat-1 exit (when CTA "Ask" fires) only the 5 focal nodes remain painted.

#### Scenario: Background fades

- **WHEN** the audience reads B beat 1 from cadence-in through CTA fire
- **THEN** the cadence-world background (~95 non-focal canonical nodes) SHALL fade from opacity 1 to 0 in lockstep with the in-beat progress signal; the 3 recipes + 2 ingredients SHALL remain at opacity 1

### Requirement: Vignette B beat 2 — ingredient override positions

`ing-fennel` SHALL be positioned at `(1240, 880)` and `ing-celery` at `(1350, 780)` via `scene.overrides.positions`. Both centres SHALL lie inside the recipe triangle (vertices: pasta-fennel, bolognese, caponata); celery's x SHALL exceed fennel's x ("celery to the right of fennel"); `ing-fennel`'s bbox top SHALL clear `recipe-pasta-fennel`'s bbox top by ≥ 25 px so the two nodes don't visually kiss.

#### Scenario: Override values

- **WHEN** B beat 2 (`ask-clicked`) resolves
- **THEN** the rendered `ing-fennel` position SHALL be `{x: 1240, y: 880}`; the rendered `ing-celery` position SHALL be `{x: 1350, y: 780}`

#### Scenario: nodeZoomTransitions match the overrides

- **WHEN** the layout script regenerates `computed.nodeZoomTransitions['world-opener']`
- **THEN** the `toX`/`toY` for `ing-fennel` SHALL equal `(1240, 880)` and for `ing-celery` SHALL equal `(1350, 780)` — so the lerp lands at the override position with no jump at the beat-1→beat-2 boundary

### Requirement: Vignette C beat 1 — zoom direct to bolognese

`scene-c.json` `computed.cameras['world-opener']` SHALL equal `computed.zoomTargets['world-opener']` (= `viewBox: "1029 79 723 592"`). The cadence leg2-in into C SHALL arrive at the bolognese-cluster viewBox directly; the post-mount zoomTarget retarget at t=600 ms SHALL be a no-op (same viewBox) so no intermediate framing renders.

#### Scenario: No intermediate framing

- **WHEN** the audience advances into C from B (cadence) or jumps directly via the sidebar
- **THEN** the first camera the renderer paints in C SHALL be `1029 79 723 592` (the bolognese viewBox); a wider framing centred on the canvas SHALL NOT render before the zoom

### Requirement: Vignette D beat 3 — bolognese-only substitution subgraph

D's `substituted` beat SHALL render exactly 5 nodes: `recipe-bolognese`, `sub-bolognese-meat`, `ing-beef-mince`, `ing-lentils`, `dietary-partner-vegetarian`. The remaining 13 nodes that the D scene carries (other recipes, other substitution instances, other meat ingredients) SHALL NOT appear — not even dimmed. The visible-set cut puts the audience's full attention on the bolognese substitution narrative.

#### Scenario: 5 visible nodes

- **WHEN** D beat 3 resolves
- **THEN** `visibleNodes` SHALL be exactly the 5-node set above; the renderer SHALL paint zero canonical nodes outside that set in this beat

### Requirement: D beat 3 swaps canSubstituteFor for usesIngredient

D `substituted` beat's `visiblePredicates` SHALL include `usesIngredient` and SHALL NOT include `canSubstituteFor`. Rationale: the substitution path is fully encoded by the Substitution reified node + `from`/`to` edges, so the `ing-lentils -[canSubstituteFor]-> ing-beef-mince` edge duplicates that information at a confusingly-different level of indirection. The `recipe-bolognese -[usesIngredient]-> ing-beef-mince` edge is the BEFORE state of the substitution — without it, `ing-beef-mince` reads as orphaned from bolognese.

#### Scenario: Predicate set

- **WHEN** D beat 3 resolves
- **THEN** `visiblePredicates` SHALL equal `[governedBy, hasSubstitution, from, to, reason, usesIngredient]` (order not significant)

### Requirement: D beat 3 lifts dietary node to bolognese y-coordinate

D `substituted` SHALL carry `positionOverrides.dietary-partner-vegetarian = {x: 1006, y: 489}` — the y-coordinate matches `recipe-bolognese.y`. This collapses the focal cluster's vertical span from ~750 px (with dietary at canonical y=805) to ~440 px; the auto-computed zoom viewBox shrinks from `805 0 705 901` to `805 0 705 597` and the static beat-3 camera matches (no intermediate framing on beat-2 → beat-3 advance).

#### Scenario: Dietary position in beat 3

- **WHEN** D beat 3 resolves
- **THEN** `dietary-partner-vegetarian` SHALL render at `(1006, 489)`; in D beat 2 (`classified`) it SHALL render at its canonical `(1006, 805)` (the override is per-beat, not scene-wide)

#### Scenario: Auto-tightened viewBox

- **WHEN** the layout script regenerates `scene-d.json`
- **THEN** both `computed.cameras.substituted` and `computed.zoomTargets.substituted` SHALL read `viewBox: "805 0 705 597"`

### Requirement: Vignette A scaffold-opener has its own prompt

A's `scaffold-opener` beat SHALL type a prompt while the scaffold edges fade in: `a.prompts.scaffoldOpener` = "Learn my favourite recipes from the material provided." The CTA below the prompt is the existing "Start ingesting" (`a.cta.scaffoldOpener`); advancing fires the first `*-show` beat of vignette A.

The orphan `a.prompts.labels` copy key (from the previously-removed labels-show/extract beats) SHALL be removed.

#### Scenario: Scaffold-opener typing beat

- **WHEN** A `scaffold-opener` is mounted in stage mode
- **THEN** `promptKeyFor('a', 'scaffold-opener')` SHALL return `'a.prompts.scaffoldOpener'`; `isTypingBeat('a', 'scaffold-opener')` SHALL return `true`; the prompt bar SHALL render the scaffold-opener prompt + CTA

### Requirement: Vignette C beats 3 + 4 type a second prompt

C `process-optimised` (beat 3) SHALL type a second prompt: `c.prompt2` = "How much time do I save?" — the existing prompt (`c.prompt`) from beat 1 fades out as the new one begins. The `impact` beat (beat 4) SHALL keep `c.prompt2` as completed (non-typing) text so the audience reads the question alongside the split-screen answer.

#### Scenario: process-optimised types c.prompt2

- **WHEN** C `process-optimised` is mounted in stage mode
- **THEN** `promptKeyFor('c', 'process-optimised')` SHALL return `'c.prompt2'`; `isTypingBeat('c', 'process-optimised')` SHALL return `true`

#### Scenario: impact carries c.prompt2 as completed text

- **WHEN** C `impact` is mounted in stage mode
- **THEN** `promptKeyFor('c', 'impact')` SHALL return `'c.prompt2'`; `isTypingBeat('c', 'impact')` SHALL return `false`; the prompt bar SHALL render the completed prompt without re-typing

### Requirement: Vignette E camera stays locked across all 3 beats

The camera framing in vignette E SHALL be identical across all 3 beats — `world-opener`, `read-context`, `take-actions` all use the same viewBox (auto-computed by `layout-scenes.mjs` from the shared 11-node scaffold+Tools visible set, currently `483 890 1118 770`). No pan, no zoom, no camera spring during the vignette. All visual change is sidebar fill + node animations (glow, edge flow); the canvas viewport itself never moves.

#### Scenario: All three E beats share the same camera

- **WHEN** any of E's 3 beats resolve
- **THEN** `scene.computed.cameras[beat.id]` SHALL equal the same viewBox string — `world-opener`, `read-context`, `take-actions` all reference identical camera coords

#### Scenario: No zoomTargets for any E beat

- **WHEN** `scene-e.json`'s `computed.zoomTargets` is inspected after the rework
- **THEN** there SHALL be no entry for any E beat — no beat declares a `focalCluster` that would trigger zoom-target generation

#### Scenario: Beats 2 + 3 share beat 1's visible set

- **WHEN** the `read-context` or `take-actions` beat's `visibleNodes` is read
- **THEN** it SHALL be exactly the 11-node list `[domain-process, proc-home-cooking, pstep-procure, pstep-plan, pstep-prep, pstep-cook, class-recipe, tool-pantry, tool-calendar, tool-shopping-list, tool-budget]` — the same set beat 1 reveals. Recipes, ingredients, dietary SHALL NOT render in any E beat.

### Requirement: Beat 1 → Beat 2 transition is intra-beat reveal + advance, not a sub-beat

E's `world-opener` SHALL drive the Tool reveal as part of the CTA-click handler, NOT as a separate beat. The handler flips `toolsRevealed` (causing the fade) AND schedules an advance to `read-context` after ~600 ms (matching the fade duration). There SHALL be no `apps-connected` intermediate beat. This preserves the 3-beat total count.

#### Scenario: Single click drives both the reveal and the advance

- **WHEN** the user clicks `e.cta.connect`
- **THEN** the Tools fade in over ~600 ms AND the beat advance to `read-context` fires after the same ~600 ms delay; the audience does not need a second click to proceed

### Requirement: Per-action card narrative coherence with D-Adapt

The 8 action cards in `take-actions` SHALL carry the D-Adapt → E-Automate narrative bridge explicitly. Card 2 SHALL name "Tue · Bolognese (lentils)" (or equivalent text referencing the substitution); card 6 SHALL name "+ lentils" — these two together carry the link visibly.

#### Scenario: Bolognese-lentils card present

- **WHEN** the action-card array is read
- **THEN** there SHALL be at least one calendar-icon card whose subtitle text contains both "Bolognese" and "lentils"

#### Scenario: Lentils shopping card present

- **WHEN** the action-card array is read
- **THEN** there SHALL be at least one shopping-icon card whose subtitle text contains "lentils"

### Requirement: Tool node labels carry the "API" suffix

The 4 Tool nodes' visible labels SHALL read `"<App name> API"` — `Calendar API`, `Pantry API`, `Shopping list API`, `Budget API`. The suffix makes the integration semantics explicit at audience distance: the cooking-process scaffold reaches OUT through APIs, not generic apps. Labels resolve from `copy.en.json` keys `nodes.tool.{calendar,pantry,shoppingList,budget}`.

#### Scenario: Tool label values

- **WHEN** `copy.en.json` is read
- **THEN** `nodes.tool.calendar` = "Calendar API"; `nodes.tool.pantry` = "Pantry API"; `nodes.tool.shoppingList` = "Shopping list API"; `nodes.tool.budget` = "Budget API"

### Requirement: tool-budget canonical position nudged below the cluster

`tool-budget`'s canonical y-coordinate SHALL be `1219` (was `1174` — nudged down 45 px, which is 80% of the 56 px Tool height). The change separates `tool-budget` from the `tool-pantry`/`tool-shopping-list` cluster so the 4-Tool group reads as a 2 × 2 arrangement instead of a horizontal row. Both `src/scenes/world.json` and `src/data/world-pins.json` carry the new position so a future `npm run layout:world` re-run preserves the nudge.

#### Scenario: tool-budget canonical position

- **WHEN** `src/scenes/world.json` is read
- **THEN** `positions["tool-budget"]` is `{x: 857, y: 1219}`

#### Scenario: tool-budget pin preserves the nudge

- **WHEN** `src/data/world-pins.json` is read
- **THEN** it includes an entry `"tool-budget": {x: 857, y: 1219, pinned: true}`

### Requirement: Vignette E sidebar slot replaces the previous overlay-card layer

The right-edge `StreamingContextPanel` SHALL be the SINGLE rendering slot for beat-2 context cards AND beat-3 action cards. Beat-2 cards (dot-prefix style) clear out as beat-3 mounts; beat-3 cards (icon style) stream into the same slot. There SHALL be no canvas-anchored `ToolActionCard` overlay layer; the previously-spec'd 2 dense screenshot PNGs (`calendar-app.png`, `shopping-list-app.png`) SHALL be deleted from `src/assets/generated/`.

#### Scenario: Sidebar carries both beat-2 and beat-3 visuals

- **WHEN** vignette E is walked
- **THEN** beat 2 renders 3 dot-prefix context cards in the right panel; beat 3 clears them and renders 8 icon-bearing action cards in the same panel; no other on-canvas overlay component carries action visuals

#### Scenario: Old screenshot assets deleted

- **WHEN** `src/assets/generated/` is inspected after this change lands
- **THEN** there SHALL be no files named `calendar-app.png` or `shopping-list-app.png`; the only E-related asset PNGs SHALL be `app-icon-calendar.png` and `app-icon-shopping.png`

