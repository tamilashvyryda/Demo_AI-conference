## ADDED Requirements

### Requirement: Substitution outbound edges have predicate-specific stroke treatments

Each of the 4 Substitution edge predicates SHALL render with a distinct stroke treatment so the audience reads the substitution structure ("which is the source", "which is the target", "what triggered it", "where is it anchored") at a glance.

#### Scenario: hasSubstitution edge stroke

- **WHEN** an edge with predicate `hasSubstitution` renders
- **THEN** stroke is `var(--accent-1)`, stroke-width 2.2, solid; matches the Substitution node's fill color visually

#### Scenario: from / to edge stroke

- **WHEN** an edge with predicate `from` or `to` renders
- **THEN** stroke is `var(--edge-default)`, stroke-width 1.6, solid; matches the standard edge appearance

#### Scenario: reason edge stroke

- **WHEN** an edge with predicate `reason` renders
- **THEN** stroke is `var(--accent-3)`, stroke-width 1.4, dasharray `4 4`; matches the governedBy edge family (which it semantically belongs to — the rule that caused the substitution)

#### Scenario: New CSS classes

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains rules for `.predicate-hasSubstitution`, `.predicate-from`, `.predicate-to`, `.predicate-reason` matching the strokes above
