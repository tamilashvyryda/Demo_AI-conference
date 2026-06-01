## ADDED Requirements

### Requirement: Multi-source card placement uses target cluster centroids

When a vignette-A show beat renders multiple source-cards simultaneously, each card SHALL be positioned at its source node's world-view position (the extractedFrom-neighbour centroid). Cards SHALL NOT be laid out in a uniform row at canvas mid-height.

#### Scenario: Cards land in their cluster regions

- **WHEN** a multi-source show beat renders
- **THEN** each card's `(x, y)` centre equals `world.positions[sourceId]` for the corresponding source node; cards appear spread across the canvas in their natural cluster regions

#### Scenario: Card scale prevents intra-cluster overlap

- **WHEN** 2–3 source-cards render together
- **THEN** each card uses scale 0.7 (default card width × 0.7); when 4 or more cards render together they use scale 0.55

#### Scenario: Card position hands off to source-node position on extract

- **WHEN** an extract beat begins (after a show beat)
- **THEN** the source NODE renders at the same canvas position the source-card occupied during the show beat; the card's shrink-and-fade animation visually hands off to the small source-node at the same anchor
