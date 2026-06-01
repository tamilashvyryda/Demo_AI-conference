## ADDED Requirements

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
