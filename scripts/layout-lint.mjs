#!/usr/bin/env node
/**
 * layout-lint.mjs — pre-flight check on every committed scene's every beat.
 *
 *   - overlapping node bounding boxes (with padding)
 *   - edges that pass within per-type clearance of non-endpoint nodes
 *   - more than MAX_VISIBLE_EDGES simultaneously visible edges in any beat
 *   - any visible node outside the canvas viewport
 *
 * Layout fuck-ups become a compile-time error.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

const NODE_PAD = 12;
const EDGE_CLEARANCE = 12;
const MAX_VISIBLE_EDGES = 20;

const FALLBACK_BBOX = { w: 120, h: 40 };
// Canvas is read from world.json (now derived from the force-layout's
// settled bbox, not hard-coded — per review-2-ontology force-layout work).
// CANVAS gets overwritten below once world.json loads; the placeholder is
// kept so any pre-load reference doesn't crash.
let CANVAS = { w: 1700, h: 980 };

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf-8')); }

const universePath = path.join(projectRoot, 'src/data/universe.json');
const worldPath = path.join(projectRoot, 'src/scenes/world.json');
if (!fs.existsSync(universePath) || !fs.existsSync(worldPath)) {
  console.error('error: src/data/universe.json or src/scenes/world.json missing');
  process.exit(1);
}

const universe = readJson(universePath);
const universeEdges = universe.edges;
const nodeTypeById = new Map(universe.nodes.map((n) => [n.id, n.type]));

// Canonical per-type bboxes (mirror NATURAL_BBOX in layout-world.mjs +
// layout-scenes.mjs). Used by the world.json bbox-overlap pre-check.
const WORLD_BBOX = {
  Recipe:      { w: 200, h: 56 },
  Step:        { w: 92,  h: 22 },
  Ingredient:  { w: 96,  h: 28 },
  Equipment:   { w: 116, h: 28 },
  DietaryRule: { w: 116, h: 32 },
  Source:      { w: 88,  h: 26 },
};

/**
 * world.json bbox-overlap pre-check. Runs BEFORE the per-scene checks so
 * a broken canonical layout surfaces immediately (per layout-discipline
 * §Layout-lint verifies no bbox overlap in world.json). Source pairs are
 * exempt (per §Source nodes exempt from world.json overlap check).
 */
function lintWorldJson() {
  const world = readJson(worldPath);
  const entries = Object.entries(world.positions);
  entries.sort((a, b) => a[0].localeCompare(b[0]));
  const worldIssues = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [aId, aPos] = entries[i];
      const [bId, bPos] = entries[j];
      const aType = nodeTypeById.get(aId);
      const bType = nodeTypeById.get(bId);
      if (aType === 'Source' || bType === 'Source') continue;
      const aBox = WORLD_BBOX[aType];
      const bBox = WORLD_BBOX[bType];
      if (!aBox || !bBox) continue;
      const px = (aBox.w + bBox.w) / 2 - Math.abs(aPos.x - bPos.x);
      const py = (aBox.h + bBox.h) / 2 - Math.abs(aPos.y - bPos.y);
      if (px > 0 && py > 0) {
        worldIssues.push(
          `[world.json] bbox overlap: ${aId} ⟷ ${bId} (px=${px.toFixed(1)}, py=${py.toFixed(1)})`,
        );
      }
    }
  }
  return worldIssues;
}

const worldIssues = lintWorldJson();
if (worldIssues.length > 0) {
  console.error(`layout-lint: FAIL (${worldIssues.length} world.json issue${worldIssues.length === 1 ? '' : 's'})`);
  for (const m of worldIssues) console.error('  ' + m);
  process.exit(1);
}

// Update CANVAS dimensions from world.json (per the force-layout's
// derived-canvas pattern — see scripts/layout-world.mjs).
{
  const world = readJson(worldPath);
  if (world?.canvas?.w && world?.canvas?.h) {
    CANVAS = { w: world.canvas.w, h: world.canvas.h };
  }
}

const scenesDir = path.join(projectRoot, 'src/scenes');
const sceneFiles = fs.readdirSync(scenesDir)
  .filter((f) => f.startsWith('scene-') && f.endsWith('.json'))
  .sort();

