## ADDED Requirements

### Requirement: Vignette B ingredient overrides for fennel + celery placement

Scene-b.json's `ask-clicked` beat SHALL include `overrides.positions` for `ing-fennel` and `ing-celery` placing them off the recipe axis so the `canSubstituteFor` substitution edge between them does not pass through any visible recipe's bounding box. Recipe positions SHALL NOT be overridden (they stay at canonical world positions per `review-2-ontology`'s canonical-positions rule).

#### Scenario: Ingredient overrides present

- **WHEN** `src/scenes/scene-b.json` is read
- **THEN** `overrides.positions` contains entries for `ing-fennel` and `ing-celery` placing them in canvas region (300-1400 x, 600-900 y) — below the recipe axis at y < 500

#### Scenario: No recipe overrides

- **WHEN** the same file is read
- **THEN** `overrides.positions` does NOT contain entries for any Recipe-typed node; recipes use canonical positions from world.json
