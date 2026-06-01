## ADDED Requirements

### Requirement: Organic world-view silhouette

The world-view positions written to `src/scenes/world.json` SHALL produce a visibly organic graph — the outer silhouette is ragged (not a rectangle), the recipe-cluster centres are visibly off-axis from each other (not a 2×3 grid), and individual cluster shapes differ in spread depending on the recipe's satellite count.

#### Scenario: Non-rectangular outer silhouette

- **WHEN** the world view renders the full graph (vignette A's finalise beat or vignettes B/C/D/E's world-opener)
- **THEN** the bounding rectangle around all visible nodes is at least 12% wider OR taller than the tightest bounding rectangle around the nodes that fit inside a non-clamped concentric envelope; the script SHALL NOT apply a single inner-viewport clamp that pulls every overflow back to a fixed rectangle

#### Scenario: Recipe pins jitter off the grid

- **WHEN** `scripts/layout-world.mjs` writes recipe positions
- **THEN** no three recipe pins share a horizontal axis within 20 px AND no three recipe pins share a vertical axis within 20 px; the base positions in `src/data/world-pins.json` are perturbed by a deterministic per-recipe offset derived from the recipe id

#### Scenario: Per-cluster spread varies with satellite count

- **WHEN** a denser recipe cluster (more steps + ingredients, e.g. Bolognese) is laid out alongside a sparser cluster (fewer satellites, e.g. Tomatensuppe)
- **THEN** the denser cluster's average satellite distance from its recipe pin is at least 15% greater than the sparser cluster's average satellite distance from its pin; cluster spread reflects cluster size

#### Scenario: Outer clamp is the viewport boundary, not an inner safety rectangle

- **WHEN** the layout script's post-relaxation pass finishes
- **THEN** the only position clamp applied is the absolute canvas viewport (per-node bbox edge ≥ 0 and ≤ `canvas.w` / `canvas.h`); the previous `CLAMP_PAD = 100` inner-rectangle clamp SHALL NOT apply

#### Scenario: Hand-pins override jitter

- **WHEN** a node id appears in `src/data/world-pins.json` with explicit `x` AND `y` fields
- **THEN** the perturbation pass is skipped for that node; the hand-tuned position lands in `world.json` verbatim

### Requirement: Cluster-radial relaxation pass

The post-relaxation step in `scripts/layout-world.mjs` SHALL push overlapping pairs along the radial vector from each node toward its cluster centroid, NOT along the shortest axis. This avoids grid-aligned separation artifacts.

#### Scenario: Overlap resolved radially from cluster centre

- **WHEN** the relaxation pass detects an overlapping pair where at least one node has a defined cluster (via the `recipeOf` map)
- **THEN** the pair separates along the vector from cluster centre to each node; nodes farther from the centre move farther; the pair does not align on the canvas x or y axis as a side effect of separation

#### Scenario: Determinism survives the new relaxation

- **WHEN** `scripts/layout-world.mjs` runs twice on the same input
- **THEN** the output `src/scenes/world.json` is byte-identical (existing determinism contract preserved by the new relaxation strategy)
