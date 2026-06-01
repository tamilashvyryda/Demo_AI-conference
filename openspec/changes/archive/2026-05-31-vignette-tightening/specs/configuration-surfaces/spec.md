## ADDED Requirements

### Requirement: Beat.positionOverrides — per-beat coord overrides survive layout regen

`Beat` SHALL support an optional `positionOverrides` field: `Record<string, {x: number; y: number; w?: number; h?: number}>`. The build script (`scripts/layout-scenes.mjs`) SHALL merge `beat.positionOverrides` into the regenerated `computed.beatPositions[beat.id]` BEFORE computing per-beat cameras and zoom-target viewBoxes. Author-edited values in `Beat.positionOverrides` SHALL survive an `npm run layout:scenes` run; values written directly into the `computed` block by hand SHALL NOT.

#### Scenario: Override merges into computed.beatPositions

- **WHEN** a `Beat` carries `positionOverrides.{nodeId} = {x: X, y: Y}` and the layout script runs
- **THEN** `scene.computed.beatPositions[beat.id][nodeId]` SHALL contain `{x: X, y: Y, w: <NATURAL_BBOX[nodeType].w>, h: <NATURAL_BBOX[nodeType].h>}` (w/h auto-resolved from the node's type)

#### Scenario: Per-beat camera framing reflects the override

- **WHEN** an organic-scene beat has `visibleNodes` AND `positionOverrides` for one of those nodes
- **THEN** `scene.computed.cameras[beat.id]` SHALL frame the merged (canonical + overridden) positions, NOT the canonical positions alone

#### Scenario: Zoom-target framing reflects the override

- **WHEN** a beat carries `focalCluster` AND `positionOverrides` for a node in that cluster
- **THEN** `scene.computed.zoomTargets[beat.id]` SHALL frame the merged positions of the focal cluster (the overridden node sits at its overridden coords for viewBox sizing)

#### Scenario: Sibling beats are not affected

- **WHEN** beat X carries `positionOverrides.{nodeId}` and beat Y does not
- **THEN** beat Y's rendered position for `nodeId` SHALL remain the canonical / `scene.overrides`-merged position; only beat X sees the override

### Requirement: Beat.fadeNonFocalOnZoom — opt-in fade of non-focal nodes/edges

`Beat` SHALL support an optional boolean `fadeNonFocalOnZoom`. When `true` AND the beat carries `focalCluster`, the runtime SHALL animate every visible node NOT in the focal cluster — and every edge with at least one such endpoint — from full opacity to 0 in lockstep with the same `progressT` signal that drives `nodeZoomTransitions`. By the time `progressT` reaches 1 (~1.9 s after beat mount), only the focal cluster (and its connecting edges) SHALL remain painted.

#### Scenario: Default value is false

- **WHEN** a `Beat` does not declare `fadeNonFocalOnZoom`
- **THEN** the runtime SHALL treat it as `false`; non-focal visible nodes/edges SHALL render with the existing `is-dimmed` class but at full opacity

#### Scenario: Flag does nothing without a focal cluster

- **WHEN** a beat carries `fadeNonFocalOnZoom: true` but no `focalCluster`
- **THEN** the runtime SHALL not apply the fade — there are no "non-focal" nodes to fade against
