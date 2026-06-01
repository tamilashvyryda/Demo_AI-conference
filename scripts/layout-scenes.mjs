#!/usr/bin/env node
/**
 * layout-scenes.mjs — populate each scene's `computed` block.
 *
 * Reads `intent`, `src/data/universe.json`, `src/scenes/world.json`.
 * Writes positions/sizes/camera back into scene file's `computed` block.
 * Preserves `overrides`. Re-runnable.
 *
 *   node scripts/layout-scenes.mjs                 # all scenes
 *   node scripts/layout-scenes.mjs scene-a.json    # one scene
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const CANVAS = { w: 1700, h: 980 };

const NATURAL_BBOX = {
  Recipe:       { w: 200, h: 56 },
  Step:         { w: 92,  h: 22 },     // world-view phrase pill (renderer uses small badge form)
  Ingredient:   { w: 96,  h: 28 },
  Equipment:    { w: 116, h: 28 },
  DietaryRule:  { w: 116, h: 32 },
  Source:       { w: 88,  h: 26 },
  Calendar:     { w: 140, h: 60 },
  Pantry:       { w: 140, h: 60 },
  ShoppingList: { w: 140, h: 60 },
  Budget:       { w: 140, h: 60 },
  // Ontology layer (review-2-ontology):
  Process:      { w: 200, h: 56 },
  ProcessStep:  { w: 160, h: 44 },
  Class:        { w: 140, h: 40 },
  Tool:         { w: 140, h: 56 },
  Substitution: { w: 120, h: 32 },
};

// process layout constants. Step boxes have VARIABLE widths proportional to
// duration: `stepMinW + duration * pxPerMin`. The 60-min simmer dominates the
// canvas horizontally so the duration story reads at projection scale; short
// steps stay at the minimum-width floor (still readable). Single lane (laneY)
// by default; a step's `lane === 1` puts it in the lane above (laneY -
// laneGap) for parallelisation marks. Ingredient + equipment nodes are placed
// as separate graph nodes on a "labels lane" below the step lane, connected
// by near-vertical edges (vignette-c-fixes reverts the chips-inside-box
// approach which couldn't fit short-duration boxes).
const PROC = {
  laneY: 540,
  laneGap: 200,           // distance between lane 0 and lane 1 (vertical)
  xStart: 90,
  xEnd: 1540,             // right edge available to the process composition (canvas.w - margin)
  stepMinW: 80,
  pxPerMinFallback: 5,    // legacy fallback for non-recipe process layouts; per-recipe `pxPerMin` is computed dynamically — see computePxPerMin().
  pxPerMinMin: 2,         // clamp range for the dynamic scale
  pxPerMinMax: 20,
  stepBoxH: 120,          // 2-line body fits comfortably; was 160 with inside-box chips
  stepGap: 28,
  recipeY: 80,
  recipeW: 240,
  recipeH: 60,
  // labels lane = chips for ingredient + equipment per step, positioned below
  // the main lane. labelsLaneOffsetY sets the gap from the step's bottom edge
  // to the top of the chip cluster; clear enough that step → chip edges go
  // nearly straight down without grazing other step boxes.
  labelsLaneOffsetY: 90,  // y of chip cluster top = laneY + stepBoxH/2 + offset
  chipW: 84,              // ingredient + equipment chip default width
  chipH: 26,
  chipColGap: 8,          // horizontal gap between chips in a row
  chipRowGap: 16,         // vertical gap between chip rows when a step has many
  // time-axis tick alignment uses cursor + box-half offsets; rendering of the
  // axis itself happens in Canvas.tsx
};

/**
 * Compute the pixels-per-minute scale for a process layout from the recipe's
 * total duration. Formula: pxPerMin = (xEnd - xStart - (stepCount-1)*stepGap -
 * stepCount*stepMinW) / totalDuration. Clamped to [pxPerMinMin, pxPerMinMax]
 * so very short (~10 min) or very long (158 min) recipes still render at a
 * readable scale.
 *
 * The lane-0 step row drives the scale (parallel-lane steps overlap their
 * lane-0 counterparts horizontally and don't extend the right edge further).
 */
// Split-screen half-canvas Y anchors (vignette C impact beat). The two halves
// share ONE time axis (positioned ABOVE the top half at axisY=150). Bottom
// half pushed further down to give chip clusters of both halves ≥200 px
// vertical clearance so they never bridge across.
//
// Vertical budget (canvas h=980):
//   axis at y=150
//   top lane at y=270  (top lane top edge ~210, bottom ~330)
//   top half chips at y~370..470 (3 rows max)
//   gap ~280 px
//   bottom lane at y=810 (top edge ~750, bottom ~870)
//   bottom half chips at y~870..970
const SPLIT_TOP = { laneY: 270, laneGap: 200, axisY: 150 };
// Bottom-half lane-1 (parallelised pasta) sits ABOVE the lane-0 row by
// `laneGap` px. Bumped to 250 (was 200) so the lane-1 box's bottom edge
// (pasta y=560 + 60 = 620) clears the highest top-row chip in the lane-0
// chip cluster (y≈647 - chipH/2 = 634). With laneGap=250: pasta center
// y=560, bottom 620 < 634, no overlap.
// Bottom-half lane-1 (parallelised pasta) sits ABOVE the lane-0 row by
// `laneGap` px. Bumped to 280 (was 200) so the lane-1 box's bottom edge
// (pasta y=530 + h=60 = 590, with NODE_PAD=12 → padded bbox 602) clears the
// top of the lane-0 eq-pressure chip cluster (y=647 - chipH/2=13 - NODE_PAD
// =622). 602 < 622, geometry safe.
const SPLIT_BOTTOM = { laneY: 810, laneGap: 280, axisY: 150 };
// Floor of the bottom-half lane (used by camera framing to keep it in view).
const BOTTOM_LANE_FLOOR_Y = SPLIT_BOTTOM.laneY + PROC.stepBoxH / 2 + 120;

// Split-screen step floor + gap: matched to PROC defaults to keep step boxes
// readable. The optimised half's right edge lands at ~half the original's
// width; the "visibly compressed" story comes from the shared pxPerMin
// scale (48 vs 158 minutes of duration = 30% of the duration extent).
const SPLIT_STEP_MIN_W = PROC.stepMinW;
const SPLIT_STEP_GAP = PROC.stepGap;

function computePxPerMin(totalDuration, stepCount) {
  if (!totalDuration || totalDuration <= 0) return PROC.pxPerMinFallback;
  const safeStepCount = Math.max(1, stepCount);
  const available = PROC.xEnd - PROC.xStart - (safeStepCount - 1) * PROC.stepGap - safeStepCount * PROC.stepMinW;
  const raw = available / totalDuration;
  return Math.max(PROC.pxPerMinMin, Math.min(PROC.pxPerMinMax, raw));
}

/**
 * Pick the pxPerMin for a layout pass. Walks lane-0 steps (lane 0 drives the
 * critical-path / right-edge of the composition), summing effective durations
 * (skip → 0, override.duration wins). Lane-1 steps don't extend the right
 * edge so they're excluded from the divisor.
 */
function pxPerMinForLayout(stepNodes, overrides) {
  const lane0Steps = stepNodes.filter((s) => {
    const o = overrides?.[s.id];
    const lane = o?.lane ?? s.lane ?? 0;
    if (o?.state === 'skip') return false;
    return lane === 0;
  });
  const total = lane0Steps.reduce((acc, s) => {
    const o = overrides?.[s.id];
    return acc + (o?.duration ?? s.duration ?? 0);
  }, 0);
  return computePxPerMin(total, Math.max(1, lane0Steps.length));
}

/**
 * Split-screen pxPerMin: same as pxPerMinForLayout but uses the smaller
 * SPLIT_STEP_MIN_W floor so the optimised lane reads as proportionally
 * compressed against the original on the shared timeline.
 */
function pxPerMinForSplitLayout(stepNodes, overrides) {
  const lane0Steps = stepNodes.filter((s) => {
    const o = overrides?.[s.id];
    const lane = o?.lane ?? s.lane ?? 0;
    if (o?.state === 'skip') return false;
    return lane === 0;
  });
  const total = lane0Steps.reduce((acc, s) => {
    const o = overrides?.[s.id];
    return acc + (o?.duration ?? s.duration ?? 0);
  }, 0);
  const safeStepCount = Math.max(1, lane0Steps.length);
  const available = PROC.xEnd - PROC.xStart - (safeStepCount - 1) * SPLIT_STEP_GAP - safeStepCount * SPLIT_STEP_MIN_W;
  const raw = total > 0 ? available / total : PROC.pxPerMinFallback;
  return Math.max(PROC.pxPerMinMin, Math.min(PROC.pxPerMinMax, raw));
}

