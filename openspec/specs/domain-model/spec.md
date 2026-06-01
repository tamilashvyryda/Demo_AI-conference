# domain-model Specification

## Purpose
TBD - created by archiving change cooking-demo-rebuild. Update Purpose after archive.
## Requirements
### Requirement: Node types

The graph SHALL contain only nodes of the following types: `Recipe`, `Step`, `Ingredient`, `Equipment`, `DietaryRule`, `Source`, plus the scene-external connector types `Calendar`, `Pantry`, `ShoppingList`, `Budget`.

#### Scenario: Type catalogue is closed
- **WHEN** a node is added to `src/data/universe.json`
- **THEN** its `type` field is one of the eight enumerated values; any other value fails the universe lint

#### Scenario: Scene-external connectors are scoped
- **WHEN** a scene renders
- **THEN** Calendar / Pantry / ShoppingList / Budget nodes appear only as panels at canvas edges during vignettes B / D / E, never inside the canvas alongside Recipe or Ingredient nodes

### Requirement: Edge types

The graph SHALL connect nodes via only the following edge predicates: `hasStep`, `usesIngredient`, `usesEquipment`, `canSubstituteFor`, `governedBy`, `extractedFrom`, `branchesOn`.

#### Scenario: Edge predicate catalogue is closed
- **WHEN** an edge is added to `src/data/universe.json`
- **THEN** its `predicate` field is one of the seven enumerated values; any other value fails the universe lint

#### Scenario: canSubstituteFor carries context
- **WHEN** a `canSubstituteFor` edge is added
- **THEN** it carries a `context` property indicating which dietary rule the substitution is valid under (e.g. `vegan-only`, `vegetarian-only`, `gluten-free-only`, or `general`)

### Requirement: Step nodes are visible across all detail levels

Step nodes SHALL be visible in the world view as well as in any subgraph view that includes their parent recipe. They are not hidden inside recipes.

#### Scenario: Step pills in world view
- **WHEN** the world view renders
- **THEN** every Step node attached to a visible Recipe via `hasStep` renders as a compact phrase pill near its parent recipe

#### Scenario: Step nodes carry both short and long labels
- **WHEN** a Step node is declared in `src/data/universe.json`
- **THEN** it carries two label fields: a `phraseShort` (used in world view, e.g. "Heat stock") and a `nameFull` (used in subgraph + process view, e.g. "Heat the stock in a small saucepan to a gentle simmer"); the full instruction is referenced by a copy-key in copy.en.json

### Requirement: Step duration is a property, not a node

Step duration SHALL be modelled as a `duration` property on the Step node, not as a separate `Duration` graph node. The property holds a numeric value in minutes.

#### Scenario: Duration accessible to process layout
- **WHEN** the process composition computes a step's x-position
- **THEN** it reads the step's `duration` and `tStart` properties directly; no graph traversal to a Duration node is required

#### Scenario: Duration hidden at world detail
- **WHEN** a Step node renders at `detail === "world"`
- **THEN** its duration is not shown in the pill

#### Scenario: Duration visible at subgraph detail in process layout
- **WHEN** a Step node renders at `detail === "subgraph"` in a `process` layout
- **THEN** its duration is shown in the step box's meta line in Roboto Mono

### Requirement: Provenance via extractedFrom

Every non-Source node SHALL carry at least one `extractedFrom` edge to a Source node, established in vignette A.

#### Scenario: Provenance completeness
- **WHEN** the world layout is committed
- **THEN** every node of type Recipe / Step / Ingredient / Equipment / DietaryRule has at least one outgoing `extractedFrom` edge to a Source

#### Scenario: Provenance affordance per node
- **WHEN** any non-Source node renders on the canvas after vignette A
- **THEN** the node displays a "source" icon in its top-right corner; clicking the icon opens the node's source list in the detail pane

### Requirement: canSubstituteFor holds knowledge no single source wrote down

The `canSubstituteFor` predicate SHALL encode domain-level ingredient substitution knowledge that does not appear in any single ingested source document. This is the load-bearing graph-reasoning edge for the "one swap away" punchline in vignette B and the variant composition in vignette E.

#### Scenario: One-swap query
- **WHEN** the vignette B answer composer runs
- **THEN** it traverses at least one `canSubstituteFor` edge to find a recipe that becomes valid with one ingredient substitution

#### Scenario: Variant composition
- **WHEN** vignette E's "Compose variants" action runs
- **THEN** each composed variant is produced by traversing `canSubstituteFor` edges with the relevant dietary-context property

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

### Requirement: Universe is the single source of graph data

All nodes and edges SHALL be defined in `src/data/universe.json`. No graph data SHALL be declared inline in renderer code.

#### Scenario: Universe lint
- **WHEN** CI runs
- **THEN** a lint script scans all TypeScript / TSX files for literal node-id strings or edge-predicate strings outside of `src/data/`, `src/scenes/` and the renderer's type-checking boundary; any hit fails the build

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

### Requirement: Three Substitution instances + supporting universe edges

`src/data/universe.json` SHALL contain exactly 3 Substitution instances (`sub-bolognese-meat`, `sub-stifado-meat`, `sub-sisig-meat`) plus their 4 outbound edges each (12 substitution-related edges total). It SHALL also contain 2 new `canSubstituteFor` edges supporting the stifado / sisig substitutions, and 8 `governedBy` edges from `dietary-partner-vegetarian` to all 8 recipes.

#### Scenario: 3 Substitution instances present

- **WHEN** `src/data/universe.json` is read
- **THEN** exactly 3 nodes of type `Substitution` exist with ids `sub-bolognese-meat`, `sub-stifado-meat`, `sub-sisig-meat`

#### Scenario: 12 substitution-attribute edges

- **WHEN** the universe is read
- **THEN** for each of the 3 Substitution instances: there is one `hasSubstitution` inbound edge from its owning recipe; one `from` edge; one `to` edge; one `reason` edge; total 12 edges

#### Scenario: 2 new canSubstituteFor edges

- **WHEN** the universe is read
- **THEN** the following edges exist: `ing-mushrooms -[canSubstituteFor]-> ing-beef-shank`; `ing-jackfruit -[canSubstituteFor]-> ing-pork-belly`

#### Scenario: 8 governedBy edges from dietary-partner-vegetarian

- **WHEN** the universe is read
- **THEN** `dietary-partner-vegetarian` has exactly 8 outbound `governedBy` edges, one to each of the 8 recipes (5 directly satisfying the rule; 3 via their substitutions which the agent uses as the proof of conformance — but the edge is recipe-level)

### Requirement: Tool node descriptions populate the agent-context narration

Each `Tool` node SHALL carry a `meta.description` field with a short human-readable string describing the tool's capability. The `read-context` beat's streaming side-panel SHALL derive its per-tool line from this description (e.g. "Pantry → 12 staples available" — the tool's description provides the "Pantry" part; the count comes from a per-beat string in the scene file, not from real data).

#### Scenario: Tool nodes carry descriptions

- **WHEN** the universe is read
- **THEN** each Tool node's `meta.description` is a non-empty string (≤ 80 chars) suitable for use in the streaming side-panel; example values: `tool-pantry`: "Pantry inventory"; `tool-calendar`: "Schedule events"; `tool-shopping-list`: "Grocery list"; `tool-budget`: "Weekly budget"

#### Scenario: Tool descriptions are STATIC integration knowledge, not live state

- **WHEN** an integration description is set
- **THEN** it describes WHAT the tool does, not what data is currently in it; per the domain-model rule that graph holds integration knowledge but not state copies (consistent with `review-2-ontology`'s Tool requirement)

