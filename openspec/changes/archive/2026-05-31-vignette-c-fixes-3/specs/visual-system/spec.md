## MODIFIED Requirements

### Requirement: Process composition pattern

For process-layout scenes, the canvas SHALL render variable-width step boxes (proportional to duration), ingredient + equipment nodes as chips below each step lane (per the prior round), time-axis hairline + mono ticks at the top, and restrained optimisation marks (parallelise, substitute, skip). Each step's chip cluster SHALL be independent — repeated node references across steps produce repeated chips, one per step.

#### Scenario: Per-step chip clusters, no dedup

- **WHEN** the process layout renders chips for ingredient + equipment
- **THEN** the renderer iterates over EVERY step's outgoing usesIngredient + usesEquipment edges and renders a chip for each, regardless of whether that node id has already been rendered under another step; the visual result is N copies of a shared equipment chip if N steps reference it

#### Scenario: Parallelised lane-1 step right-aligned to simmer

- **WHEN** a step renders in lane 1 with override `state: 'parallelise'` and a tStart that places its end-time at the lane-0 reference step's end-time
- **THEN** the lane-1 step's right-edge x EQUALS the reference lane-0 step's right-edge x (within 2 px tolerance); the step is NOT centred on its left-edge x via the cumulative lane-0 minute mapping

## ADDED Requirements

### Requirement: Split-screen before/after process comparison

For vignette C's impact beat, the canvas SHALL render two process compositions simultaneously on a SHARED time scale: original (top half, dimmed) extending across the canvas width, optimised (bottom half, full colour) extending proportionally less.

#### Scenario: Single shared time axis above the top half

- **WHEN** the impact beat renders
- **THEN** exactly one time-axis hairline + tick label row renders, positioned above the top half (y ~150); ticks emit at every 30-min interval from 0 to 150 plus a final tick at 158; the bottom half does NOT carry its own axis

#### Scenario: Shared pxPerMin across both halves

- **WHEN** the impact beat computes positions for both halves
- **THEN** both halves use the SAME pxPerMin value (computed from the original's 158 min); the optimised half is visibly shorter because its 48-min total at the same scale takes proportionally less horizontal space

#### Scenario: Vertical separation between halves ≥ 200 px

- **WHEN** the impact beat renders both halves with their chip clusters
- **THEN** the gap between the bottom of the top-half chip cluster (highest y of any chip) and the top of the bottom-half lane (lowest y of any step box) is at least 200 px; the audience can visually separate the two halves