/**
 * Compute the canvas-x position corresponding to a given minute-of-process
 * on the lane-0 timeline. Walks the (already sorted by tStart) lane-0 step
 * list cumulatively, mapping minutes to pixels through each step's width.
 * Used to position parallelised lane-1 steps so they horizontally overlap
 * the lane-0 step(s) they run alongside.
 *
 * `lane0Steps` are the effective lane-0 records ({ duration, tStart, ... }),
 * already filtered/ordered. `pxPerMin` is the layout pass's per-recipe scale.
 */
/**
 * Position a parallelised lane-1 step so its RIGHT edge coincides with the
 * reference lane-0 step's right edge. Used for vignette C's pasta+simmer
 * pairing: pasta runs DURING simmer's last 12 min so the two end at the same
 * point on the time axis. Returns the lane-1 step's CENTRE-x.
 */
function xForRightAlignedLane1(refStepPos, pastaDuration, pxPerMin) {
  const pastaWidth = PROC.stepMinW + pastaDuration * pxPerMin;
  const refRightEdgeX = refStepPos.x + refStepPos.w / 2;
  return refRightEdgeX - pastaWidth / 2;
}

function xForMinuteOnLane0(lane0Steps, minute, pxPerMin) {
  let cursor = PROC.xStart;
  let minuteAcc = 0;
  for (const s of lane0Steps) {
    const dur = s.duration ?? 0;
    const w = PROC.stepMinW + dur * pxPerMin;
    if (minute <= minuteAcc + dur) {
      // Interpolate within this step's minute range.
      const t = (minute - minuteAcc) / Math.max(0.001, dur);
      return cursor + w * t;
    }
    cursor += w + PROC.stepGap;
    minuteAcc += dur;
  }
  // Past the end: pin to the right edge.
  return cursor - PROC.stepGap;
}

const sceneArg = process.argv[2];

const universe = readJson(path.join(projectRoot, 'src/data/universe.json'));
const world = readJson(path.join(projectRoot, 'src/scenes/world.json'));
const nodesById = new Map(universe.nodes.map((n) => [n.id, n]));
const universeEdges = universe.edges;

const scenesDir = path.join(projectRoot, 'src/scenes');
const sceneFiles = fs
  .readdirSync(scenesDir)
  .filter((f) => f.startsWith('scene-') && f.endsWith('.json'))
  .filter((f) => !sceneArg || f === sceneArg)
  .sort();

if (sceneFiles.length === 0) {
  console.error('no scene files matched');
  process.exit(1);
}

for (const file of sceneFiles) {
  const fullPath = path.join(scenesDir, file);
  const scene = readJson(fullPath);
  const computed = computeScene(scene);
  scene.computed = computed;
  fs.writeFileSync(fullPath, JSON.stringify(scene, null, 2) + '\n');
  const beatCount = Object.keys(computed.cameras ?? {}).length;
  console.log(
    `wrote ${file}  (${Object.keys(computed.positions).length} positions, ${beatCount} per-beat cameras)`,
  );
}