if (sceneFiles.length === 0) {
  console.error('error: no scene-*.json files in src/scenes/');
  process.exit(1);
}

const issues = [];
let beatsChecked = 0;

for (const sceneFile of sceneFiles) {
  const scene = readJson(path.join(scenesDir, sceneFile));
  const sceneId = sceneFile.replace('.json', '');
  const basePositions = resolvePositions(scene);
  const beatPositions = scene.computed?.beatPositions ?? {};
  const chipInstancesByBeat = scene.computed?.chipInstances ?? {};
  const isProcessScene = scene.intent?.layout?.kind === 'process';
  const connectorIds = new Set(scene.intent?.connectors ?? []);

  for (const beat of scene.beats ?? []) {
    beatsChecked++;
    if (beat.lintSkip) continue;
    // Per-beat position overlays (process step + chip recomputations + the
    // world-view fallback for vignette C's opener).
    const overlay = beatPositions[beat.id] ?? {};
    // For process beats, chips live in chipInstances (per-step repeats), not
    // in `positions`. For lint geometry we want the ACTUAL per-beat chip
    // positions — overlay those in keyed by `${nodeId}::inst${i}` so each
    // instance is a distinct lint check target. The visibility check uses
    // the base nodeId, so we add both base and synthetic positions.
    const beatChipInstances = isProcessScene && !beat.worldView
      ? (chipInstancesByBeat[beat.id] ?? chipInstancesByBeat['default'] ?? [])
      : [];
    const chipInstPositions = {};
    /** synthetic id → { baseId, stepId } so helpers can resolve type + parent. */
    const chipInstanceParents = new Map();
    for (let i = 0; i < beatChipInstances.length; i++) {
      const inst = beatChipInstances[i];
      const synthetic = `${inst.nodeId}::inst${i}`;
      chipInstPositions[synthetic] = { x: inst.x, y: inst.y, w: inst.w, h: inst.h };
      chipInstanceParents.set(synthetic, { baseId: inst.nodeId, stepId: inst.stepId });
    }
    const positions = { ...basePositions, ...overlay, ...chipInstPositions };
    const intentVisible = scene.intent?.visibleNodes ?? [];
    const beatVisible = (beat.visibleNodes === null || beat.visibleNodes === undefined)
      ? intentVisible
      : beat.visibleNodes;
    let visIds = beatVisible.filter((id) => !connectorIds.has(id));
    // Split-screen beats render each step TWICE (top + bottom, suffixed).
    // Replace un-suffixed step ids with their suffixed positions so lint
    // checks the actual rendered placements rather than the stale base
    // positions (which would collide with the chip clusters between halves).
    if (isProcessScene && beat.splitScreen) {
      const split = scene.computed?.splitScreen?.[beat.id];
      if (split) {
        const halfPositionKeys = new Set([
          ...Object.keys(split.top ?? {}),
          ...Object.keys(split.bottom ?? {}),
        ]);
        const expanded = [];
        for (const id of visIds) {
          const n = nodeTypeById.get(id);
          if (n === 'Step') {
            // Use the suffixed positions (rendered in split-screen layer)
            // instead of the stale un-suffixed base position.
            const topKey = `${id}__top`;
            const botKey = `${id}__bottom`;
            if (halfPositionKeys.has(topKey)) expanded.push(topKey);
            if (halfPositionKeys.has(botKey)) expanded.push(botKey);
            if (!halfPositionKeys.has(topKey) && !halfPositionKeys.has(botKey)) {
              expanded.push(id);
            }
          } else if (n === 'Ingredient' || n === 'Equipment') {
            // Chip-type ids are handled below by the chip-instance expansion.
            expanded.push(id);
          } else {
            expanded.push(id);
          }
        }
        visIds = expanded;
        // Merge half positions into the lint position map.
        Object.assign(positions, split.top ?? {}, split.bottom ?? {});
      }
    }
    // For process beats, chip-type ids in visIds are RENDERED per-instance
    // (chipInstancesByBeat). Replace each chip id with one synthetic id per
    // instance so the overlap/clearance checks see every visible chip box.
    if (isProcessScene && beatChipInstances.length > 0) {
      const chipIdsInVis = new Set(
        visIds.filter((id) => {
          const t = nodeTypeById.get(id);
          return t === 'Ingredient' || t === 'Equipment';
        }),
      );
      const replacementByChipId = new Map();
      for (let i = 0; i < beatChipInstances.length; i++) {
        const inst = beatChipInstances[i];
        if (!chipIdsInVis.has(inst.nodeId)) continue;
        const synthetic = `${inst.nodeId}::inst${i}`;
        if (!replacementByChipId.has(inst.nodeId)) {
          replacementByChipId.set(inst.nodeId, []);
        }
        replacementByChipId.get(inst.nodeId).push(synthetic);
      }
      const expanded = [];
      for (const id of visIds) {
        if (replacementByChipId.has(id)) {
          expanded.push(...replacementByChipId.get(id));
        } else {
          expanded.push(id);
        }
      }
      visIds = expanded;
    }

    const visiblePredicates = new Set(
      beat.visiblePredicates ?? scene.intent?.visiblePredicates ?? [],
    );

    // Spec exemptions: world-view + ingest-from-source beats relax the
    // geometry checks (zoomed-out view tolerates pile-up; source-card on top
    // visually occludes edges between cluster members during ingestion).
    const isWorldView = beat.worldView === true;
    const isIngestSource = !!beat.sourceCard || (beat.sourceCards?.length ?? 0) > 0;
    const skipOverlap = isWorldView;
    const skipClearance = isWorldView || isIngestSource;
    const skipEdgeCount = isWorldView || isIngestSource;

    // Per-beat equipment substitution: tracked early so the overlap exemption
    // for sibling chips can promote a substituted equipment into its new
    // owning step's chip cluster.
    const substitutedEquipment = new Map();
    if (beat.stepOverrides) {
      for (const [stepId, ovr] of Object.entries(beat.stepOverrides)) {
        if (ovr.equipment) substitutedEquipment.set(stepId, ovr.equipment);
      }
    }

    if (!skipOverlap) {
      for (let i = 0; i < visIds.length; i++) {
        for (let j = i + 1; j < visIds.length; j++) {
          const idA = visIds[i], idB = visIds[j];
          const a = positions[idA];
          const b = positions[idB];
          if (!a || !b) continue;
          // Sources are placed at their cluster centroid — overlap with a
          // recipe pin or a satellite is allowed (sources label the cluster).
          if (nodeTypeById.get(baseIdOf(idA)) === 'Source' || nodeTypeById.get(baseIdOf(idB)) === 'Source') continue;
          // Process-layout chip stacks: ingredient/equipment chips stacked
          // beneath the same step share an x-column. Allow overlap between
          // chips that share a parent step (universe edges OR a per-beat
          // equipment substitution that promotes the chip into the same
          // step's cluster).
          if (isSameStepChipPair(idA, idB, substitutedEquipment, chipInstanceParents)) continue;
          if (rectsOverlap(bboxOf(a), bboxOf(b))) {
            issues.push(`[${sceneId}/${beat.id}] overlap: ${idA} <-> ${idB}`);
          }
        }
      }
    }

    const visSet = new Set(visIds);
    // For process beats, step→chip edges are owned by chipInstances (one
    // straight edge per chip instance, drawn in the chip-instance layer).
    // The standard edge pipeline skips them; the lint pass synthesises them
    // from chipInstances so the geometry check still runs.
    const baseEdges = universeEdges.filter((e) => {
      if (!visiblePredicates.has(e.predicate)) return false;
      if (isProcessScene) {
        if (
          (e.predicate === 'usesIngredient' || e.predicate === 'usesEquipment') &&
          nodeTypeById.get(e.from) === 'Step'
        ) {
          // Step→chip routed via chipInstances synthesis below.
          return false;
        }
      }
      if (!visSet.has(e.from) || !visSet.has(e.to)) return false;
      return true;
    });
    const edges = [...baseEdges];
    // Synthesise one edge per chip instance (one straight line from step to
    // chip's actual rendered position). Use the synthetic chip id so the
    // sibling-chip exemption + clearance check operate against the per-step
    // cluster geometry.
    if (isProcessScene && beatChipInstances.length > 0) {
      for (let i = 0; i < beatChipInstances.length; i++) {
        const inst = beatChipInstances[i];
        const synthetic = `${inst.nodeId}::inst${i}`;
        if (!visSet.has(inst.stepId) || !visSet.has(synthetic)) continue;
        const node = nodeTypeById.get(inst.nodeId);
        const predicate = node === 'Equipment' ? 'usesEquipment' : 'usesIngredient';
        if (!visiblePredicates.has(predicate)) continue;
        edges.push({ from: inst.stepId, to: synthetic, predicate });
      }
    }

    if (!skipEdgeCount && edges.length > MAX_VISIBLE_EDGES) {
      issues.push(`[${sceneId}/${beat.id}] visible edge count ${edges.length} > ${MAX_VISIBLE_EDGES}`);
    }

    if (!skipClearance) {
      for (const e of edges) {
        const a = positions[e.from];
        const b = positions[e.to];
        if (!a || !b) continue;
        for (const id of visIds) {
          if (id === e.from || id === e.to) continue;
          const p = positions[id];
          if (!p) continue;
          // Process-layout chip stacks: an edge from a Step → chip may pass
          // through a sibling chip of the same step (chips stacked under one
          // step). Both edge endpoints share the same source step in this
          // case → allow it.
          if (isStepChipSibling(e, id, substitutedEquipment, chipInstanceParents)) continue;
          if (segmentIntersectsAABB(a, b, bboxOf(p))) {
            issues.push(`[${sceneId}/${beat.id}] edge ${e.from}->${e.to} grazes ${id}`);
          }
        }
      }
    }

    for (const id of visIds) {
      const p = positions[id];
      if (!p) continue;
      const w = p.w ?? FALLBACK_BBOX.w;
      const h = p.h ?? FALLBACK_BBOX.h;
      if (
        p.x - w / 2 < 0 ||
        p.x + w / 2 > CANVAS.w ||
        p.y - h / 2 < 0 ||
        p.y + h / 2 > CANVAS.h
      ) {
        issues.push(`[${sceneId}/${beat.id}] ${id} bbox outside canvas viewport`);
      }
    }
  }
}

