## ADDED Requirements

### Requirement: Inter-vignette transitions route through the world view

When the active vignette changes (sidebar click, keyboard `1`–`5`, or programmatic `jump`), the camera SHALL animate from its current viewBox to the world-view viewBox, then immediately animate to the new vignette's opener viewBox — as one continuous motion approximately 1.2 seconds long with shared `cubic-bezier(0.4, 0, 0.2, 1)` easing.

#### Scenario: Sidebar click during the natural end of a vignette

- **WHEN** the presenter clicks vignette B's sidebar entry while on vignette A's final beat
- **THEN** the camera animates from A's final viewBox to the world-view viewBox over approximately 600ms, then from world-view to B's opener viewBox over approximately 600ms, with no pause between the two legs

#### Scenario: Mid-flow sidebar click

- **WHEN** the presenter clicks vignette D's sidebar entry while on vignette B beat 2 (mid-vignette)
- **THEN** the same two-leg cadence plays — out to world view, then into D's opener — without snapping or jumping

#### Scenario: New-vignette nodes mount at world-view zoom level

- **WHEN** the camera reaches the world-view mid-point of a cross-vignette transition
- **THEN** the outgoing vignette's nodes that are not in the new vignette fade out via `AnimatePresence` AND the new vignette's nodes mount at their committed positions; the fades + mounts happen at world-view zoom so they read as visible to the audience

### Requirement: Node positions interpolate during camera transitions

When a beat (or cross-vignette transition) brings a node into a position different from its previous render, the node's `(x, y)` SHALL interpolate via Framer Motion concurrently with the camera viewBox interpolation — not snap to the new position.

#### Scenario: Within-vignette position change interpolates

- **WHEN** a beat advance changes a visible node's `(x, y)` (e.g. layout reflow between organic and process beats)
- **THEN** the node's `motion.g` animates from old to new position over the same duration as the camera motion

#### Scenario: Cross-vignette shared nodes interpolate from world position

- **WHEN** a node exists in both the outgoing and incoming vignettes' beats at the world-view midpoint of a transition
- **THEN** the node's position interpolates from its outgoing-vignette position to its incoming-vignette position, with the world-view position as the visual midpoint

### Requirement: Chrome stays static during canvas transitions

The chrome layer (sidebar, top bar, dock) SHALL NOT animate during cross-vignette or beat-to-beat transitions. Only the canvas (SVG root + its children) animates. The dock's content swap on beat change is a discrete change, not an animation.

#### Scenario: Sidebar + top bar + dock visually static

- **WHEN** a cross-vignette or beat-to-beat transition runs
- **THEN** the chrome elements maintain their layout positions, sizes, and (apart from the active-state highlight on the vignette item) visual styling for the duration of the canvas animation