function computeScene(scene) {
  const kind = scene.intent.layout.kind;
  const padding = scene.intent.focalPadding ?? 80;

  // Collect every node referenced across the scene: intent + every beat.
  const allVisible = new Set();
  for (const id of scene.intent.visibleNodes ?? []) allVisible.add(id);
  for (const b of scene.beats ?? []) {
    for (const id of b.visibleNodes ?? []) allVisible.add(id);
  }

  let positions;
  // beatPositions: per-beat position overlays (used by process scenes whose
  // beats override step duration / lane — width/x must recompute per beat).
  let beatPositions = null;
  // timeAxis: per-beat tick positions for the process time-axis hairline.
  let timeAxis = null;
  // chipInstances: per-beat per-step chip placements (repeat-allowed). One
  // entry per (step, chip-node) reference; multiple steps sharing a chip
  // produce multiple instances. Replaces the old chipOwner-dedup approach.
  let chipInstances = null;
  // splitScreen: per-beat top/bottom half-canvas layouts for before/after
  // process comparisons (vignette C impact beat).
  let splitScreen = null;
  let splitScreenAxes = null;
  if (kind === 'organic') {
    positions = computeOrganic(allVisible);
  } else if (kind === 'process') {
    const processOut = computeProcess(scene, allVisible);
    positions = processOut.positions;
    const beatOut = computeProcessBeatPositions(scene, allVisible);
    beatPositions = beatOut.beatPositions;
    chipInstances = { default: processOut.chipInstances, ...beatOut.chipInstances };
    timeAxis = computeProcessTimeAxis(scene, allVisible, beatPositions);
    const split = computeProcessSplitScreen(scene, allVisible);
    if (split) {
      splitScreen = split.positions;
      splitScreenAxes = split.axes;
      // Merge split-screen bottom-half chip instances under each beat key.
      for (const [bid, insts] of Object.entries(split.chipInstances)) {
        chipInstances[bid] = insts;
      }
    }
  } else if (kind === 'radial') {
    positions = computeRadial(scene, allVisible);
  } else {
    throw new Error(`unknown layout kind: ${kind}`);
  }

  // default camera = intent.visibleNodes' bbox + padding. For process scenes,
  // include chip positions (ingredient/equipment placed on the labels lane
  // beneath the steps) so the camera frames the full process composition,
  // and a synthetic anchor at the time-axis Y so the axis + tick labels
  // stay in view above the step row.
  const defaultFramedIds = [...(scene.intent.visibleNodes ?? [])].filter((id) => positions[id]);
  const cameraFramingPositions = { ...positions };
  if (kind === 'process') {
    for (const id of Object.keys(positions)) {
      if (defaultFramedIds.includes(id)) continue;
      const n = nodesById.get(id);
      if (!n) continue;
      if (n.type === 'Ingredient' || n.type === 'Equipment') {
        defaultFramedIds.push(id);
      }
    }
    if (timeAxis?.default) {
      cameraFramingPositions.__axisAnchor = {
        x: PROC.xStart + 60,
        y: timeAxis.default.axisY - 32,
        w: 60,
        h: 60,
      };
      defaultFramedIds.push('__axisAnchor');
    }
  }
  const defaultCam = cameraFor(defaultFramedIds, cameraFramingPositions, padding);

  // Map of "which beat's visible-set is a source-card cluster"
  // → centroid of the extractedFrom-linked subset, used both for the
  // source-card render position and for camera framing.
  const sourceCardPositions = {};
  // Per-beat-per-source map for multi-source ingest beats (vignette A beats
  // 3 + 4). Each entry is a record of sourceId → centroid in canvas space.
  const sourceCardPositionsMulti = {};

  // Apply Beat.positionOverrides into beatPositions BEFORE the per-beat
  // cameras + zoomTargets pass so both reflect the moved nodes. Per-beat
  // overrides are authored in the scene file's beat blocks (survive
  // `npm run layout:scenes`); the layout pass treats them as authoritative
  // for that beat's render coords.
  for (const b of scene.beats ?? []) {
    if (!b.positionOverrides) continue;
    if (!beatPositions) beatPositions = {};
    if (!beatPositions[b.id]) beatPositions[b.id] = {};
    for (const [id, ovr] of Object.entries(b.positionOverrides)) {
      const n = nodesById.get(id);
      const bbox = NATURAL_BBOX[n?.type] ?? { w: 120, h: 40 };
      beatPositions[b.id][id] = {
        x: ovr.x,
        y: ovr.y,
        w: ovr.w ?? bbox.w,
        h: ovr.h ?? bbox.h,
      };
    }
  }

  // per-beat cameras for beats that override visibleNodes or carry a sourceCard
  const cameras = { default: defaultCam };
  for (const b of scene.beats ?? []) {
    // Split-screen impact beat: frame the full canvas extent so both halves
    // are visible. The camera spans from x=0 to the wider of (top.endX,
    // bottom.endX) + padding, and y from the top axis to the bottom-half
    // bottom edge.
    if (kind === 'process' && b.splitScreen && splitScreen?.[b.id]) {
      const halves = splitScreen[b.id];
      const allKeys = [...Object.keys(halves.top), ...Object.keys(halves.bottom)];
      const framing = { ...halves.top, ...halves.bottom };
      // Add axis anchor + bottom-floor anchor so the shared top axis and the
      // floor of the lower half stay in view. With a single shared axis
      // there's no bottom-axis to anchor anymore.
      const ax = splitScreenAxes?.[b.id];
      if (ax) {
        framing.__topAxisAnchor = {
          x: PROC.xStart + 60,
          y: ax.top.axisY - 36,
          w: 60,
          h: 60,
        };
        framing.__bottomFloor = {
          x: PROC.xStart + 60,
          y: BOTTOM_LANE_FLOOR_Y,
          w: 60,
          h: 40,
        };
        allKeys.push('__topAxisAnchor', '__bottomFloor');
      }
      // Also include split-screen bottom-half chip instances in the framing
      // so the camera reserves vertical room for them (they extend below the
      // bottom lane).
      const chipInst = chipInstances?.[b.id] ?? [];
      for (let i = 0; i < chipInst.length; i++) {
        const inst = chipInst[i];
        const key = `__chip_${i}`;
        framing[key] = { x: inst.x, y: inst.y, w: inst.w, h: inst.h };
        allKeys.push(key);
      }
      cameras[b.id] = cameraFor(allKeys.filter((id) => framing[id]), framing, Math.max(40, padding));
      continue;
    }
    // Process beats with step overrides may shift the right edge — recompute
    // a camera that frames the (overridden) lane extent INCLUDING the labels
    // lane (chip nodes below the step row). The `impact-shown` beat ALSO
    // renders the original-vs-compressed dual time labels, so the camera
    // must include the original axis endX too.
    if (kind === 'process' && b.stepOverrides && (b.visibleNodes === null || b.visibleNodes === undefined)) {
      const merged = { ...positions, ...(beatPositions?.[b.id] ?? {}) };
      const intentIds = scene.intent.visibleNodes ?? [];
      // Include chip positions (ingredient + equipment) so the labels lane
      // stays in view. Any position outside the canonical step lane (y >
      // PROC.laneY + 60) is a chip in process layout.
      const chipIds = Object.keys(merged).filter((id) => {
        if (intentIds.includes(id)) return false;
        const p = merged[id];
        if (!p) return false;
        const n = nodesById.get(id);
        if (!n) return false;
        return n.type === 'Ingredient' || n.type === 'Equipment';
      });
      const beatAxis = timeAxis?.[b.id] ?? timeAxis?.default;
      const framing = { ...merged };
      const framedIds = [...intentIds, ...chipIds].filter((id) => framing[id]);
      if (beatAxis) {
        framing.__axisAnchor = {
          x: PROC.xStart + 60,
          y: beatAxis.axisY - 32,
          w: 60,
          h: 60,
        };
        framedIds.push('__axisAnchor');
      }
      const cam = cameraFor(framedIds, framing, padding);
      // If this is the dual-label reveal, widen the right edge so the
      // "original X min" label (at the original axis endX) stays in view.
      if (b.id === 'impact' && timeAxis?.default) {
        const [vx, vy, vw, vh] = cam.viewBox.split(/\s+/).map(Number);
        const requiredRight = timeAxis.default.endX + 240; // room for the label text
        const currentRight = vx + vw;
        const widenedRight = Math.max(currentRight, requiredRight);
        cam.viewBox = `${vx} ${vy} ${Math.round(widenedRight - vx)} ${vh}`;
      }
      cameras[b.id] = cam;
      continue;
    }
    if (b.sourceCard) {
      const sourceId = b.sourceCard.sourceId;
      const visIds = (b.visibleNodes === null || b.visibleNodes === undefined)
        ? (scene.intent.visibleNodes ?? [])
        : b.visibleNodes;
      const centroid = clusterCentroidFor(sourceId, visIds, positions);
      sourceCardPositions[b.id] = centroid;
      cameras[b.id] = panCamera(centroid);
      continue;
    }
    if (b.sourceCards && b.sourceCards.length > 0) {
      // Multi-source show beat (vignette A `mixed-show`, `labels-show`). Each
      // card sits at its source node's world-view centroid (the extractedFrom-
      // neighbour centroid baked into `world.positions[sourceId]` by
      // layout-world.mjs). Cards do NOT line up in a horizontal row — they
      // land in their natural cluster regions so the visual hands off cleanly
      // to the small source node that takes the card's place in the
      // subsequent extract beat. Card scale is set in the renderer (0.55 for
      // ≥4 cards, 0.7 for 2–3). Camera fits the bounding box of the per-source
      // positions + padding so all cards stay on screen.
      const perBeat = {};
      const scale = b.sourceCards.length >= 4 ? 0.55 : 0.7;
      const cardW = 560 * scale;
      const cardH = 360 * scale;
      for (const sc of b.sourceCards) {
        const wp =
          world.positions[sc.sourceId] ?? {
            x: CANVAS.w / 2,
            y: CANVAS.h / 2,
          };
        perBeat[sc.sourceId] = { x: Math.round(wp.x), y: Math.round(wp.y) };
      }
      sourceCardPositionsMulti[b.id] = perBeat;
      // Camera = bounding box of all card rectangles + padding.
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
      for (const pos of Object.values(perBeat)) {
        minX = Math.min(minX, pos.x - cardW / 2);
        maxX = Math.max(maxX, pos.x + cardW / 2);
        minY = Math.min(minY, pos.y - cardH / 2 - 40);
        maxY = Math.max(maxY, pos.y + cardH / 2 + 40);
      }
      if (isFinite(minX)) {
        const cx = padding;
        minX -= cx;
        maxX += cx;
        minY -= cx;
        maxY += cx;
        cameras[b.id] = {
          viewBox: `${Math.round(minX)} ${Math.round(minY)} ${Math.round(maxX - minX)} ${Math.round(maxY - minY)}`,
        };
      } else {
        cameras[b.id] = { viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}` };
      }
      continue;
    }
    if (b.visibleNodes && b.visibleNodes.length > 0) {
      // worldView beats in a process scene: frame at WORLD positions, not the
      // process layout positions (which jam everything into a column).
      if (kind === 'process' && b.worldView && beatPositions?.[b.id]) {
        const worldOverlay = beatPositions[b.id];
        cameras[b.id] = cameraFor(
          b.visibleNodes.filter((id) => worldOverlay[id]),
          worldOverlay,
          padding,
        );
      } else if (kind === 'process') {
        // Process beat with explicit visibleNodes: frame those + the time
        // axis anchor so the axis stays in view above the lane. For impact
        // beats also include the per-beat overlay (e.g. chips at the
        // post-substitute positions) so the framing matches what renders.
        const framing = { ...positions, ...(beatPositions?.[b.id] ?? {}) };
        const framedIds = b.visibleNodes.filter((id) => framing[id]);
        // Include chip instances (per-step repeats) so the camera reserves
        // room for the labels lane. With the chip-instance refactor, chips
        // live in `chipInstances` (NOT in `positions` / `beatPositions`), so
        // we have to inject their synthetic positions into the framing map.
        const beatChips = chipInstances?.[b.id] ?? chipInstances?.default ?? [];
        for (let i = 0; i < beatChips.length; i++) {
          const inst = beatChips[i];
          const key = `__chip_${b.id}_${i}`;
          framing[key] = { x: inst.x, y: inst.y, w: inst.w, h: inst.h };
          framedIds.push(key);
        }
        const beatAxis = timeAxis?.[b.id] ?? timeAxis?.default;
        if (beatAxis) {
          framing.__axisAnchor = {
            x: PROC.xStart + 60,
            y: beatAxis.axisY - 32,
            w: 60,
            h: 60,
          };
          framedIds.push('__axisAnchor');
        }
        const cam = cameraFor(framedIds, framing, padding);
        // Impact beat dual-label widening: original axis ends to the right
        // of the compressed axis; the label text needs ~240px more.
        if (b.id === 'impact' && timeAxis?.default) {
          const [vx, vy, vw, vh] = cam.viewBox.split(/\s+/).map(Number);
          const requiredRight = timeAxis.default.endX + 240;
          const widenedRight = Math.max(vx + vw, requiredRight);
          cam.viewBox = `${vx} ${vy} ${Math.round(widenedRight - vx)} ${vh}`;
        }
        cameras[b.id] = cam;
      } else {
        // Organic beats: merge per-beat overlay (incl. positionOverrides)
        // into the framing source so the camera matches the rendered layout.
        const framing = { ...positions, ...(beatPositions?.[b.id] ?? {}) };
        cameras[b.id] = cameraFor(
          b.visibleNodes.filter((id) => framing[id]),
          framing,
          padding,
        );
      }
    } else if (b.visibleNodes === null || b.visibleNodes === undefined) {
      // null/absent means "use intent default" — covered by default
    } else if (b.visibleNodes.length === 0) {
      // empty array (e.g. scene-a cold open): camera centred, viewBox = canvas
      cameras[b.id] = { viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}` };
    }
  }

  // Per-beat zoomTarget: when a beat carries `focalCluster`, derive a target
  // viewBox that frames that cluster (used by the renderer as the destination
  // of a spring animation concurrent with prompt typing). For worldView
  // beats we frame the focal cluster in WORLD positions (matches the beat's
  // static camera coordinate system); for process-layout beats we use the
  // process positions.
  const zoomTargets = {};
  for (const b of scene.beats ?? []) {
    if (!b.focalCluster || b.focalCluster.length === 0) continue;
    const sourceMap = b.worldView ? world.positions : positions;
    const overlay = beatPositions?.[b.id] ?? {};
    const focalPositions = {};
    for (const id of b.focalCluster) {
      // Per-beat overlay (incl. positionOverrides above) wins over canonical.
      const wp = overlay[id] ?? sourceMap[id];
      if (!wp) continue;
      const n = nodesById.get(id);
      const bbox = NATURAL_BBOX[n?.type] ?? { w: 120, h: 40 };
      focalPositions[id] = { x: wp.x, y: wp.y, w: wp.w ?? bbox.w, h: wp.h ?? bbox.h };
    }
    const focalIds = Object.keys(focalPositions);
    if (focalIds.length > 0) {
      // Tighter padding for the zoom destination so the bolognese cluster
      // reads as the focal subject after the dive.
      zoomTargets[b.id] = cameraFor(focalIds, focalPositions, Math.max(60, padding));
    }
  }

  // Default rule: when a beat carries a zoomTarget AND has no explicit
  // static camera entry from the loop above, set its static camera EQUAL
  // to the zoom target. This avoids the "intermediate framing" where the
  // runtime drops the camera at a wider default for ~600ms before zooming
  // — the cadence leg2-in just lands on the zoom destination directly.
  // Beats that explicitly want a wider opening framing keep their hand-
  // authored camera; this only fills in the otherwise-default fallback.
  for (const bid of Object.keys(zoomTargets)) {
    if (!cameras[bid]) {
      cameras[bid] = zoomTargets[bid];
    }
  }

  // Per-beat nodeZoomTransitions: for each beat with worldView=true AND
  // a zoomTarget, precompute (from, to) deltas for nodes visible in BOTH
  // that beat AND the NEXT beat. The runtime interpolates these in
  // lockstep with the camera spring (per layout-discipline §Zoom-from-
  // worldview node interpolation is precomputed).
  //
  // - from*: canonical world position from world.json + NATURAL_BBOX.
  // - to*:   next beat's resolved position (computed.positions +
  //          scene.overrides.positions + computed.beatPositions[nextBeatId]).
  //          Overrides apply for non-worldView destinations per the
  //          world-view-canonical rule (overrides ignored at worldView
  //          beats; allowed everywhere else).
  const nodeZoomTransitions = {};
  for (let i = 0; i < (scene.beats?.length ?? 0); i++) {
    const b = scene.beats[i];
    if (!b.worldView) continue;
    if (!zoomTargets[b.id]) continue;
    // Per Beat.noNodeRearrange: presenter wants the camera to zoom but
    // nodes to stay at canonical positions for this beat. Skip the
    // (canonical → next-beat) interpolation entirely.
    if (b.noNodeRearrange) continue;
    const next = scene.beats[i + 1];
    if (!next) continue;
    const fromMap = world.positions;
    // Build a position lookup for the NEXT beat the same way resolveFrame would.
    const nextOverlay = beatPositions?.[next.id] ?? {};
    const overridesPos = next.worldView
      ? {}
      : (scene.overrides?.positions ?? {});
    function nextPosOf(id) {
      // Same merge order as resolveFrame's non-worldView path:
      //   base (computed.positions) + overrides + beatOverlay.
      const base = positions[id];
      const ovr = overridesPos[id];
      const olv = nextOverlay[id];
      if (!base && !olv) return null;
      const merged = { ...(base ?? {}), ...(ovr ?? {}), ...(olv ?? {}) };
      return merged;
    }
    // Both beats visible? Use beat.visibleNodes (or scene.intent.visibleNodes).
    const bVis = new Set(b.visibleNodes ?? scene.intent.visibleNodes ?? []);
    const nVis = new Set(next.visibleNodes ?? scene.intent.visibleNodes ?? []);
    const transitions = {};
    for (const id of bVis) {
      if (!nVis.has(id)) continue;
      const fp = fromMap[id];
      const tp = nextPosOf(id);
      if (!fp || !tp) continue;
      const n = nodesById.get(id);
      const bbox = NATURAL_BBOX[n?.type] ?? { w: 120, h: 40 };
      transitions[id] = {
        fromX: fp.x,
        fromY: fp.y,
        toX: tp.x,
        toY: tp.y,
        fromW: bbox.w,
        fromH: bbox.h,
        toW: tp.w ?? bbox.w,
        toH: tp.h ?? bbox.h,
      };
    }
    if (Object.keys(transitions).length > 0) {
      nodeZoomTransitions[b.id] = transitions;
    }
  }

  const out = { positions, cameras };
  if (Object.keys(sourceCardPositions).length > 0) {
    out.sourceCardPositions = sourceCardPositions;
  }
  if (Object.keys(sourceCardPositionsMulti).length > 0) {
    out.sourceCardPositionsMulti = sourceCardPositionsMulti;
  }
  if (beatPositions && Object.keys(beatPositions).length > 0) {
    out.beatPositions = beatPositions;
  }
  if (timeAxis) {
    out.timeAxis = timeAxis;
  }
  if (Object.keys(zoomTargets).length > 0) {
    out.zoomTargets = zoomTargets;
  }
  if (Object.keys(nodeZoomTransitions).length > 0) {
    out.nodeZoomTransitions = nodeZoomTransitions;
  }
  if (splitScreen && Object.keys(splitScreen).length > 0) {
    out.splitScreen = splitScreen;
  }
  if (splitScreenAxes && Object.keys(splitScreenAxes).length > 0) {
    out.splitScreenAxes = splitScreenAxes;
  }
  if (chipInstances) {
    // Drop empty entries so the serialised JSON stays terse.
    const trimmed = {};
    for (const [k, v] of Object.entries(chipInstances)) {
      if (v && v.length > 0) trimmed[k] = v;
    }
    if (Object.keys(trimmed).length > 0) {
      out.chipInstances = trimmed;
    }
  }
  return out;
}

