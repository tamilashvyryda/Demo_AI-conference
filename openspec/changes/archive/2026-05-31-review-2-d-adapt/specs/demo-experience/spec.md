## ADDED Requirements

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
