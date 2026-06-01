## MODIFIED Requirements

### Requirement: World view from compile-time d3-force

The world view's organic positions SHALL be produced by `scripts/layout-world.mjs`, a one-shot offline Node script that reads `src/data/universe.json`, runs d3-force with a fixed seed and bbox-aware collision, places every node in the canonical world set (Recipe, DietaryRule, Source, Step, Ingredient, Equipment), and writes the result to `src/scenes/world.json`. The runtime bundle SHALL NOT import d3-force.

#### Scenario: Deterministic positions

- **WHEN** `scripts/layout-world.mjs` runs twice with the same universe.json
- **THEN** the output `world.json` is byte-identical

#### Scenario: Pinned anchors honoured

- **WHEN** the script runs and `src/data/world-pins.json` declares a node with `"pinned": true` AND explicit `(x, y)`
- **THEN** that node's position in `world.json` is the pinned value; the force simulation treats it as immobile; non-pinned nodes (including recipes by default) are placed by the force pass

#### Scenario: Canonical universe coverage

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** `world.positions` contains an `(x, y)` entry for every node in the universe whose type is one of `Recipe`, `DietaryRule`, `Source`, `Step`, `Ingredient`, `Equipment`; connector node types (`Calendar`, `Pantry`, `ShoppingList`, `Budget`) have no entries

#### Scenario: Source node world position = cluster centroid

- **WHEN** the script writes `world.json`
- **THEN** each Source node's `(x, y)` is the geometric centroid of the positions of every node reachable via the `extractedFrom`-graph (the recipe(s) it extracts to, plus those recipes' `hasStep` / `usesIngredient` / `usesEquipment` neighbours); the source node sits inside its cluster, not on a rail

#### Scenario: Runtime independence

- **WHEN** the demo runs in any mode
- **THEN** no d3-force code executes in the browser; only the committed `world.json` is read

## ADDED Requirements

### Requirement: Bbox-aware no-overlap guarantee in world.json

The world layout SHALL produce zero axis-aligned bbox overlap between any two canonical-set nodes. The d3-force pass uses per-node collision radii derived from each node's bounding box; a deterministic post-pass jitter resolver eliminates any residual overlap; the lint enforces the invariant.

#### Scenario: d3-force collide uses per-node bbox radius

- **WHEN** `scripts/layout-world.mjs` configures the d3-force `forceCollide`
- **THEN** the collision radius for each node is `max(bbox.w, bbox.h) / 2 + COLLISION_MARGIN` where `bbox` is the node's `NATURAL_BBOX` entry for its type; the margin is small (≈ 8 px) and constant

#### Scenario: Post-pass jitter resolver eliminates residual overlap

- **WHEN** d3-force convergence completes
- **THEN** a post-pass walks every node pair in stable order; for each pair with non-zero axis-aligned bbox overlap, the resolver pushes the pair apart along the axis of minimum penetration depth by half the penetration each; the pass iterates until no overlap is detected

#### Scenario: Post-pass converges within bounded iterations

- **WHEN** the post-pass jitter resolver runs
- **THEN** it converges within 200 iterations OR the script exits non-zero (silent overlapping output is forbidden); the cap surfaces parameter-tuning failures rather than producing a quietly-broken layout

#### Scenario: Deterministic tie-breaks

- **WHEN** two penetration directions are equal OR two overlapping pairs have identical penetration depth
- **THEN** the resolver uses stable tie-breaks (axis → prefer x; pair-order → lex-min node-id pair first); two consecutive runs produce identical `world.json`

#### Scenario: Source nodes exempt from world.json overlap check

- **WHEN** the world.json bbox-overlap check or the resolver evaluates a pair where one or both endpoints are `Source` nodes
- **THEN** that pair SHALL NOT be considered an overlap; sources sit at their cluster centroid (typically on top of the recipe pin) and render as a small icon on the recipe card, not as a separate node demanding its own footprint (consistent with existing layout-discipline §Source nodes exempt from overlap check)

#### Scenario: Layout-lint verifies no bbox overlap in world.json

- **WHEN** `scripts/layout-lint.mjs` runs
- **THEN** it performs a bbox-overlap check across every pair of entries in `world.json` BEFORE running the per-scene checks; pairs involving a `Source` node are exempt; any non-exempt overlap fails the build and identifies the offending pair by node id

### Requirement: Organic world-view silhouette via force-discovered placement

The world layout's outer silhouette SHALL read as organic — not a rectangle, not a grid of clusters. Recipes are placed by the force pass alongside ingredients, equipment, steps; no quadrant-pin grid anchors the layout.

#### Scenario: Recipes float in the force pass

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** recipe positions emerge from the force pass + collision + edge attractions; recipes SHALL NOT be anchored at predetermined quadrant centres; `src/data/world-pins.json` recipe entries without `"pinned": true` are treated as seed hints only (initial positions, not constraints)

#### Scenario: Non-rectangular outer silhouette

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** the bounding rectangle around all positions differs in aspect ratio from the canvas (`1700 / 980 ≈ 1.73`) by at least 8% — i.e. the layout uses less than 92% of the canvas in at least one axis; the silhouette is visibly inset from the canvas frame

#### Scenario: Per-cluster spread varies organically

- **WHEN** a denser recipe (more steps + ingredients, e.g. Bolognese with 7 steps + 9 ingredients + 2 equipment = 18 neighbours) is laid out alongside a sparser recipe (e.g. Apfelkuchen with 2 steps + 6 ingredients + 2 equipment = 10 neighbours)
- **THEN** the bounding box around the dense recipe's `extractedFrom`-graph neighbours has area at least 15% greater than the sparse recipe's neighbour bounding box; cluster spread reflects cluster size emergently

### Requirement: Ingredient and equipment placement in world layout

The world layout SHALL place every `Ingredient` and `Equipment` node in the universe at an `(x, y)` in `world.json`. Placement is by the same force pass that places recipes and steps; collision and edge attraction govern the result.

#### Scenario: Every ingredient has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** every node in `universe.json` whose type is `Ingredient` has an entry in `world.positions`

#### Scenario: Every equipment has a world position

- **WHEN** `scripts/layout-world.mjs` writes `world.json`
- **THEN** every node in `universe.json` whose type is `Equipment` has an entry in `world.positions`

#### Scenario: Shared ingredients settle at a sensible centroid

- **WHEN** an ingredient is used by multiple recipes (e.g. `ing-onion` appears in bolognese AND sisig AND chickpea-curry)
- **THEN** the force pass settles it at a position influenced by all three usages — typically between the three recipes' clusters; the result MAY be far from any one recipe's cluster centre and that is acceptable at world-view scale

### Requirement: Structural edge attractions in world layout

The world layout's edge forces SHALL pull related nodes toward each other with per-predicate distance and strength. The combination of edge attractions, bbox collision, and weak centre gravity produces the organic clustering without grid pins.

#### Scenario: Structural edges have non-trivial link forces

- **WHEN** `scripts/layout-world.mjs` configures d3-force link forces
- **THEN** at minimum the following predicate forces are configured with positive strength: `hasStep`, `usesIngredient`, `usesEquipment`, `extractedFrom`, `governedBy`, `canSubstituteFor`; the distances differ per predicate so different relationship types produce different visible spacings

#### Scenario: Weak centre gravity keeps the layout on canvas

- **WHEN** the force pass runs
- **THEN** a weak `forceX` toward `canvas.w / 2` AND a weak `forceY` toward `canvas.h / 2` apply to every node; the strength is low enough that local cluster structure dominates but high enough that the overall layout doesn't drift to a corner
