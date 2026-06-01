## ADDED Requirements

### Requirement: Two-phase scaffold-then-instances force-layout

`scripts/layout-world.mjs` SHALL run the force-layout pass in two ordered phases: first the scaffold subgraph alone, then the full graph with scaffold nodes pinned. The post-pass bbox-overlap resolver runs once at the end. This produces a stable scaffold anchor with instances organically distributed around it.

#### Scenario: Phase 1 force-lays-out the scaffold subgraph alone

- **WHEN** `scripts/layout-world.mjs` runs
- **THEN** the first force-simulation pass operates ONLY on the scaffold node set (`domain-process`, `proc-home-cooking`, the 4 ProcessSteps, the 2 Class nodes, the 4 Tool nodes, and `dietary-partner-vegetarian`) and ONLY the scaffold edges among them (`isA`, `hasStep`, `uses`); instance nodes (recipes, steps, ingredients, equipment, sources) are NOT involved in this pass

#### Scenario: Phase 1 settles before Phase 2 starts

- **WHEN** Phase 1's d3-force simulation completes (≥ 300 iterations)
- **THEN** every scaffold node's `(x, y)` is recorded; the scaffold nodes are marked immobile (`fx` = current x, `fy` = current y) before Phase 2 begins

#### Scenario: Phase 2 force-lays-out instances with scaffold pinned

- **WHEN** Phase 2 begins
- **THEN** all canonical nodes are loaded (scaffold + instances); ALL canonical edges are loaded; the d3-force simulation runs per the existing world-view-force-layout settings (≥ 800 iterations); scaffold nodes do not move because they're pinned via `fx`/`fy`

#### Scenario: Post-pass bbox-overlap resolver runs once after Phase 2

- **WHEN** Phase 2 completes
- **THEN** the existing bbox-overlap post-pass jitter resolver runs over the full node set; scaffold-vs-scaffold pairs are guaranteed not to overlap (Phase 1's collide handled them); scaffold-vs-instance overlaps move only the instance (pinned-vs-free push); instance-vs-instance pairs resolve normally

#### Scenario: Deterministic across runs

- **WHEN** `scripts/layout-world.mjs` runs twice with the same `src/data/universe.json`
- **THEN** the output `src/scenes/world.json` is byte-identical; both phases are seeded; tie-breaks are stable

#### Scenario: Phase 1 + Phase 2 + post-resolver converges in bounded time

- **WHEN** the script runs end-to-end
- **THEN** wall-clock time stays under 5 seconds on a modern laptop CPU; post-resolver converges in ≤ 300 iterations — the cap is raised from the previous world-view-force-layout's 200-iteration cap because the broader canonical set (112 nodes including the ontology layer) has more layout constraints to resolve; script exits non-zero if not converged, per the existing no-silent-overlap rule

### Requirement: New node types have canonical bbox dimensions

The canonical-bbox tables in `scripts/layout-world.mjs` (`BBOX`), `scripts/layout-scenes.mjs` (`NATURAL_BBOX`), and `src/data/loaders.ts` (`CANONICAL_BBOX`) SHALL include entries for the 5 new node types. The dimensions match the visual treatments defined in the visual-system delta.

#### Scenario: Bbox entries for new types

- **WHEN** the BBOX / NATURAL_BBOX / CANONICAL_BBOX tables are inspected
- **THEN** every table has entries for:
  - `Process`: 200 × 56
  - `ProcessStep`: 160 × 44
  - `Class`: 140 × 40
  - `Tool`: 140 × 56
  - `Substitution`: 120 × 32

### Requirement: Canonical-set and canonical-predicates extended

`src/data/loaders.ts` `CANONICAL_NODE_TYPES` SHALL include the 5 new types. `CANONICAL_PREDICATES` SHALL include the 6 new predicates. This propagates the new ontology into the canonical world set, the cadence-midpoint paint, and every `worldView=true` beat.

#### Scenario: CANONICAL_NODE_TYPES includes new types

- **WHEN** `CANONICAL_NODE_TYPES` is inspected
- **THEN** it contains `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`, `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution` (11 types total)

#### Scenario: CANONICAL_PREDICATES includes new predicates

- **WHEN** `CANONICAL_PREDICATES` is inspected
- **THEN** it contains `governedBy`, `extractedFrom`, `hasStep`, `usesIngredient`, `usesEquipment`, `isA`, `uses`, `hasSubstitution`, `from`, `to`, `reason` (11 predicates total)

#### Scenario: World view renders scaffold + instances

- **WHEN** any `worldView=true` beat resolves (cadence midpoint, A finalise, B/C/D/E openers)
- **THEN** `visibleNodeIds` includes every canonical node (scaffold + instances) excluding dietary unless we're in vignette E (or D after the swap); `visibleEdges` includes every structural edge among visible nodes per the canonical edge filter

#### Scenario: Cadence midpoint paint includes scaffold

- **WHEN** cadence is in `leg1-out` or `leg1-hold`
- **THEN** the painted nodes include the scaffold (visible) plus instances (visible); dietary still hidden (`dietary-partner-vegetarian` opacity 0); Tools optionally hidden depending on the destination vignette per E-Automate's reveal contract

## MODIFIED Requirements

### Requirement: Canonical world set membership

The canonical world set SHALL be every node in `src/data/universe.json` whose `type` is one of `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`, `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution`. Connector node types (`Calendar`, `Pantry`, `ShoppingList`, `Budget` — the LEGACY chrome types) SHALL NOT be part of the canonical world; their functionality is replaced by `Tool` nodes (which ARE in the canonical world).

#### Scenario: Every canonical-typed node has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** `world.positions` contains an `(x, y)` entry for every node in the universe whose type is in the canonical set (now 11 types)

#### Scenario: Legacy Connector type still excluded

- **WHEN** the script runs and the universe is read
- **THEN** any node typed `Calendar` / `Pantry` / `ShoppingList` / `Budget` (the legacy types, if any remain) has NO position entry; the new `Tool` nodes (which replace this functionality) DO have positions

#### Scenario: Class nodes participate in layout

- **WHEN** Phase 1 force-layout runs
- **THEN** `class-recipe` and `class-dietary` are placed by the force pass; their positions act as anchors for instance hub-and-spoke (instances connect via `isA` and naturally cluster around the class node)
