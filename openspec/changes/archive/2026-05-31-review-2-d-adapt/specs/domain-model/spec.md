## ADDED Requirements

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
