## ADDED Requirements

### Requirement: Ontology layer

The graph SHALL include an ontology layer modelling cooking as a process and external systems as tools. The layer comprises a Process root, ProcessStep nodes for the cooking workflow, Class nodes for the type hierarchy, Tool nodes for external systems, and a reified Substitution type for context-bearing ingredient swaps.

#### Scenario: New node types are defined

- **WHEN** `src/types.ts` is read
- **THEN** the `NodeType` union includes `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution` in addition to the existing types

#### Scenario: New edge predicates are defined

- **WHEN** `src/types.ts` is read
- **THEN** the `EdgePredicate` union includes `isA`, `uses`, `hasSubstitution`, `from`, `to`, `reason` in addition to the existing predicates

#### Scenario: HomeCooking process root + 4 ProcessSteps in universe

- **WHEN** `src/data/universe.json` is read
- **THEN** the nodes list contains: 1 node of type `Process` with id `domain-process`; 1 node of type `Process` with id `proc-home-cooking`; 4 nodes of type `ProcessStep` with ids `pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook`

#### Scenario: 2 Class nodes in universe

- **WHEN** `src/data/universe.json` is read
- **THEN** the nodes list contains: 1 node of type `Class` with id `class-recipe`; 1 node of type `Class` with id `class-dietary`

#### Scenario: 4 Tool nodes in universe

- **WHEN** `src/data/universe.json` is read
- **THEN** the nodes list contains 4 nodes of type `Tool` with ids `tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget`; NO `tool-smart-oven` (preheat-scheduling is handled as a calendar event via `tool-calendar`, avoiding the semantic clash with existing `eq-oven` Equipment nodes)

#### Scenario: Scaffold edges wire HomeCooking to its steps to its tools

- **WHEN** `src/data/universe.json` is read
- **THEN** the following edges exist:
  - `proc-home-cooking -[hasStep]-> pstep-procure | pstep-plan | pstep-prep | pstep-cook` (4 edges)
  - `pstep-procure -[uses]-> tool-pantry | tool-shopping-list | tool-budget` (3 edges)
  - `pstep-plan -[uses]-> tool-calendar | tool-budget | class-dietary` (3 edges)
  - `pstep-prep -[uses]-> tool-calendar` (1 edge — prep blocks AND preheat events both ride on the calendar)
  - `pstep-cook -[uses]-> class-recipe` (1 edge)

#### Scenario: Process recursion edges in universe

- **WHEN** `src/data/universe.json` is read
- **THEN** the following edges exist: `proc-home-cooking -[isA]-> domain-process`; `class-recipe -[isA]-> domain-process`

#### Scenario: Every Recipe instance isA class-recipe

- **WHEN** `src/data/universe.json` is read
- **THEN** for every node of type `Recipe`, there exists an edge `<recipe-id> -[isA]-> class-recipe`; total 8 edges (one per recipe)

#### Scenario: class-dietary anchors the dietary instance

- **WHEN** `src/data/universe.json` is read
- **THEN** the single dietary instance `dietary-partner-vegetarian` exists with an edge `dietary-partner-vegetarian -[isA]-> class-dietary`

### Requirement: Tool nodes hold integration knowledge, not external state

`Tool` nodes SHALL represent external systems as graph members but SHALL NOT hold copies of the operational state owned by those systems. A Tool node carries the agent's "how to use this integration" knowledge (description text, capabilities); the live data (e.g. current Pantry contents, Calendar events) stays in the external system. This preserves the existing domain-model rule against in-graph state copies.

#### Scenario: Tool node carries description, not data

