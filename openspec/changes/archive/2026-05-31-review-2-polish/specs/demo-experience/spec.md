## ADDED Requirements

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
