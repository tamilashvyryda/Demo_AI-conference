## ADDED Requirements

### Requirement: Distinct visual treatments for ontology node types

The renderer SHALL render each of the new ontology node types (`Process`, `ProcessStep`, `Class`, `Tool`, `Substitution`) with a visually distinct shape and treatment so the audience can read abstraction level (process / step / class / tool / substitution) at a glance. Instance-level nodes (`Recipe`, `Step`, `Ingredient`, `Equipment`, `Source`, `DietaryRule`) keep their existing treatments.

#### Scenario: Process node visual

- **WHEN** a `Process` node renders
- **THEN** it is an outlined rounded rectangle with a DOUBLE border (two concentric stroke lines, ~3px apart); fill is `bg-3`; border colour is `accent-2`; dimensions 200 × 56; label text is the node's display name in the standard text-base font

#### Scenario: ProcessStep node visual

- **WHEN** a `ProcessStep` node renders
- **THEN** it is a FILLED rounded rectangle; fill is `accent-2`; text colour is `text-inverse`; dimensions 160 × 44; label is the node's display name

#### Scenario: Class node visual

- **WHEN** a `Class` node renders
- **THEN** it is an outlined rounded rectangle with a DASHED border (stroke-dasharray `4 3`); fill is `bg-3`; border is `edge-default`; dimensions 140 × 40; label is the node's display name

#### Scenario: Tool node visual

- **WHEN** a `Tool` node renders
- **THEN** it has a card-with-icon-corner silhouette (rectangle with a small triangular notch clipped from the top-right corner suggesting an app icon); fill is `accent-4`; text colour is `text-inverse`; dimensions 140 × 56; label is the node's display name

#### Scenario: Substitution node visual

- **WHEN** a `Substitution` node renders
- **THEN** it is a rounded chip (high border-radius) with a small swap-arrow glyph at the centre or left edge; fill is `accent-1`; text colour is `text-inverse`; dimensions 120 × 32; label is short text (e.g. "swap" or the from→to ingredient pair as mono text)

#### Scenario: New CSS classes / tokens

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains CSS rules for `.type-Process`, `.type-ProcessStep`, `.type-Class`, `.type-Tool`, `.type-Substitution` that apply the visual treatments above; `src/styles/tokens.css` carries any required new tokens (e.g. `--accent-4-soft` for Tool node hover states if needed)

### Requirement: Edge label rendering

When a beat carries `showEdgeLabels: true`, every visible edge SHALL render a `<text>` element at the edge midpoint. The text content reads from a per-predicate map. The label has a small background fill (so it reads over the edge line and underlying nodes) and renders in a mono font at projection-readable size.

#### Scenario: Label element shape

- **WHEN** an edge label renders
- **THEN** the SVG output is a `<text>` element with `text-anchor="middle"`; CSS class `edge-label` + `mono`; coordinates `(x1 + x2) / 2, (y1 + y2) / 2 - 6` (slight vertical offset above the line); the text content is the predicate-label-map lookup

#### Scenario: Label background

- **WHEN** an edge label renders
- **THEN** a `<rect>` element renders BEHIND the text with fill `bg-3` and rounded corners, sized to fit the text + 6px padding; this gives the label a chip-like background that reads over edges and nodes

#### Scenario: Label fade

- **WHEN** the active beat changes from `showEdgeLabels: true` to a beat without the flag
- **THEN** every label's opacity animates from 1 to 0 over ~600ms via framer-motion; once faded, labels stop rendering (component unmounts via `AnimatePresence`)

#### Scenario: Label colour matches dim state

- **WHEN** the edge that owns the label is dimmed (per the existing `is-dimmed` rule)
- **THEN** the label opacity drops to ~0.4; it does not animate the colour separately

### Requirement: NATURAL_BBOX + canonical bbox tables include new types

The bbox tables in `scripts/layout-world.mjs`, `scripts/layout-scenes.mjs`, and `src/data/loaders.ts` SHALL carry matching dimensions for the 5 new node types. The dimensions match the visual treatments above.

#### Scenario: Single source of truth

- **WHEN** the bbox tables are inspected
- **THEN** the dimensions for `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution` match across all three files; any mismatch would cause layout vs rendering drift