/**
 * For process scenes, recompute step positions per beat when the beat carries
 * `stepOverrides` (per-step duration/lane edits). Returns a map of
 * { [beatId]: { [stepId]: Position } } that the resolver layers on top of
 * `computed.positions` when that beat is active.
 */
function computeProcessBeatPositions(scene, allVisible) {
  /** @type {Record<string, Record<string, any>>} */
  const beatPositions = {};
  /** @type {Record<string, Array<{stepId:string, nodeId:string, x:number, y:number, w:number, h:number}>>} */
  const chipInstances = {};
  const stepNodes = [...allVisible]
    .map((id) => nodesById.get(id))
    .filter((n) => n?.type === 'Step');
  if (stepNodes.length === 0) return { beatPositions, chipInstances };

  // World-view beats in a process scene: override every visible node's
  // position with its world-layout position so the world-opener (and any
  // other worldView-flagged beat) renders the canonical world view rather
  // than the process composition. The camera for this beat is the standard
  // world-view camera; the focal cluster (e.g. bolognese subgraph) still
  // reads via the `is-dimmed` class on non-focal nodes.
  for (const beat of scene.beats ?? []) {
    if (!beat.worldView) continue;
    const beatVis = beat.visibleNodes ?? [];
    const beatPos = {};
    for (const id of beatVis) {
      const wp = world.positions[id];
      if (!wp) continue;
      const n = nodesById.get(id);
      if (!n) continue;
      const bbox = NATURAL_BBOX[n.type] ?? { w: 120, h: 40 };
      beatPos[id] = { x: wp.x, y: wp.y, w: bbox.w, h: bbox.h };
    }
    if (Object.keys(beatPos).length > 0) {
      beatPositions[beat.id] = beatPos;
    }
  }

  for (const beat of scene.beats ?? []) {
    const ovr = beat.stepOverrides;
    if (!ovr || Object.keys(ovr).length === 0) continue;

    // Build effective step records for THIS beat by overlaying overrides.
    // Override.tStart wins over universe.tStart (used by vignette C's
    // parallelise move to position pasta overlapping the post-substitute
    // simmer's last 12 min — pasta's universe tStart=143 becomes 36).
    const effective = stepNodes.map((s) => {
      const o = ovr[s.id];
      return {
        id: s.id,
        duration: o?.duration ?? s.duration,
        lane: o?.lane ?? s.lane ?? 0,
        tStart: o?.tStart ?? s.tStart ?? 0,
        state: o?.state ?? null,
        equipmentOverride: o?.equipment ?? null,
      };
    });

    // Dynamic pxPerMin for this beat's effective lane-0 total.
    const beatPxPerMin = pxPerMinForLayout(stepNodes, ovr);

    // Re-run the variable-width layout with these effective values.
    // Lane 0 cursor advances left-to-right with cumulative widths.
    // Lane 1 positions are anchored to lane-0 step x positions per their
    // tStart (so a parallel step lands directly above the lane-0 step it
    // overlaps in time), not at PROC.xStart.
    const byLane = new Map();
    for (const s of effective) {
      if (!byLane.has(s.lane)) byLane.set(s.lane, []);
      byLane.get(s.lane).push(s);
    }
    for (const arr of byLane.values()) {
      arr.sort((a, b) => a.tStart - b.tStart);
    }
    const beatPos = {};
    // Lane 0 first so lane-1 can resolve its tStart-aligned x.
    const lane0 = byLane.get(0) ?? [];
    {
      let cursor = PROC.xStart;
      const y = PROC.laneY;
      for (const s of lane0) {
        const ovrS = ovr?.[s.id];
        const isSkip = ovrS?.state === 'skip';
        const dur = s.duration ?? 0;
        // Skipped steps render at MINIMUM box width (no duration-scaled
        // expansion) so the optimised layout's right edge isn't dominated
        // by a slot that contributes 0 minutes to the critical path.
        const w = isSkip ? PROC.stepMinW : PROC.stepMinW + dur * beatPxPerMin;
        beatPos[s.id] = {
          x: Math.round(cursor + w / 2),
          y,
          w: Math.round(w),
          h: PROC.stepBoxH,
        };
        cursor += w + PROC.stepGap;
      }
    }
    // Other lanes (typically lane 1 for parallelisation).
    //
    // Lane-1 with `state: 'parallelise'` semantics: pasta ENDS at the same
    // point as its reference lane-0 step (simmer = the step with
    // `state: 'substitute'` in this beat). Right-align via
    // xForRightAlignedLane1 so the boxes' right edges match within rounding
    // tolerance. Plain lane-1 steps (no parallelise flag) fall back to the
    // tStart-anchored left edge.
    const substituteRefStep = effective.find((s) => s.state === 'substitute');
    for (const [lane, arr] of byLane.entries()) {
      if (lane === 0) continue;
      const y = PROC.laneY - lane * PROC.laneGap;
      for (const s of arr) {
        const w = PROC.stepMinW + s.duration * beatPxPerMin;
        let xLeft;
        if (s.state === 'parallelise' && substituteRefStep) {
          const refPos = beatPos[substituteRefStep.id];
          if (refPos) {
            const centreX = xForRightAlignedLane1(refPos, s.duration, beatPxPerMin);
            beatPos[s.id] = {
              x: Math.round(centreX),
              y,
              w: Math.round(w),
              h: PROC.stepBoxH,
            };
            continue;
          }
        }
        // Fallback: tStart-anchored left edge on the lane-0 timeline.
        xLeft = xForMinuteOnLane0(lane0, s.tStart, beatPxPerMin);
        beatPos[s.id] = {
          x: Math.round(xLeft + w / 2),
          y,
          w: Math.round(w),
          h: PROC.stepBoxH,
        };
      }
    }

    // Per-step ingredient + equipment chip instances. Each step gets its OWN
    // chip cluster — chipOwner dedup removed so a shared equipment (e.g.
    // eq-dutch-oven) repeats under every step that uses it. The same node id
    // may appear in many instances across the beat.
    const beatVisibleRaw = beat.visibleNodes === null || beat.visibleNodes === undefined
      ? (scene.intent.visibleNodes ?? [])
      : beat.visibleNodes;
    const visibleSet = new Set(beatVisibleRaw);
    const instances = [];
    for (const s of effective) {
      // Skipped steps don't render a chip cluster (the step itself is
      // strike-through in the renderer; its chips would be visually
      // ambiguous).
      if (s.state === 'skip') continue;
      const stepPos = beatPos[s.id];
      if (!stepPos) continue;
      const ingredients = universeEdges
        .filter((e) => e.from === s.id && e.predicate === 'usesIngredient')
        .map((e) => e.to);
      // Equipment chip per-beat: override.equipment SWAPS the equipment that
      // visually owns this step's column (substitute mark). When an override
      // is set we render BOTH the original equipment chip (dimmed) AND the
      // substitute (full opacity) — the audience sees the swap rather than
      // a silent replacement (per visual-system §Equipment-substitution
      // dual-render in C). The dimmed chip carries `dimmed: true` so the
      // Canvas's ChipInstancesLayer can render it with `is-dimmed`.
      const canonicalEquipment = universeEdges
        .filter((e) => e.from === s.id && e.predicate === 'usesEquipment')
        .map((e) => e.to);
      const dimmedEquipmentIds = new Set();
      let equipment;
      if (s.equipmentOverride) {
        equipment = [s.equipmentOverride];
        for (const orig of canonicalEquipment) {
          if (orig !== s.equipmentOverride && visibleSet.has(orig)) {
            equipment.push(orig);
            dimmedEquipmentIds.add(orig);
          }
        }
      } else {
        equipment = canonicalEquipment;
      }
      const chipIds = [...ingredients, ...equipment]
        .filter((id) => visibleSet.has(id));
      if (chipIds.length === 0) continue;
      const placed = packChipsForStep(chipIds, stepPos);
      for (const p of placed) {
        const inst = {
          stepId: s.id,
          nodeId: p.id,
          x: p.pos.x,
          y: p.pos.y,
          w: p.pos.w,
          h: p.pos.h,
        };
        if (dimmedEquipmentIds.has(p.id)) inst.dimmed = true;
        instances.push(inst);
      }
    }

    beatPositions[beat.id] = beatPos;
    chipInstances[beat.id] = instances;
  }
  return { beatPositions, chipInstances };
}

