## ADDED Requirements

### Requirement: Per-beat camera framing consumes the per-beat overlay

The build script SHALL frame the per-beat static camera (`scene.computed.cameras[beat.id]`) over the MERGED position map for that beat: `{ ...positions, ...(beatPositions[beat.id] ?? {}) }`. Framing a camera over the canonical positions while the runtime renders the per-beat positions causes a visible jump at the moment the camera spring settles; merging removes the jump.

#### Scenario: Organic beat with per-beat overlay

- **WHEN** a beat in an organic-layout scene has `visibleNodes` AND `computed.beatPositions[beat.id]` is non-empty (e.g. populated by `Beat.positionOverrides`)
- **THEN** `computed.cameras[beat.id]` SHALL frame the merged (canonical + overlay) positions; the overlay's coords SHALL win where keys collide

#### Scenario: Process beats already merge — no change

- **WHEN** a beat in a process-layout scene runs through the camera-framing pass
- **THEN** the existing merge behaviour (already in place for process beats with per-beat step overrides) SHALL be preserved unchanged

### Requirement: Zoom-target framing consumes the per-beat overlay

`zoomTargets[beat.id]` SHALL also frame over the merged position map. Without this merge, a beat that uses `positionOverrides` to lift a node into the focal cluster's bounding box would zoom to the canonical (un-overridden) position and the moved node would render outside the viewport.

#### Scenario: Focal cluster contains an overridden node

- **WHEN** a beat carries `focalCluster: [A, B, C]` and `positionOverrides.B = {x: X, y: Y}`
- **THEN** `computed.zoomTargets[beat.id]` SHALL frame the cluster with B at `(X, Y)`, not at its canonical position
