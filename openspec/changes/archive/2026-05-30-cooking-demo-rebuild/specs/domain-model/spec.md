## ADDED Requirements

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

The graph SHALL model relationships, rules and reasoning across the cooking domain. It SHALL NOT hold copies of operational state owned by external systems (current pantry contents, eaten-meals history, scheduled events, placed orders).

#### Scenario: Pantry contents not in the graph
- **WHEN** the system fetches current pantry inventory in vignette D
- **THEN** the data flows from the Pantry connector into the agent's working area; it is not stored as Ingredient-availability properties on graph nodes

#### Scenario: External writes go to external systems
- **WHEN** vignette D's agent places a grocery order or schedules an oven preheat
- **THEN** the side effect is visibly directed at the ShoppingList / external-appliance connector, not stored on graph nodes

#### Scenario: B does not touch external systems
- **WHEN** vignette B composes its answer
- **THEN** the answer is composed from the graph alone; the Pantry, Calendar and other connectors are NOT involved (per scenario simplification)

### Requirement: Universe is the single source of graph data

All nodes and edges SHALL be defined in `src/data/universe.json`. No graph data SHALL be declared inline in renderer code.

#### Scenario: Universe lint
- **WHEN** CI runs
- **THEN** a lint script scans all TypeScript / TSX files for literal node-id strings or edge-predicate strings outside of `src/data/`, `src/scenes/` and the renderer's type-checking boundary; any hit fails the build