if (issues.length > 0) {
  const uniq = [...new Set(issues)];
  console.error(`layout-lint: FAIL (${uniq.length} issue${uniq.length === 1 ? '' : 's'} across ${beatsChecked} beats)`);
  for (const m of uniq) console.error('  ' + m);
  process.exit(1);
}
console.log(`layout-lint: OK (${sceneFiles.length} scenes / ${beatsChecked} beats clean)`);

/**
 * Two visible chips (Ingredient or Equipment) are "siblings" of the same
 * step when both have an incoming usesIngredient / usesEquipment edge from
 * the same Step in the universe. Used to exempt the necessary overlap of
 * stacked chips under a single step in the process layout.
 */
function isSameStepChipPair(idA, idB, substitutedEquipment, chipInstanceParents) {
  // Synthetic chip-instance ids look like `nodeId::instN`. The actual chip
  // type and parent step are tracked in chipInstanceParents (map from
  // synthetic id → { baseId, stepId }).
  const baseA = baseIdOf(idA);
  const baseB = baseIdOf(idB);
  const tA = nodeTypeById.get(baseA);
  const tB = nodeTypeById.get(baseB);
  const isChip = (t) => t === 'Ingredient' || t === 'Equipment';
  if (!isChip(tA) || !isChip(tB)) return false;
  // For synthetic ids, the parent step is recorded in chipInstanceParents.
  // For non-synthetic ids, fall back to universe edges (legacy path).
  const parentsOf = (id) => {
    if (chipInstanceParents && chipInstanceParents.has(id)) {
      return new Set([chipInstanceParents.get(id).stepId]);
    }
    const parents = new Set(
      universeEdges
        .filter((e) => (e.predicate === 'usesIngredient' || e.predicate === 'usesEquipment') && e.to === baseIdOf(id) && nodeTypeById.get(e.from) === 'Step')
        .map((e) => e.from),
    );
    if (substitutedEquipment) {
      for (const [stepId, eqId] of substitutedEquipment.entries()) {
        if (eqId === baseIdOf(id)) parents.add(stepId);
      }
    }
    return parents;
  };
  const parentsA = parentsOf(idA);
  const parentsB = parentsOf(idB);
  for (const p of parentsA) {
    if (parentsB.has(p)) return true;
  }
  return false;
}

