## ADDED Requirements

### Requirement: Manual pan and zoom on the canvas

The graph canvas SHALL support presenter-driven pan and zoom via standard pointer gestures, layered on top of the scripted camera. Manual viewport state is transient.

#### Scenario: Wheel zoom anchored on cursor

- **WHEN** the presenter rolls the mouse wheel (or pinches with ctrl-modified scroll) while the cursor is over the canvas
- **THEN** the camera viewBox scales by approximately `1 + deltaY * 0.001`, with the canvas-space point under the cursor remaining fixed under the cursor after the zoom; the spring interpolates to the new target

#### Scenario: Drag to pan

- **WHEN** the presenter presses pointer-down on the canvas, moves more than 5 px, and releases
- **THEN** the camera viewBox `(x, y)` translates by the cursor delta projected into canvas space; the move-threshold prevents accidental pan on click-through to per-node affordances

#### Scenario: Pinch to zoom (touch and trackpad)

- **WHEN** the presenter uses a two-finger pinch gesture (touch or trackpad)
- **THEN** the camera zooms with the midpoint of the two pointers as the anchor; the gesture works in both directions (pinch-in zooms out, pinch-out zooms in)

### Requirement: Manual camera resets on beat advance

The manual pan/zoom state SHALL NOT persist across beat advance, retreat, vignette jump, or beat jump. The next scripted camera applies as if no manual interaction had occurred — animated via the existing camera spring.

#### Scenario: Beat advance clears manual viewport

- **WHEN** the presenter has manually panned/zoomed during a beat AND clicks the prompt-bar CTA to advance
- **THEN** the scripted camera target for the next beat takes effect immediately; the camera spring interpolates from the manual viewport to the scripted target

#### Scenario: Vignette switch clears manual viewport

- **WHEN** the presenter has manually panned/zoomed AND clicks a different vignette in the sidebar
- **THEN** the two-leg cross-vignette transition (per `cadence` change) plays starting from wherever the manual viewport left the camera, routing through world view to the new vignette's opener

### Requirement: Pan/zoom bounds

The manual viewBox SHALL stay within rough bounds so the presenter cannot lose the graph offscreen.

#### Scenario: Pan clamped to keep the canvas in view

- **WHEN** the presenter attempts to pan such that the canvas viewBox centre would leave the `[0, canvas.w] × [0, canvas.h]` rectangle
- **THEN** the pan is clamped at the boundary; the viewBox centre remains inside the canvas extent

#### Scenario: Zoom clamped to a sensible range

- **WHEN** the presenter attempts to zoom such that the viewBox width would go below 200 px OR above twice the canvas width
- **THEN** the zoom is clamped; further wheel/pinch input in that direction has no effect until the user zooms the other way
