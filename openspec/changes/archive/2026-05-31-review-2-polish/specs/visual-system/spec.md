## ADDED Requirements

### Requirement: hasStep edge color is default-edge (retroactive coverage of c7a8941)

The `hasStep` predicate SHALL render with the default edge color (`--edge-default`), NOT the process-blue color (`--edge-process`). World view paints recipe→step edges for every recipe; using process-blue created a sea of bright-blue connectors. Process beats filter `hasStep` edges out via `visiblePredicates`, so the blue accent was only ever visible in world-view beats where it confused.

#### Scenario: hasStep stroke

- **WHEN** any visible edge has predicate `hasStep`
- **THEN** its stroke color is `var(--edge-default)`; not `var(--edge-process)`

### Requirement: Source-card halo renders visibly

The source-card image overlay SHALL render with a visible drop-shadow halo so it reads as an object on the canvas surface, not as a flat overlay. The implementation MAY use CSS `filter: drop-shadow(...)` OR an SVG `<filter>` element with `<feDropShadow>`; whichever path produces a halo reliably across modern browsers.

#### Scenario: Visible drop-shadow on source-card image

- **WHEN** a source-card renders in the canvas (vignette A *-show beats)
- **THEN** the image element has a visible drop-shadow halo (sized per the existing `--source-card-shadow` token); the shadow is perceivable from the back of a projection room (i.e. extends ≥ 16px from the image edge with sufficient contrast)

#### Scenario: Fall back to SVG filter if CSS filter is broken

- **WHEN** the implementation uses `filter: drop-shadow(...)` via CSS AND the shadow does not render in the canvas's browser context
- **THEN** the implementation SHALL switch to an SVG `<filter>` definition (defined once in a `<defs>` block) with `<feDropShadow>` parameters matching the token; the image element references it via `filter="url(#source-shadow)"`

### Requirement: Suggestion cards visual treatment (B redesign)

Vignette B's suggestion cards SHALL have a uniform visual treatment: same width and font size across all 3 cards; title row at ≥ 18px; action-line row at ≥ 16px; cards arranged in a horizontal or vertical row (the existing dock layout) with consistent spacing.

#### Scenario: Card uniformity

- **WHEN** B's `ask-clicked` beat resolves
- **THEN** all 3 suggestion cards have identical width, padding, and font sizes; no card is visually smaller or larger than the others

#### Scenario: Action-line typography

- **WHEN** the action-line text renders
- **THEN** the font size is ≥ 16px; the line MAY wrap if needed (max-width is the card width); ellipsis is NOT applied (audience reads complete text)

### Requirement: Equipment-substitution dual-render in C

In vignette C's `process-optimised` beat, when a step has its equipment substituted via `stepOverrides.equipment`, BOTH the original and the substitute equipment chips SHALL render: original with `is-dimmed` class; substitute at full opacity. The chip-instances renderer SHALL be extended to emit both instances per substituted step.

#### Scenario: Both equipment chips render

- **WHEN** C's `process-optimised` beat resolves AND a step has `equipment` override
- **THEN** the chip-instances for that step include BOTH the original equipment (with `is-dimmed`) AND the substitute (without `is-dimmed`); 2 chips render, not 1

#### Scenario: Chip edges render for both

- **WHEN** both chips render
- **THEN** each chip has its own straight edge back to the owning step; the two edges visually stack but don't visually conflict at projection scale (lint exempts this case via the existing chip-overlap exemption)