function baseIdOf(id) {
  if (typeof id !== 'string') return id;
  const ix = id.indexOf('::');
  if (ix === -1) return stripHalfSuffix(id);
  return stripHalfSuffix(id.slice(0, ix));
}

function stripHalfSuffix(id) {
  if (typeof id !== 'string') return id;
  if (id.endsWith('__top')) return id.slice(0, -'__top'.length);
  if (id.endsWith('__bottom')) return id.slice(0, -'__bottom'.length);
  return id;
}

/**
 * The grazed node is a sibling chip of the edge: the edge's source step
 * AND the grazed node both have a usesIngredient/usesEquipment relationship,
 * and the grazed node is itself a chip under that same step.
 */
function isStepChipSibling(edge, grazedId, substitutedEquipment, chipInstanceParents) {
  const edgeFromBase = stripHalfSuffix(edge.from);
  if (nodeTypeById.get(edgeFromBase) !== 'Step') return false;
  const grazedBase = baseIdOf(grazedId);
  const grazedType = nodeTypeById.get(grazedBase);
  if (grazedType !== 'Ingredient' && grazedType !== 'Equipment') return false;
  // Chip-instance siblings: if both the edge's chip-target and the grazed
  // chip belong to the same step in chipInstances, they're siblings.
  if (chipInstanceParents) {
    const edgeChip = chipInstanceParents.get(edge.to);
    const grazed = chipInstanceParents.get(grazedId);
    if (edgeChip && grazed && edgeChip.stepId === grazed.stepId) return true;
    // Edge's chip is owned by `edge.from` (the step). Grazed chip instance
    // also owned by that step → sibling.
    if (grazed && grazed.stepId === edge.from) return true;
  }
  const universeSibling = universeEdges.some(
    (e) =>
      e.from === edge.from &&
      e.to === grazedBase &&
      (e.predicate === 'usesIngredient' || e.predicate === 'usesEquipment'),
  );
  if (universeSibling) return true;
  // Per-beat substitution promotes a substituted equipment into the step's
  // sibling cluster.
  if (substitutedEquipment && substitutedEquipment.get(edge.from) === grazedBase) {
    return true;
  }
  return false;
}