/**
 * Time axis ticks: walks lane-0 steps in tStart order, accumulating both
 * minutes-of-process and pixels-of-cursor, and emits an { x, minute } pair
 * at every TICK_STEP minute mark. Used by the Canvas time-axis renderer.
 *
 * Returns { ticks, totalMinutes, endX, axisY, axisLeftX, axisRightX } per
 * beat (default beat keyed `default`).
 */
function computeProcessTimeAxis(scene, allVisible, beatPositions) {
  const TICK_STEP = 30;
  const stepNodes = [...allVisible]
    .map((id) => nodesById.get(id))
    .filter((n) => n?.type === 'Step');
  if (stepNodes.length === 0) return null;

  // axis sits ABOVE lane 1 (parallelised steps) so it never gets occluded
  // by step boxes. lane-1 top edge = laneY - laneGap - stepBoxH/2.
  const axisY = PROC.laneY - PROC.laneGap - PROC.stepBoxH / 2 - 28;
  const out = { default: buildAxis(stepNodes, null) };
  for (const beat of scene.beats ?? []) {
    if (beat.stepOverrides) {
      out[beat.id] = buildAxis(stepNodes, beat.stepOverrides);
    }
  }
  return out;

  function buildAxis(nodes, overrides) {
    const lane0 = nodes
      .filter((s) => {
        const o = overrides?.[s.id];
        const lane = o?.lane ?? s.lane ?? 0;
        return lane === 0;
      })
      .sort((a, b) => (a.tStart ?? 0) - (b.tStart ?? 0));

    // Dynamic pxPerMin matched to this pass's effective lane-0 total.
    const pxPerMin = pxPerMinForLayout(nodes, overrides);

    let cursor = PROC.xStart;
    let minuteAcc = 0;
    const ticks = [{ minute: 0, x: PROC.xStart }];
    let nextTick = TICK_STEP;
    for (const s of lane0) {
      const o = overrides?.[s.id];
      // Skipped steps don't contribute to the lane-0 timeline.
      if (o?.state === 'skip') continue;
      const dur = o?.duration ?? s.duration ?? 0;
      const w = PROC.stepMinW + dur * pxPerMin;
      const startX = cursor;
      const endX = cursor + w;
      // Interpolate any ticks that fall within this step's minute range.
      while (nextTick <= minuteAcc + dur) {
        const t = (nextTick - minuteAcc) / Math.max(0.001, dur);
        const x = startX + (endX - startX) * t;
        ticks.push({ minute: nextTick, x: Math.round(x) });
        nextTick += TICK_STEP;
      }
      cursor = endX + PROC.stepGap;
      minuteAcc += dur;
    }
    const endX = cursor - PROC.stepGap;
    // Final tick at the actual end if it isn't already on a 30-min boundary.
    // Bolognese original = 158 min (axis: 0/30/60/90/120/150/158).
    // Optimised = 48 min (axis: 0/30/48).
    if (minuteAcc > 0 && minuteAcc % TICK_STEP !== 0) {
      ticks.push({ minute: minuteAcc, x: endX });
    }
    return {
      ticks,
      totalMinutes: minuteAcc,
      endX,
      axisY,
    };
  }
}

