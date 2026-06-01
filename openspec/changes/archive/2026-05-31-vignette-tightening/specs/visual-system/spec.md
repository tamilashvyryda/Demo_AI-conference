## ADDED Requirements

### Requirement: beatT progress signal is independent of camera zoom

The Canvas SHALL expose a `beatT` motion value that animates 0 → 1 over 1300 ms starting 600 ms after each `[scene.id, beat.id]` change. The timing matches `zoomT` (the existing camera-spring-derived progress signal) so beats with both signals stay in lockstep. `beatT` SHALL fire even when the beat's `zoomTarget` equals its static camera (no camera delta → `zoomT` stays at 0).

`progressT = max(zoomT, beatT)` SHALL drive `nodeZoomTransitions` lerp AND `fadeNonFocalOnZoom` opacity. This makes both effects available on beats that don't carry a real camera zoom.

#### Scenario: Beat with a real camera zoom

- **WHEN** a beat has `zoomTarget` ≠ static camera AND `nodeZoomTransitions` populated
- **THEN** `progressT` SHALL animate 0 → 1; node positions SHALL lerp from `fromX/fromY` to `toX/toY`; visual outcome SHALL match the pre-existing zoom-coupled behaviour

#### Scenario: Beat without a camera zoom

- **WHEN** a beat has `zoomTarget` === static camera (or no zoomTarget) AND `nodeZoomTransitions` populated AND `fadeNonFocalOnZoom: true`
- **THEN** `progressT` SHALL still animate 0 → 1 (driven by `beatT`); node positions SHALL still lerp; non-focal nodes/edges SHALL still fade

### Requirement: fadeNonFocalOnZoom renders dimmed nodes/edges with progressT-driven opacity

When a beat carries `fadeNonFocalOnZoom: true` and `focalCluster`, the Canvas SHALL render each visible node outside the focal cluster wrapped in a `<g>` whose inline `opacity` equals `Math.max(0, 1 - progressT)`. The `<Edges>` component SHALL receive `dimmedFadeOpacity={Math.max(0, 1 - progressT)}` and multiply it into the `animate.opacity` of each edge whose endpoint is in `dimmedNodeIds`.

#### Scenario: Non-focal node fades

- **WHEN** `fadeNonFocalOnZoom: true` and `progressT` reaches 1
- **THEN** every node not in `focalCluster` SHALL render at opacity 0; the focal-cluster nodes SHALL remain at opacity 1

#### Scenario: Non-focal edge fades

- **WHEN** `fadeNonFocalOnZoom: true` and `progressT` reaches 1
- **THEN** every edge with at least one endpoint not in `focalCluster` SHALL render at opacity 0; edges with both endpoints in `focalCluster` SHALL remain at opacity 1

#### Scenario: Inline opacity over motion.g for the fade wrapper

- **WHEN** the renderer wraps a dimmed node for the fade
- **THEN** it SHALL use a plain `<g style={{ opacity: ... }}>` (NOT a `motion.g` with an `animate` prop) so the opacity stays driven by React state every frame the camera spring updates `beatT`/`zoomT`; a `motion.g animate` would start an independent animation that decouples from the progress signal