function bboxOf(position) {
  const w = position.w ?? FALLBACK_BBOX.w;
  const h = position.h ?? FALLBACK_BBOX.h;
  return {
    x1: position.x - w / 2 - NODE_PAD,
    y1: position.y - h / 2 - NODE_PAD,
    x2: position.x + w / 2 + NODE_PAD,
    y2: position.y + h / 2 + NODE_PAD,
  };
}

function rectsOverlap(a, b) {
  return !(a.x2 < b.x1 || b.x2 < a.x1 || a.y2 < b.y1 || b.y2 < a.y1);
}

// Cohen–Sutherland-style segment vs axis-aligned bbox test.
function segmentIntersectsAABB(p1, p2, bb) {
  let t0 = 0, t1 = 1;
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  for (const [p, q] of [
    [-dx, p1.x - bb.x1],
    [ dx, bb.x2 - p1.x],
    [-dy, p1.y - bb.y1],
    [ dy, bb.y2 - p1.y],
  ]) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else        { if (r < t0) return false; if (r < t1) t1 = r; }
    }
  }
  return true;
}

function resolvePositions(scene) {
  const base = { ...(scene.computed?.positions ?? {}) };
  const overrides = scene.overrides?.positions ?? {};
  for (const [id, ovr] of Object.entries(overrides)) {
    base[id] = { ...(base[id] ?? {}), ...ovr };
  }
  return base;
}