/**
 * Split-screen process layout for vignette C's impact beat.
 *
 * Each `splitScreen: true` beat produces two stacked layouts inside the
 * canvas: top half = original process (dimmed via the renderer), bottom half
 * = optimised process (full colour). Each half computes its own pxPerMin
 * from its own effective total duration so the optimised lane reads as
 * proportionally compact alongside the original.
 *
 * Returns:
 *   {
 *     positions: { [beatId]: { top: { stepId: Pos }, bottom: { stepId: Pos } } },
 *     axes:      { [beatId]: { top: TimeAxis, bottom: TimeAxis } }
 *   }
 */
function computeProcessSplitScreen(scene, allVisible) {
  const stepNodes = [...allVisible]
    .map((id) => nodesById.get(id))
    .filter((n) => n?.type === 'Step');
  if (stepNodes.length === 0) return null;

  const intentVisible = scene.intent.visibleNodes ?? [];
  const out = { positions: {}, axes: {}, chipInstances: {} };
  for (const beat of scene.beats ?? []) {
    if (!beat.splitScreen) continue;
    // SHARED pxPerMin: computed from the ORIGINAL's lane-0 total (158 min for
    // bolognese) with the SPLIT-specific step floor. Both halves use this
    // scale, so the OPTIMISED half is visibly shorter (its 48 min at the
    // same pxPerMin takes ~38% of canvas width vs the original's ~95%).
    const sharedPxPerMin = pxPerMinForSplitLayout(stepNodes, null);

    // Top half: ORIGINAL layout (no overrides). All 7 steps in lane 0.
    const topLayout = layoutForHalf(
      stepNodes, null, SPLIT_TOP, beat, true, intentVisible, sharedPxPerMin,
    );
    // Bottom half: OPTIMISED layout (apply beat.stepOverrides).
    const bottomLayout = layoutForHalf(
      stepNodes, beat.stepOverrides ?? null, SPLIT_BOTTOM, beat, false, intentVisible, sharedPxPerMin,
    );

    out.positions[beat.id] = { top: topLayout.positions, bottom: bottomLayout.positions };
    // SHARED single axis: built from the ORIGINAL half (top) and positioned
    // above the top half (axisY=150). The optimised half does NOT get its
    // own axis — its position on this shared timeline tells the story.
    out.axes[beat.id] = { top: topLayout.axis };
    // Both halves' chip instances merged into one per-beat list. Renderer
    // differentiates by the `__top` / `__bottom` suffix on each stepId.
    const merged = [...topLayout.chipInstances, ...bottomLayout.chipInstances];
    if (merged.length > 0) {
      out.chipInstances[beat.id] = merged;
    }
  }
  if (Object.keys(out.positions).length === 0) return null;
  return out;
}

/**
 * Build one half of a split-screen comparison: step positions (lane 0 +
 * any non-zero lanes) and a time-axis anchored above the half's lane.
 * Step ids in the returned positions are SUFFIXED with the half marker
 * (e.g. `step-bol-5__top` / `step-bol-5__bottom`) so the renderer can
 * draw both copies without id collision.
 *
 * Chip instances for the bottom half are returned as the regular
 * chipInstance shape (with `stepId` carrying the `__bottom` suffix so the
 * Canvas can route the edge to the correct half's step).
 *
 * `pxPerMin` is supplied by the caller — both halves share ONE scale so the
 * optimised half visually compresses.
 */
