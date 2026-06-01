## MODIFIED Requirements

### Requirement: Vignette C — Process optimisation under a time constraint

The system SHALL present a natural-language question about compressing the bolognese cooking time, then play the full optimisation arc per the prior round's structure (world-view opener with camera zoom, process-original, process-optimised, impact). This round tightens four specific behaviours:

#### Scenario: Camera zoom-from-world visible even when entering via cadence

- **WHEN** the presenter clicks vignette C in the sidebar while on another vignette
- **THEN** after cadence's two-leg cross-vignette transition completes (camera arrives at C's opener world-view camera), the zoom-target spring SHALL pause at world view for at least 500 ms before beginning the zoom-to-bolognese animation; the audience sees: cadence inbound → world-view pause (≥500ms) → camera zooms to bolognese cluster over ~1300ms

#### Scenario: Every step shows its own equipment + ingredient chips, even when nodes repeat across steps

- **WHEN** any process beat (process-original, process-optimised) of vignette C renders
- **THEN** each visible step has its own chip cluster below it; the eq-dutch-oven chip appears UNDER steps 1, 2, 3, 4, 5, and 7 (six instances of the same equipment node, one per step that uses it); the chip dedup that limits a node id to one instance per beat SHALL NOT apply

#### Scenario: Parallelised pasta is right-aligned with simmer

- **WHEN** the process-optimised beat renders the parallelised pasta in lane 1
- **THEN** the pasta box's right edge x EQUALS the simmer (lane-0) box's right edge x to within 2 px; visually the pasta sits in lane 1 above the simmer's right half, ending at the same point on the time axis

#### Scenario: Beat 4 has ONE shared time axis spanning the original duration

- **WHEN** the impact beat renders
- **THEN** there is exactly ONE time axis hairline + tick labels, positioned ABOVE the top (original) half; it spans 0 min to 158 min with ticks at every 30 min interval + a final tick at 158; the optimised (bottom) half SHALL NOT have its own axis

#### Scenario: Beat 4 uses one shared pxPerMin so optimised lane is visibly shorter

- **WHEN** the impact beat renders the two halves
- **THEN** both halves use the SAME pxPerMin (computed from the ORIGINAL's 158 min); the optimised half's right edge x is at approximately 31% of the canvas width relative to the original's full width — making the saving visually obvious; the optimised lane occupies a fraction of the canvas's horizontal extent

#### Scenario: Beat 4 chip clusters don't bridge the gap between halves

- **WHEN** the impact beat renders chips for both halves
- **THEN** there is at least 200 px of vertical clearance between the bottom of the top half's chip cluster and the top of the bottom half's lane; no chip from either half overlaps a node in the other half
