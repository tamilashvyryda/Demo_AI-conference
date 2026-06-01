## Context

vignette-c-fixes-2 was specced thoroughly but the agent's implementation took shortcuts the spec text didn't catch:

- `chipOwner` Map was a defensible-on-its-own decision (avoid visual clutter from repeated equipment chips) but it directly contradicted the spec scenario "Every step has at least one usesEquipment edge ... including in the full graph". The agent ticked task 8 ("dimming technique") instead of noticing this regression on chips.
- The zoom-target spring's 200 ms post-mount delay was tuned for cold mount. When cadence's 1200 ms two-leg transition is in flight, the 200 ms delay puts the zoom-target re-target right in the middle of leg2-in. The two springs fight; the world-view pause never materialises in the cadence-driven path.
- The lane-1 step position used `xForMinuteOnLane0(tStart=36)` which is the right BAR-LEFT but the wrong VISUAL alignment. Pasta and simmer share an end-time semantically; their visual right edges should coincide.
- The split-screen's `pxPerMin` was computed per-half so each half fills its allotted width. User's mental model: "ONE timeline, original takes the whole width, optimised takes a fraction". That requires ONE shared scale.

This round fixes all four with very explicit spec scenarios (including measurable assertions) and explicit verification tasks (DOM measurements, not just screenshots).

## Goals / Non-Goals

**Goals:**

- Every bolognese step shows its own equipment + ingredient chips below it, including the shared dutch-oven chip repeated under each of steps 1-5+7.
- Camera zoom-from-world visible when entering C via cadence (sidebar click from another vignette), not just cold load.
- Parallelised pasta box's right edge exactly aligns with simmer's right edge.
- Beat 4 has ONE time axis (above the top half), shared pxPerMin so optimised lane is visibly shorter, more Y separation between halves.

**Non-Goals:**

- Not changing universe content.
- Not changing the 4-beat structure.
- Not changing the dock cards or copy.
- Not changing dimming technique or vignette A/B/D/E behaviour.

## Decisions

**Chips per step: drop the `chipOwner` dedup.**

In `computeProcessBeatPositions`, the inner loop currently does:
```js
const chipIds = [...ingredients, ...equipment]
  .filter((id) => visibleSet.has(id) && !chipOwner.has(id));
```

Change to:
```js
const chipIds = [...ingredients, ...equipment].filter((id) => visibleSet.has(id));
```

Each step gets its own packed chip cluster. The same node id (e.g. eq-dutch-oven) gets placed multiple times in `beatPos` keyed by `${stepId}:${nodeId}` — OR positioned per step with the same key but ONLY visible per step via per-render duplication.

Implementation choice: position keys must be unique. Use a synthetic key per step: `eq-dutch-oven::step-bol-1`, `eq-dutch-oven::step-bol-2`, etc. The renderer can split synthetic keys back to base node id for label lookup. New `beatPositions[beat.id][syntheticKey]` populated with the chip's position; renderer iterates and renders each.

Alternative: extend the Beat data with `chipInstances: { stepId: string; nodeId: string; position }[]` array per beat. Simpler than synthetic keys; clearer at render time.

Going with the array approach: new field `SceneComputed.chipInstances?: Record<beatId, { stepId; nodeId; x; y }[]>`. Renderer iterates and renders one chip per instance, looking up label from `nodesById.get(nodeId).labelKey`. Edges connect to the step (not to a phantom node).

**Zoom-target spring: gate on transitionState idle + extend pre-zoom pause.**

In Canvas.tsx zoom-target effect:
```ts
useEffect(() => {
  if (!zoomTargetVB) return;
  if (manualCamera) return;
  if (transitionState !== 'idle') return;   // <-- new
  const id = window.setTimeout(() => { ... }, 600);   // <-- 200 → 600
  return () => window.clearTimeout(id);
}, [scene.id, beat.id, zoomTargetVB, !!manualCamera, transitionState]);
```

The `transitionState` is part of the cadence machinery; needs to be exposed from `useSceneState`. If not currently exposed, add it.