function layoutForHalf(stepNodes, overrides, half, beat, isOriginal, intentVisible, pxPerMin) {
  const TICK_STEP = 30;

  const effective = stepNodes.map((s) => {
    const o = overrides?.[s.id];
    return {
      id: s.id,
      duration: o?.duration ?? s.duration,
      lane: o?.lane ?? s.lane ?? 0,
      tStart: o?.tStart ?? s.tStart ?? 0,
      state: o?.state ?? null,
      equipmentOverride: o?.equipment ?? null,
    };
  });

  const byLane = new Map();
  for (const s of effective) {
    // Bottom half drops the skipped step entirely (clean optimised layout);
    // top half keeps it (original process includes parmesan finish).
    if (!isOriginal && s.state === 'skip') continue;
    if (!byLane.has(s.lane)) byLane.set(s.lane, []);
    byLane.get(s.lane).push(s);
  }
  for (const arr of byLane.values()) {
    arr.sort((a, b) => a.tStart - b.tStart);
  }

  const positions = {};
  const suffix = isOriginal ? '__top' : '__bottom';
  const lane0 = byLane.get(0) ?? [];
  // Use a smaller step floor in split-screen so duration drives more of each
  // box's width. This makes the optimised half visually compress against the
  // original at the SAME pxPerMin scale (the duration ratio dominates the
  // floor contribution).
  const stepMinW = SPLIT_STEP_MIN_W;
  const stepGap = SPLIT_STEP_GAP;
  let cursor = PROC.xStart;
  for (const s of lane0) {
    const dur = s.duration ?? 0;
    const w = stepMinW + dur * pxPerMin;
    const key = `${s.id}${suffix}`;
    positions[key] = {
      x: Math.round(cursor + w / 2),
      y: half.laneY,
      w: Math.round(w),
      h: PROC.stepBoxH,
    };
    cursor += w + stepGap;
  }
  // Lane-1 (and higher) steps. For the BOTTOM (optimised) half, a
  // parallelised step right-aligns with the substitute reference step's
  // right edge so pasta + simmer share an end-time on the shared axis.
  const substituteRefStep = !isOriginal
    ? effective.find((s) => s.state === 'substitute')
    : null;
  for (const [lane, arr] of byLane.entries()) {
    if (lane === 0) continue;
    const y = half.laneY - lane * half.laneGap;
    for (const s of arr) {
      const w = stepMinW + s.duration * pxPerMin;
      let centreX;
      if (s.state === 'parallelise' && substituteRefStep) {
        const refKey = `${substituteRefStep.id}${suffix}`;
        const refPos = positions[refKey];
        if (refPos) {
          // Helper returns the CENTRE x directly. (Uses split's stepMinW
          // internally via the same SPLIT_STEP_MIN_W constant; we pass
          // pastaDuration and the refPos rect to derive pasta.width
          // ourselves below.)
          const pastaWidth = stepMinW + s.duration * pxPerMin;
          const refRightEdgeX = refPos.x + refPos.w / 2;
          centreX = refRightEdgeX - pastaWidth / 2;
        } else {
          centreX = xForMinuteOnLane0(lane0, s.tStart, pxPerMin) + w / 2;
        }
      } else {
        centreX = xForMinuteOnLane0(lane0, s.tStart, pxPerMin) + w / 2;
      }
      const key = `${s.id}${suffix}`;
      positions[key] = {
        x: Math.round(centreX),
        y,
        w: Math.round(w),
        h: PROC.stepBoxH,
      };
    }
  }

  // Chip instances for THIS half (ingredient + equipment). Per-step
  // clusters with NO dedup — repeated equipment (e.g. eq-dutch-oven) shows
  // under every step that uses it.
  //
  // Stacking direction:
  //   - TOP half (original, dimmed): chips render BELOW the lane (between
  //     the top step row and the bottom half's chips). With top-lane y=270
  //     and stepBoxH=120, chips start at y~370 and stack down (~370..470
  //     for 3 rows max). They render with `is-dimmed` styling.
  //   - BOTTOM half (optimised, full colour) lane-0: chips render ABOVE
  //     the lane (between the two halves) so they fit on-canvas. With
  //     bottom-lane y=810, chips stack upward at y~720..660.
  //   - BOTTOM half lane-1 (parallelised pasta): chips render ABOVE the
  //     lane-1 box (toward the axis).
  const chipInstances = [];
  // Top half is the dimmed REFERENCE row — steps + shared axis only, no chip
  // cluster. Bottom half (optimised, full colour) carries the chip
  // attachments. Rationale: dual chip clusters bridge the gap between halves
  // on a 980 px canvas (chips need ≥4 rows × 42 px each = 168 px below the
  // top step row, which collides with the bottom-half chip cluster placed
  // above the bottom lane). Cleaner read with chips only on the bottom.
  if (!isOriginal) {
    const beatVisibleRaw = beat.visibleNodes === null || beat.visibleNodes === undefined
      ? (intentVisible ?? [])
      : beat.visibleNodes;
    const visibleSet = new Set(beatVisibleRaw);
    // Right edge of the lane-0 row — empty column to the right used for
    // lane-1 chip clusters that would otherwise collide with the substitute
    // step's chip cluster directly beneath the parallelised lane.
    let lane0RightEdge = PROC.xStart;
    for (const [k, p] of Object.entries(positions)) {
      if (!k.endsWith('__bottom')) continue;
      const right = p.x + p.w / 2;
      if (right > lane0RightEdge) lane0RightEdge = right;
    }
    for (const s of effective) {
      if (s.state === 'skip') continue;
      const stepKey = `${s.id}__bottom`;
      const stepPos = positions[stepKey];
      if (!stepPos) continue;
      const ingredients = universeEdges
        .filter((e) => e.from === s.id && e.predicate === 'usesIngredient')
        .map((e) => e.to);
      const equipment = s.equipmentOverride
        ? [s.equipmentOverride]
        : universeEdges
            .filter((e) => e.from === s.id && e.predicate === 'usesEquipment')
            .map((e) => e.to);
      const chipIds = [...ingredients, ...equipment].filter((id) => visibleSet.has(id));
      if (chipIds.length === 0) continue;
      // Stacking strategy:
      //   - lane-0 chips → ABOVE the bottom lane (between halves), shim < laneY
      //     → top of cluster ≈ y=521 (≥190 px below the top-half step bottom)
      //   - lane-1 (parallel pasta) chips → to the RIGHT of the pasta box,
      //     stacked downward. They'd collide with the substitute step's chip
      //     cluster (eq-pressure at x=724) if placed under pasta itself; the
      //     empty right area (x > simmer right edge = 821) is free. Pasta
      //     chips render in this column with edges curving back to the pasta
      //     box.
      const isLaneOne = s.lane === 1;
      let chipColumnX = stepPos.x;
      let shimY = PROC.laneY - 100;
      if (isLaneOne) {
        // Place lane-1 chips in the empty right column. Shift x so the chip
        // cluster sits clear of any lane-0 step (NODE_PAD=12 on each side +
        // chipW/2 to centre the chip + small visual gap).
        chipColumnX = lane0RightEdge + 12 + PROC.chipW / 2 + 24;
        // Stack downward from a y just below the lane-1 box.
        shimY = PROC.laneY + 100;
      }
      const shimPos = { x: chipColumnX, y: shimY, w: stepPos.w, h: stepPos.h };
      const placed = packChipsForStep(chipIds, shimPos);
      const yDelta = stepPos.y - shimY;
      for (const p of placed) {
        chipInstances.push({
          stepId: stepKey,
          nodeId: p.id,
          x: p.pos.x,
          y: Math.round(p.pos.y + yDelta),
          w: p.pos.w,
          h: p.pos.h,
        });
      }
    }
  }

  // Build axis for this half. The split-screen axis renders ONLY ONE axis
  // (the top half's, positioned above), but each half still computes its own
  // axis metadata in case downstream consumers (camera framing, lint) need
  // the per-half extents. Only the top axis is published in the final
  // splitScreenAxes map.
  let axisCursor = PROC.xStart;
  let minuteAcc = 0;
  const ticks = [{ minute: 0, x: PROC.xStart }];
  let nextTick = TICK_STEP;
  for (const s of lane0) {
    if (s.state === 'skip') continue;
    const dur = s.duration ?? 0;
    const w = stepMinW + dur * pxPerMin;
    const startX = axisCursor;
    const endX = axisCursor + w;
    while (nextTick <= minuteAcc + dur) {
      const t = (nextTick - minuteAcc) / Math.max(0.001, dur);
      const x = startX + (endX - startX) * t;
      ticks.push({ minute: nextTick, x: Math.round(x) });
      nextTick += TICK_STEP;
    }
    axisCursor = endX + stepGap;
    minuteAcc += dur;
  }
  const endX = axisCursor - stepGap;
  if (minuteAcc > 0 && minuteAcc % TICK_STEP !== 0) {
    ticks.push({ minute: minuteAcc, x: endX });
  }
  const axis = { ticks, totalMinutes: minuteAcc, endX, axisY: half.axisY };

  return { positions, axis, chipInstances };
}

// Centroid of every node universe-wide that extracts from `sourceId`. Using
// the full target cluster (not the per-beat visible subset) gives a stable
// anchor: the source-card appears at its eventual cluster centre, then the
// extracted nodes lift off and fall into place around it. Falls back to the
// source's own world position when the cluster is empty.
function clusterCentroidFor(sourceId, _visibleIds, positions) {
  const linked = universe.edges
    .filter((e) => e.predicate === 'extractedFrom' && e.to === sourceId)
    .map((e) => positions[e.from] ?? world.positions[e.from])
    .filter(Boolean);
  if (linked.length === 0) {
    return positions[sourceId] ?? world.positions[sourceId] ?? { x: CANVAS.w / 2, y: CANVAS.h / 2 };
  }
  let sx = 0, sy = 0;
  for (const p of linked) { sx += p.x; sy += p.y; }
  return { x: Math.round(sx / linked.length), y: Math.round(sy / linked.length) };
}

function computeOrganic(visibleIds) {
  const positions = {};
  for (const id of visibleIds) {
    const p = world.positions[id];
    if (!p) {
      console.warn(`  organic: no world position for ${id}; skipping`);
      continue;
    }
    const node = nodesById.get(id);
    const bbox = NATURAL_BBOX[node?.type] ?? { w: 120, h: 40 };
    positions[id] = { x: p.x, y: p.y, w: bbox.w, h: bbox.h };
  }
  return positions;
}

