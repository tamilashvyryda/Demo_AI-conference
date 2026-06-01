## ADDED Requirements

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

## MODIFIED Requirements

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