With this change: cadence completes at t=1200ms → state goes to idle → useEffect re-fires → 600ms pause → zoom-target spring starts at t=1800ms → spring duration 1300ms → arrives at bolognese at t=3100ms. Total time-to-bolognese ~3 seconds. Slightly longer than before but the world-view pause is now unambiguously visible.

**Pasta right-aligned with simmer.**

New helper in `layout-scenes.mjs`:
```js
function xForRightAlignedLane1(simmerStep, pastaStep, pxPerMin, simmerPos) {
  const pastaWidth = PROC.stepMinW + pastaStep.duration * pxPerMin;
  const simmerRightEdgeX = simmerPos.x + simmerPos.w / 2;
  return simmerRightEdgeX - pastaWidth / 2;
}
```

In `computeProcessBeatPositions`, when a step's override has `state: 'parallelise'` AND `tStart` set (indicating intent to right-align with the simmer), use this helper instead of `xForMinuteOnLane0`.

Identify the "simmer reference step" automatically: it's the lane-0 step whose tStart..tStart+duration range contains the parallelised step's tStart+duration. Or simpler: use the lane-0 step with `state: 'substitute'` (the substituted step IS the reference).

**Beat 4 unified time axis + shared pxPerMin.**

In `computeProcessSplitScreen`:
- Compute pxPerMin ONCE from the ORIGINAL total duration (158 min).
- Apply the same pxPerMin to both halves.
- Optimised half's right edge x = xStart + 48 * pxPerMin (its actual visible extent ≈ 31% of original's width).
- Top half laneY: 270 (was 290; minor shift to make room for axis above).
- Bottom half laneY: 810 (was 760; ~50 px lower to create more clearance from top half's chips).
- Top half chip cluster goes BELOW the top lane (y ~370-470).
- Bottom half chip cluster goes BELOW the bottom lane (y ~880-980, may need to suppress some for canvas fit).
- Time axis: ONE axis ABOVE the top half (y ~150). Spans 0 to 158 min with ticks at every 30 + a final tick at 158. The optimised half doesn't get its own axis.

If chips overflow bottom of canvas, place bottom-half chips ABOVE the bottom lane (between the two halves). Trade-off: chips between halves require an additional Y gap between top-half chips and bottom-half chips. Probably fine if the lanes are spaced 540px apart vertically (top lane at 270, bottom at 810, lane 0 of bottom would be at 810; chips above bottom lane at ~700, below top lane chips at ~470 → 230 px clearance).

Actually simpler if we keep chips BELOW each lane:
- Top lane 270 → top chips at 370-470
- Bottom lane 810 → bottom chips at 870-970 (just barely fits canvas height 980)

That works. Just shift bottom lane down further.

## Risks / Trade-offs

[**Chips-per-step explodes the chip count visually**] → bolognese has 7 steps; total chips = ~3 ing + 1 eq per step = ~28 chips for the full process view. Dense but readable at projection scale. Reverting to dedup if needed is one line.

[**Zoom-target delay 200→600 makes the camera reveal slower**] → acceptable; the world-view pause is the storytelling beat. If too slow, can drop to 400ms.

[**Right-aligned pasta might overlap the simmer's right portion if pasta extends further left than expected**] → expected: pasta width = 80 + 12*pxPerMin. With pxPerMin~15 (optimised half's scale), pasta width = 260. Simmer width = 80 + 25*15 = 455. Pasta (260) fits within simmer's right-half (455/2 = 227). Pasta starts at simmer-endX - 260 = simmer-startX + 195. Within simmer's 0-455 range. So pasta visually sits in lane 1 above the right half of simmer.

[**Beat 4 shared pxPerMin makes optimised half look "compact"**] → that's the point. The compact optimised lane next to the long original IS the visual proof of the saving.

[**More Y separation between halves might push bottom chips off-canvas**] → addressed in decisions above; bottom lane at 810 + chips at 870-970 fits canvas (980).