function computeProcess(scene, visibleIds) {
  const positions = {};
  const stepNodes = [...visibleIds]
    .map((id) => nodesById.get(id))
    .filter((n) => n?.type === 'Step');
  const recipeNodes = [...visibleIds]
    .map((id) => nodesById.get(id))
    .filter((n) => n?.type === 'Recipe');

  // Group steps by canonical lane (universe.step.lane). Within a lane, order
  // by tStart so layout is deterministic.
  const byLane = new Map();
  for (const s of stepNodes) {
    const lane = s.lane ?? 0;
    if (!byLane.has(lane)) byLane.set(lane, []);
    byLane.get(lane).push(s);
  }
  for (const arr of byLane.values()) {
    arr.sort((a, b) => (a.tStart ?? 0) - (b.tStart ?? 0));
  }

  // Dynamic pxPerMin from the base recipe's lane-0 total. Drives variable
  // step-box widths so the recipe always fits the canvas extent.
  const basePxPerMin = pxPerMinForLayout(stepNodes, null);

  // Lane 0 cursor advances left-to-right with cumulative variable widths.
  // Lane 1 cursor independently — parallelised steps stack above lane 0 but
  // their x can be set by the scene's beat overrides if needed; default
  // layout simply puts them in tStart order with the same widths.
  const cursorByLane = new Map();
  for (const [lane, arr] of byLane.entries()) {
    let cursor = PROC.xStart;
    const y = PROC.laneY - lane * PROC.laneGap;
    for (const s of arr) {
      const w = PROC.stepMinW + (s.duration ?? 0) * basePxPerMin;
      positions[s.id] = {
        x: Math.round(cursor + w / 2),
        y,
        w: Math.round(w),
        h: PROC.stepBoxH,
      };
      cursor += w + PROC.stepGap;
    }
    cursorByLane.set(lane, cursor);
  }

  // Recipe header sits centred above the lane(s).
  const xEndLane0 = cursorByLane.get(0) ?? (PROC.xStart + 200);
  recipeNodes.forEach((r, i) => {
    positions[r.id] = {
      x: Math.round((PROC.xStart + xEndLane0) / 2),
      y: PROC.recipeY + i * 80,
      w: PROC.recipeW,
      h: PROC.recipeH,
    };
  });

  // Ingredient + Equipment chip INSTANCES: each step gets its own cluster,
  // even when a chip's node id is referenced by other steps too. Per-step
  // placement (no chipOwner dedup) so the same equipment (e.g. eq-dutch-oven)
  // appears under every step that uses it.
  const chipInstances = [];
  // Also keep a fallback flat position map so non-process layout consumers
  // (camera framing, layout-lint base positions) still resolve chip ids.
  // First-seen wins for the fallback only — the renderer ignores this map
  // and uses chipInstances directly.
  const chipFallback = new Set();
  for (const s of stepNodes) {
    const ingredients = universeEdges
      .filter((e) => e.from === s.id && e.predicate === 'usesIngredient')
      .map((e) => e.to);
    const equipment = universeEdges
      .filter((e) => e.from === s.id && e.predicate === 'usesEquipment')
      .map((e) => e.to);
    const chipIds = [...ingredients, ...equipment].filter((id) => visibleIds.has(id));
    if (chipIds.length === 0) continue;
    const stepPos = positions[s.id];
    if (!stepPos) continue;
    const placed = packChipsForStep(chipIds, stepPos);
    for (const p of placed) {
      chipInstances.push({
        stepId: s.id,
        nodeId: p.id,
        x: p.pos.x,
        y: p.pos.y,
        w: p.pos.w,
        h: p.pos.h,
      });
      // Publish the first instance's position as the chip's fallback flat
      // position (used by layout-lint and camera framing only).
      if (!chipFallback.has(p.id)) {
        chipFallback.add(p.id);
        positions[p.id] = p.pos;
      }
    }
  }
  // Any visible ingredient/equipment still unplaced (e.g. an equipment that's
  // only introduced by a per-beat substitute override) gets a fallback
  // position below the lane to keep layout-lint happy. Per-beat overlays add
  // the proper x later.
  for (const id of visibleIds) {
    if (positions[id]) continue;
    const n = nodesById.get(id);
    if (!n) continue;
    if (n.type !== 'Ingredient' && n.type !== 'Equipment') continue;
    positions[id] = {
      x: PROC.xStart + 40,
      y: PROC.laneY + PROC.stepBoxH / 2 + PROC.labelsLaneOffsetY + PROC.chipH * 4,
      w: PROC.chipW,
      h: PROC.chipH,
    };
  }

  // World-view fallback positions: for visible nodes referenced ONLY by the
  // world-opener (recipes, dietary rules, sources, and any extra steps shown
  // for the focal-cluster highlight), use their world layout positions so the
  // world-opener beat renders the canonical world view. Process beats simply
  // don't include these ids in their visibleNodes set.
  for (const id of visibleIds) {
    if (positions[id]) continue;
    const wp = world.positions[id];
    if (!wp) continue;
    const n = nodesById.get(id);
    if (!n) continue;
    const bbox = NATURAL_BBOX[n.type] ?? { w: 120, h: 40 };
    positions[id] = { x: wp.x, y: wp.y, w: bbox.w, h: bbox.h };
  }

  return { positions, chipInstances };
}

/**
 * Place a step's chip cluster (ingredient + equipment) below the step on the
 * labels lane (or above it, when the step itself sits in lane 1 above the
 * main lane — chips for lane-1 steps stack upward, keeping them clear of
 * lane-0 step boxes). Single column centred on the step's x; chips stack
 * with chipRowGap between rows. Layout-lint exempts intra-cluster overlap +
 * sibling-chip edge clearance so this is safe.
 */
function packChipsForStep(chipIds, stepPos) {
  const out = [];
  // Heuristic: a step at y < PROC.laneY sits in lane 1 (above the main
  // lane). Its chips stack ABOVE the step so they don't collide with lane-0
  // step boxes directly below.
  const isUpperLane = stepPos.y < PROC.laneY;
  if (isUpperLane) {
    let cursorY = stepPos.y - PROC.stepBoxH / 2 - PROC.labelsLaneOffsetY - PROC.chipH / 2;
    for (const id of chipIds) {
      out.push({
        id,
        pos: {
          x: stepPos.x,
          y: Math.round(cursorY),
          w: PROC.chipW,
          h: PROC.chipH,
        },
      });
      cursorY -= PROC.chipH + PROC.chipRowGap;
    }
  } else {
    let cursorY = stepPos.y + PROC.stepBoxH / 2 + PROC.labelsLaneOffsetY + PROC.chipH / 2;
    for (const id of chipIds) {
      out.push({
        id,
        pos: {
          x: stepPos.x,
          y: Math.round(cursorY),
          w: PROC.chipW,
          h: PROC.chipH,
        },
      });
      cursorY += PROC.chipH + PROC.chipRowGap;
    }
  }
  return out;
}

function computeRadial(scene, visibleIds) {
  const positions = {};
  const cx = CANVAS.w / 2;
  const cy = CANVAS.h / 2;
  const anchorId = scene.intent.layout.anchor;
  const others = [...visibleIds].filter((id) => id !== anchorId);
  if (anchorId) {
    const node = nodesById.get(anchorId);
    const bbox = NATURAL_BBOX[node?.type] ?? { w: 120, h: 40 };
    positions[anchorId] = { x: cx, y: cy, w: bbox.w, h: bbox.h };
  }
  const R = 280;
  others.forEach((id, i) => {
    const angle = (i / others.length) * 2 * Math.PI - Math.PI / 2;
    const node = nodesById.get(id);
    const bbox = NATURAL_BBOX[node?.type] ?? { w: 120, h: 40 };
    positions[id] = {
      x: Math.round(cx + R * Math.cos(angle)),
      y: Math.round(cy + R * Math.sin(angle)),
      w: bbox.w,
      h: bbox.h,
    };
  });
  return positions;
}

function cameraFor(nodeIds, positions, padding) {
  if (nodeIds.length === 0) {
    return { viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}` };
  }
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const id of nodeIds) {
    const p = positions[id];
    if (!p) continue;
    const w = p.w ?? 120;
    const h = p.h ?? 40;
    minX = Math.min(minX, p.x - w / 2);
    maxX = Math.max(maxX, p.x + w / 2);
    minY = Math.min(minY, p.y - h / 2);
    maxY = Math.max(maxY, p.y + h / 2);
  }
  if (!isFinite(minX)) {
    return { viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}` };
  }
  minX -= padding;
  maxX += padding;
  minY -= padding;
  maxY += padding;
  const w = maxX - minX;
  const h = maxY - minY;
  return {
    viewBox: `${Math.round(minX)} ${Math.round(minY)} ${Math.round(w)} ${Math.round(h)}`,
  };
}

// Pan camera = fixed dimensions, centre on a node (used by vignette A source beats)
function panCamera(pos) {
  const W = 720,
    H = 440;
  const x = Math.round(pos.x - W / 2);
  const y = Math.round(pos.y - H / 2);
  return { viewBox: `${x} ${y} ${W} ${H}` };
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}