- **WHEN** a `Tool` node is rendered
- **THEN** any associated payload (in the node's `meta` field) describes the integration (capability list, integration type) — it SHALL NOT include user-specific operational state (e.g. "you have 3 onions in pantry")

#### Scenario: External writes still go to external systems

- **WHEN** an agent step performs a side-effect write (e.g. ordering ingredients, scheduling preheat)
- **THEN** the side effect is directed at the corresponding `Tool` node (via the `:uses:` edge from the active ProcessStep); the graph does NOT store the written value as a property on graph nodes

### Requirement: Substitution type for reified ingredient swaps

The graph SHALL support reified substitutions via the `Substitution` node type. A Substitution carries four explicit outbound edges that capture the swap's context — which recipe it applies to, what's being replaced, what replaces it, and which dietary rule triggered it. This allows the same `from` ingredient to have different `to` ingredients in different recipe contexts.

#### Scenario: Substitution type defined

- **WHEN** `src/types.ts` is read
- **THEN** a `SubstitutionNode` interface exists with `type: 'Substitution'` and any required fields

#### Scenario: Substitution edges carry context

- **WHEN** a Substitution instance exists in the graph (added by `review-2-d-adapt`)
- **THEN** it has exactly these outbound edges: `<recipe-id> -[hasSubstitution]-> <sub-id>` (1 inbound from the recipe — reverse-direction in storage); `<sub-id> -[from]-> <ingredient-id>`; `<sub-id> -[to]-> <ingredient-id>`; `<sub-id> -[reason]-> <dietary-rule-id>`

#### Scenario: No Substitution instances added in this change

- **WHEN** this change (`review-2-ontology`) lands
- **THEN** `src/data/universe.json` contains the Substitution TYPE definition (via types.ts) but ZERO Substitution instance nodes; instances are added by the downstream `review-2-d-adapt` change

### Requirement: Existing 4 dietary rules removed

The 4 existing dietary rule instances (`dietary-vegetarian`, `dietary-vegan`, `dietary-gluten-free`, `dietary-peanut-allergy`) SHALL be removed from `src/data/universe.json`. The single dietary instance `dietary-partner-vegetarian` (added in this change) replaces them. The `source-dietary` source node SHALL also be removed (it has no remaining referents).

#### Scenario: 4 dietary instances absent from universe

- **WHEN** `src/data/universe.json` is read
- **THEN** no node has id `dietary-vegetarian`, `dietary-vegan`, `dietary-gluten-free`, or `dietary-peanut-allergy`; the only `DietaryRule` instance is `dietary-partner-vegetarian`

#### Scenario: source-dietary absent from universe

- **WHEN** `src/data/universe.json` is read
- **THEN** no node has id `source-dietary`; no edge references `source-dietary`

#### Scenario: dietary-partner-vegetarian is pre-placed and hidden

- **WHEN** the canonical world layout runs
- **THEN** `dietary-partner-vegetarian` has a position in `world.json`; the runtime renders it with opacity 0 in every vignette except vignette D-Adapt (per the canonical dietary-reveal contract, which now triggers in the D position after the D/E swap owned by `review-2-polish`)

### Requirement: New ingredients reserved for D-Adapt substitutions

`src/data/universe.json` SHALL include two new `Ingredient` instances reserved for the D-Adapt substitutions: `ing-mushrooms` and `ing-jackfruit`. They are pre-placed in `world.json` but not visible in any beat that precedes their reveal in D-Adapt.

#### Scenario: Two new ingredient instances present

- **WHEN** `src/data/universe.json` is read
- **THEN** nodes of type `Ingredient` with ids `ing-mushrooms` and `ing-jackfruit` exist

#### Scenario: New ingredients have world positions

- **WHEN** `scripts/layout-world.mjs` runs
- **THEN** `world.positions` contains entries for `ing-mushrooms` and `ing-jackfruit`

## MODIFIED Requirements

### Requirement: Systems-of-record boundary

The graph SHALL model relationships, rules and reasoning across the cooking domain. It SHALL NOT hold copies of operational state owned by external systems (current pantry contents, eaten-meals history, scheduled events, placed orders). It MAY hold REPRESENTATIONS of those external systems (via `Tool` nodes) that carry the agent's integration knowledge — what the tool does, how to talk to it — but NOT the data the tool manages.

#### Scenario: Pantry contents are not in the graph

- **WHEN** the agent reads which ingredients are currently in the pantry
- **THEN** the data flows from the Pantry connector into the agent's working area; the per-ingredient availability is NOT stored as a property on the `ing-onion` / `ing-pasta` / etc. graph nodes

#### Scenario: Tool nodes ARE in the graph (replaces older "no external systems in graph" rule)

- **WHEN** the universe is read
- **THEN** `Tool` nodes exist as graph members at canonical positions, connected via `:uses:` edges to the ProcessSteps that interact with them; their `meta` field describes the integration but contains no user-specific data

#### Scenario: External writes go to external systems

- **WHEN** an agent step writes (e.g. order ingredients, schedule oven preheat)
- **THEN** the side effect is visibly directed at the appropriate `Tool` node; the written value is NOT stored on graph nodes
