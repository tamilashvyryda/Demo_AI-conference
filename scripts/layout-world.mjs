#!/usr/bin/env node
/**
 * layout-world.mjs — canonical world-view layout pass.
 *
 * Reads `src/data/universe.json`, runs d3-force across every canonical-set
 * node (Recipe + DietaryRule + Source + Step + Ingredient + Equipment;
 * connector nodes excluded), and writes the result to `src/scenes/world.json`.
 *
 * Per `world-view-force-layout` spec: no recipe-pin grid (recipes float in
 * the force pass), per-node bbox collide radius, deterministic post-pass
 * bbox-overlap resolver with a hard no-overlap guarantee, byte-deterministic
 * across runs against the same universe.
 *
 * Re-run when the universe changes:
 *   node scripts/layout-world.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  forceSimulation,
  forceManyBody,
  forceLink,
  forceCollide,
  forceCenter,
  forceX,
  forceY,
} from 'd3-force';
import { randomLcg } from 'd3-random';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

/* ----------------------------------------------------------------- */
/* canvas + per-type bboxes (mirror NATURAL_BBOX in layout-scenes)   */
/* ----------------------------------------------------------------- */

const CANVAS = { w: 1700, h: 980 };

const BBOX = {
  Recipe:       { w: 200, h: 56 },
  Step:         { w: 92,  h: 22 },
  Ingredient:   { w: 96,  h: 28 },
  Equipment:    { w: 116, h: 28 },
  DietaryRule:  { w: 116, h: 32 },
  Source:       { w: 88,  h: 26 },
  // Ontology layer (review-2-ontology):
  Process:      { w: 200, h: 56 },
  ProcessStep:  { w: 160, h: 44 },
  Class:        { w: 140, h: 40 },
  Tool:         { w: 140, h: 56 },
  Substitution: { w: 120, h: 32 },
};

// Canonical-world types: every node whose type appears here is placed in
// world.json. Connector types (Calendar / Pantry / ShoppingList / Budget)
// are vignette-D chrome rendered separately; excluded from the canonical
// layout per layout-discipline §Canonical world set membership.
const CANONICAL_TYPES = new Set(Object.keys(BBOX));

// d3-force collide treats each node as a circle. Pick a radius large enough
// to circumscribe the bbox + a small visual margin. The post-pass resolver
// tightens to true bbox geometry afterwards; this collide just prevents
// most overlaps during the force iterations so the resolver converges fast.
const COLLISION_MARGIN = 18;
function collideRadius(node) {
  const b = BBOX[node.type] ?? { w: 120, h: 40 };
  return Math.max(b.w, b.h) / 2 + COLLISION_MARGIN;
}

/* ----------------------------------------------------------------- */
/* deterministic per-id hash (32-bit FNV-1a)                         */
/* ----------------------------------------------------------------- */

function hash32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h >>> 0;
}
function hashUnit(s, salt = '') {
  return (hash32(s + '|' + salt) >>> 8) / 0x1000000;
}
function hashSigned(s, salt = '') {
  return hashUnit(s, salt) * 2 - 1;
}

/* ----------------------------------------------------------------- */
/* load universe                                                     */
/* ----------------------------------------------------------------- */

const universePath = path.join(projectRoot, 'src/data/universe.json');
if (!fs.existsSync(universePath)) {
  console.error(`error: ${universePath} not found.`);
  process.exit(1);
}
const universe = JSON.parse(fs.readFileSync(universePath, 'utf-8'));

// Canonical nodes only — connectors stay out of the layout.
const nodes = universe.nodes
  .filter((n) => CANONICAL_TYPES.has(n.type))
  .map((n) => ({ ...n }));
const nodeIdSet = new Set(nodes.map((n) => n.id));

// Edges: keep those whose endpoints are both canonical.
const links = universe.edges
  .filter((e) => nodeIdSet.has(e.from) && nodeIdSet.has(e.to))
  .map((e) => ({ source: e.from, target: e.to, predicate: e.predicate }));

/* ----------------------------------------------------------------- */
/* deterministic RNG: same input -> same output                      */
/* ----------------------------------------------------------------- */

const SEED = 0x4b674d; // 'KGM'
const rng = randomLcg(SEED);

// Seed initial positions deterministically around canvas centre. The force
// pass does the actual placement; the seeds just avoid coincident nodes.
nodes.forEach((n) => {
  n.x = CANVAS.w / 2 + (rng() - 0.5) * 800;
  n.y = CANVAS.h / 2 + (rng() - 0.5) * 600;
});

/* ----------------------------------------------------------------- */
/* hand-pins from world-pins.json                                    */
/*                                                                   */
/* Only entries flagged `pinned: true` are immobile. Non-flagged      */
/* entries (e.g. the old recipe quadrant seeds) are ignored — recipes */
/* float in the force pass per world-view-force-layout §Recipes      */
/* float in the force pass.                                          */
/* ----------------------------------------------------------------- */

const pinsPath = path.join(projectRoot, 'src/data/world-pins.json');
const pinsRaw = fs.existsSync(pinsPath)
  ? JSON.parse(fs.readFileSync(pinsPath, 'utf-8'))
  : {};
for (const n of nodes) {
  const p = pinsRaw[n.id];
  if (!p || p.pinned !== true) continue;
  if (typeof p.x !== 'number' || typeof p.y !== 'number') continue;
  n.fx = p.x;
  n.fy = p.y;
  n.x = p.x;
  n.y = p.y;
}

/* ----------------------------------------------------------------- */
/* per-recipe density multiplier                                     */
/*                                                                   */
/* Bolognese (7 steps + 11 ingredients = 18) breathes wider;         */
/* Tomatensuppe (2 + 6 = 8) sits tighter. Scales link distance so    */
/* cluster spread reflects cluster size emergently.                  */
/* ----------------------------------------------------------------- */

const recipeDensity = new Map();
{
  const sizes = new Map();
  let minS = Infinity, maxS = -Infinity;
  for (const n of nodes) {
    if (n.type !== 'Recipe' || !n.meta) continue;
    const s = (n.meta.steps ?? 0) + (n.meta.ingredients ?? 0);
    sizes.set(n.id, s);
    if (s < minS) minS = s;
    if (s > maxS) maxS = s;
  }
  const span = Math.max(1, maxS - minS);
  for (const [id, s] of sizes.entries()) {
    const t = (s - minS) / span;
    recipeDensity.set(id, 0.85 + t * 0.4); // [0.85, 1.25]
  }
}

// Each node's primary recipe (lowest-id recipe reachable via its structural
// edges). Used to apply the density multiplier to per-edge link distances.
const primaryRecipeOf = new Map();
{
  const recipeAdj = new Map(); // nodeId -> Set<recipeId>
  for (const e of universe.edges) {
    const aIsRecipe = nodes.find((n) => n.id === e.from)?.type === 'Recipe';
    const bIsRecipe = nodes.find((n) => n.id === e.to)?.type === 'Recipe';
    if (aIsRecipe) {
      if (!recipeAdj.has(e.to)) recipeAdj.set(e.to, new Set());
      recipeAdj.get(e.to).add(e.from);
    }
    if (bIsRecipe) {
      if (!recipeAdj.has(e.from)) recipeAdj.set(e.from, new Set());
      recipeAdj.get(e.from).add(e.to);
    }
  }
  // Step nodes carry an explicit recipe pointer.
  for (const n of nodes) {
    if (n.type === 'Step' && n.recipe) {
      if (!recipeAdj.has(n.id)) recipeAdj.set(n.id, new Set());
      recipeAdj.get(n.id).add(n.recipe);
    }
  }
  for (const [id, rset] of recipeAdj.entries()) {
    primaryRecipeOf.set(id, [...rset].sort()[0]);
  }
}

/* ----------------------------------------------------------------- */
/* force model — structural attractions + bbox collide + centre grav */
/* ----------------------------------------------------------------- */

// Per-predicate link distance + strength. Stronger within-cluster forces
// (hasStep, usesIngredient, usesEquipment) pull a recipe's chain together;
// extractedFrom pulls sources toward their recipe; governedBy keeps dietary
// rules adjacent but distinct; canSubstituteFor lightly pairs substitutes.
const LINK_BASE = {
  hasStep:         80,
  usesIngredient:  70,
  usesEquipment:   100,
  extractedFrom:   150,
  governedBy:      200,
  canSubstituteFor:120,
  // Ontology layer (review-2-ontology):
  isA:             90,
  uses:            110,
  hasSubstitution: 70,
  from:            90,
  to:              90,
  reason:          160,
};
const LINK_STRENGTH = {
  hasStep:         0.6,
  usesIngredient:  0.5,
  usesEquipment:   0.4,
  extractedFrom:   0.3,
  governedBy:      0.2,
  canSubstituteFor:0.15,
  // Ontology layer (review-2-ontology):
  // isA at a moderate strength: pulls recipes toward class-recipe BUT
  // not so strongly that satellite pressure piles them at canvas edges.
  // 0.35 lets recipes float free of the class node while still respecting
  // the hub-and-spoke isA topology.
  isA:             0.5,
  uses:            0.4,
  hasSubstitution: 0.5,
  from:            0.4,
  to:              0.4,
  reason:          0.2,
};
function linkDistance(l) {
  const base = LINK_BASE[l.predicate] ?? 140;
  const fromId = typeof l.source === 'object' ? l.source.id : l.source;
  const toId = typeof l.target === 'object' ? l.target.id : l.target;
  const rid = primaryRecipeOf.get(fromId) ?? primaryRecipeOf.get(toId);
  const mult = rid ? (recipeDensity.get(rid) ?? 1) : 1;
  return base * mult;
}
function linkStrength(l) {
  return LINK_STRENGTH[l.predicate] ?? 0.3;
}

/* ----------------------------------------------------------------- */
/* Phase 1 — scaffold-only force-layout                              */
/*                                                                   */
/* Per layout-discipline §Two-phase scaffold-then-instances force-   */
/* layout: run d3-force on the ontology scaffold subgraph alone      */
/* (Process / ProcessStep / Class / Tool + dietary-partner-          */
/* vegetarian + their isA/hasStep/uses edges among themselves), let  */
/* it settle, then PIN scaffold positions before Phase 2 runs the    */
/* full graph. This gives the scaffold a stable central anchor and   */
/* lets instances spread outward organically.                        */
/* ----------------------------------------------------------------- */

const SCAFFOLD_TYPES = new Set(['Process', 'ProcessStep', 'Class', 'Tool']);
// dietary-partner-vegetarian is a DietaryRule INSTANCE but is canonically
// pre-placed alongside the scaffold so it has a stable position from launch
// (hidden until D-Adapt reveals it).
const SCAFFOLD_DIETARY_ID = 'dietary-partner-vegetarian';

const scaffoldNodes = nodes.filter(
  (n) => SCAFFOLD_TYPES.has(n.type) || n.id === SCAFFOLD_DIETARY_ID,
);
const scaffoldNodeIdSet = new Set(scaffoldNodes.map((n) => n.id));
const scaffoldLinks = links.filter(
  (l) => scaffoldNodeIdSet.has(typeof l.source === 'object' ? l.source.id : l.source)
      && scaffoldNodeIdSet.has(typeof l.target === 'object' ? l.target.id : l.target),
);

const phase1 = forceSimulation(scaffoldNodes)
  .force(
    'link',
    forceLink(scaffoldLinks)
      .id((n) => n.id)
      .distance(linkDistance)
      .strength(linkStrength),
  )
  .force('charge', forceManyBody().strength(-220).distanceMax(420))
  .force('x', forceX(CANVAS.w / 2).strength(0.04))
  .force('y', forceY(CANVAS.h / 2).strength(0.04))
  .force(
    'collide',
    forceCollide().radius(collideRadius).strength(1).iterations(12),
  )
  .stop();

const PHASE1_ITER = 300;
for (let i = 0; i < PHASE1_ITER; i++) phase1.tick();

// Pin scaffold positions before Phase 2 (instances spread around them).
for (const n of scaffoldNodes) {
  n.fx = n.x;
  n.fy = n.y;
}

/* ----------------------------------------------------------------- */
/* Phase 2 — full graph with scaffold pinned                         */
/* ----------------------------------------------------------------- */

const sim = forceSimulation(nodes)
  .force(
    'link',
    forceLink(links)
      .id((n) => n.id)
      .distance(linkDistance)
      .strength(linkStrength),
  )
  // Charge: SHORT-RANGE only. Previous tuning at -180 / distanceMax 420
  // spread nodes to canvas boundaries because each node felt repulsion
  // from ~all other nodes within a 420 px radius — net force pointed
  // outward at any node near the cloud edge, the canvas-edge clamp then
  // pinned them. Now -60 / distanceMax 180: nodes push their immediate
  // neighbours apart but don't accumulate long-range outward force.
  .force('charge', forceManyBody().strength(-60).distanceMax(180))
  // forceCenter translates the entire cloud so its centroid sits at
  // canvas centre after every tick. Doesn't add a per-node force;
  // doesn't bias placement direction.
  .force('center', forceCenter(CANVAS.w / 2, CANVAS.h / 2))
  // Per-node centre-pull: keeps each node from drifting to canvas edges
  // even when its local cluster is offset. Strength 0.05 is enough to
  // overcome residual outward push from charge.
  .force('x', forceX(CANVAS.w / 2).strength(0.05))
  .force('y', forceY(CANVAS.h / 2).strength(0.05))
  // Per-node bbox-derived collide radius.
  .force(
    'collide',
    forceCollide().radius(collideRadius).strength(1).iterations(12),
  )
  .stop();

const ITER = 800;
for (let i = 0; i < ITER; i++) sim.tick();

/* ----------------------------------------------------------------- */
/* NO viewport clamp — nodes settle wherever the force places them.   */
/* The clamp was creating "walls" that pinned nodes against canvas     */
/* edges. Canvas dimensions are now COMPUTED from the settled layout  */
/* (see end of script), not hard-coded.                                */
/* ----------------------------------------------------------------- */

const VIEWPORT_PAD = 80; // outer padding around the settled-cloud bbox

function clampToViewport(_n) {
  // No-op kept so the call sites in the source-centroid override + the
  // post-pass resolver stay structurally unchanged. The script previously
  // pinned nodes to CANVAS edges; that's the wall the user has called out
  // multiple times. Layout now happens in unbounded 2-D space and the
  // final canvas size is derived from the result.
}

/* ----------------------------------------------------------------- */
/* source centroid override                                          */
/*                                                                   */
/* Each Source node's position is the geometric centroid of every    */
/* node reachable via its `extractedFrom`-graph (the recipe(s) it    */
/* extracts to, plus those recipes' steps + ingredients + equipment).*/
/* The source ends up inside its cluster rather than orbiting it.    */
/* ----------------------------------------------------------------- */

function extractedFromCluster(srcId) {
  // Find the recipe(s) this source extracts to.
  const recipes = universe.edges
    .filter((e) => e.predicate === 'extractedFrom' && e.to === srcId)
    .map((e) => e.from);
  if (recipes.length === 0) return [];
  const cluster = new Set(recipes);
  // Walk: include each recipe's hasStep, then each step's usesIngredient + usesEquipment.
  for (const r of recipes) {
    for (const e of universe.edges) {
      if (e.from === r && e.predicate === 'hasStep' && nodeIdSet.has(e.to)) {
        cluster.add(e.to);
      }
    }
  }
  const steps = [...cluster].filter((id) =>
    nodes.find((n) => n.id === id)?.type === 'Step',
  );
  for (const sid of steps) {
    for (const e of universe.edges) {
      if (
        e.from === sid &&
        (e.predicate === 'usesIngredient' || e.predicate === 'usesEquipment') &&
        nodeIdSet.has(e.to)
      ) {
        cluster.add(e.to);
      }
    }
  }
  return [...cluster];
}

const positionMap = new Map(nodes.map((n) => [n.id, n]));
for (const src of nodes) {
  if (src.type !== 'Source') continue;
  if (src.fx != null && src.fy != null) continue; // hand-pinned wins
  const clusterIds = extractedFromCluster(src.id);
  if (clusterIds.length === 0) continue;
  let sx = 0, sy = 0, c = 0;
  for (const id of clusterIds) {
    const p = positionMap.get(id);
    if (!p) continue;
    sx += p.x;
    sy += p.y;
    c++;
  }
  if (c === 0) continue;
  src.x = sx / c;
  src.y = sy / c;
  clampToViewport(src);
}

/* ----------------------------------------------------------------- */
/* post-pass bbox-overlap resolver                                   */
/*                                                                   */
/* Walks every node pair in stable lex order. For each pair with     */
/* non-zero axis-aligned bbox overlap, push apart along the axis of  */
/* MINIMUM penetration depth (the easy-escape axis) by half the      */
/* penetration each. Iterates until convergence; caps at 200 passes  */
/* with a non-zero exit on failure — silent overlap is forbidden     */
/* per layout-discipline §Bbox-aware no-overlap guarantee.           */
/* ----------------------------------------------------------------- */

const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));

function bboxOverlap(a, b) {
  // Sources are exempt from the no-overlap rule (per the existing
  // layout-discipline §Source nodes exempt from overlap check). Sources
  // sit at their cluster centroid — typically ON TOP of the recipe pin —
  // and render as a small icon on the recipe card, not as a separate node
  // demanding its own footprint. Pushing sources off-centroid would defeat
  // the cluster-centroid semantics.
  if (a.type === 'Source' || b.type === 'Source') return null;
  const ba = BBOX[a.type] ?? { w: 120, h: 40 };
  const bb = BBOX[b.type] ?? { w: 120, h: 40 };
  const px = (ba.w + bb.w) / 2 - Math.abs(a.x - b.x);
  const py = (ba.h + bb.h) / 2 - Math.abs(a.y - b.y);
  if (px <= 0 || py <= 0) return null;
  return { px, py };
}

// Parallel relaxation: accumulate desired displacement for every node from
// every overlapping pair in a single pass, then apply at end-of-pass with a
// damping factor. This avoids the oscillation that plagues sequential
// pair-by-pair resolution (where pushing A away from B can push A into C,
// then the A↔C resolution pushes A back into B). The damping factor < 1
// converges asymptotically; an explicit residual-overlap check exits the
// loop when separation is achieved.
// Hybrid relaxation: parallel passes with damping for the bulk-resolution
// phase (avoids the bouncing-into-each-other oscillation when a node
// overlaps multiple neighbours simultaneously), then sequential passes
// with full undamped push for the asymptotic tail (otherwise tiny
// residual overlaps shrink geometrically forever without strict
// separation).
const RESOLVER_CAP = 300;
const DAMPING = 0.5;
const EPSILON = 0.5; // minimum post-push separation (px)
let resolverPass = 0;
for (; resolverPass < RESOLVER_CAP; resolverPass++) {
  // First half of the budget: parallel relaxation (handles bulk overlap).
  // Second half: sequential full-push (kills the asymptotic tail).
  const sequential = resolverPass >= RESOLVER_CAP / 2;
  const damping = sequential ? 1.0 : DAMPING;

  if (sequential) {
    let any = false;
    for (let i = 0; i < sortedNodes.length; i++) {
      for (let j = i + 1; j < sortedNodes.length; j++) {
        const a = sortedNodes[i], b = sortedNodes[j];
        const ov = bboxOverlap(a, b);
        if (!ov) continue;
        any = true;
        // When ONE node is pinned, the other takes the full push (otherwise
        // half-pushes from one side leave residual overlap forever). When
        // BOTH are pinned, no push is possible — bail with a clear error.
        const aFreeX = a.fx == null, bFreeX = b.fx == null;
        const aFreeY = a.fy == null, bFreeY = b.fy == null;
        const pushX = ov.px <= ov.py;
        if (pushX) {
          if (!aFreeX && !bFreeX) {
            console.error(`layout-world: both nodes pinned and overlapping: ${a.id} ⟷ ${b.id}`);
            process.exit(1);
          }
          const dir = a.x <= b.x ? -1 : 1;
          const full = ov.px + EPSILON;
          const aShare = aFreeX && bFreeX ? 0.5 : aFreeX ? 1.0 : 0.0;
          const bShare = aFreeX && bFreeX ? 0.5 : bFreeX ? 1.0 : 0.0;
          if (aFreeX) a.x += dir * full * aShare;
          if (bFreeX) b.x -= dir * full * bShare;
        } else {
          if (!aFreeY && !bFreeY) {
            console.error(`layout-world: both nodes pinned and overlapping: ${a.id} ⟷ ${b.id}`);
            process.exit(1);
          }
          const dir = a.y <= b.y ? -1 : 1;
          const full = ov.py + EPSILON;
          const aShare = aFreeY && bFreeY ? 0.5 : aFreeY ? 1.0 : 0.0;
          const bShare = aFreeY && bFreeY ? 0.5 : bFreeY ? 1.0 : 0.0;
          if (aFreeY) a.y += dir * full * aShare;
          if (bFreeY) b.y -= dir * full * bShare;
        }
        clampToViewport(a);
        clampToViewport(b);
      }
    }
    if (!any) break;
  } else {
    const dx = new Map(sortedNodes.map((n) => [n.id, 0]));
    const dy = new Map(sortedNodes.map((n) => [n.id, 0]));
    let any = false;
    for (let i = 0; i < sortedNodes.length; i++) {
      for (let j = i + 1; j < sortedNodes.length; j++) {
        const a = sortedNodes[i], b = sortedNodes[j];
        const ov = bboxOverlap(a, b);
        if (!ov) continue;
        any = true;
        const pushX = ov.px <= ov.py;
        if (pushX) {
          const dir = a.x <= b.x ? -1 : 1;
          const half = (ov.px / 2 + EPSILON) * damping;
          if (a.fx == null) dx.set(a.id, dx.get(a.id) + dir * half);
          if (b.fx == null) dx.set(b.id, dx.get(b.id) - dir * half);
        } else {
          const dir = a.y <= b.y ? -1 : 1;
          const half = (ov.py / 2 + EPSILON) * damping;
          if (a.fy == null) dy.set(a.id, dy.get(a.id) + dir * half);
          if (b.fy == null) dy.set(b.id, dy.get(b.id) - dir * half);
        }
      }
    }
    if (!any) break;
    for (const n of sortedNodes) {
      if (n.fx == null) n.x += dx.get(n.id);
      if (n.fy == null) n.y += dy.get(n.id);
      clampToViewport(n);
    }
  }
}

if (resolverPass >= RESOLVER_CAP) {
  // List ALL residual overlaps, sorted by minimum penetration depth desc.
  const residuals = [];
  for (let i = 0; i < sortedNodes.length; i++) {
    for (let j = i + 1; j < sortedNodes.length; j++) {
      const a = sortedNodes[i], b = sortedNodes[j];
      const ov = bboxOverlap(a, b);
      if (!ov) continue;
      residuals.push({
        a: a.id, ax: a.x.toFixed(1), ay: a.y.toFixed(1),
        b: b.id, bx: b.x.toFixed(1), by: b.y.toFixed(1),
        px: ov.px, py: ov.py,
        aPinned: a.fx != null, bPinned: b.fx != null,
      });
    }
  }
  residuals.sort((x, y) => Math.min(y.px, y.py) - Math.min(x.px, x.py));
  console.error(`layout-world: post-pass jitter resolver did not converge in ${RESOLVER_CAP} iterations`);
  console.error(`  ${residuals.length} residual overlaps:`);
  for (const r of residuals.slice(0, 10)) {
    console.error(
      `    ${r.a}(${r.ax},${r.ay})${r.aPinned ? '*' : ''} ⟷ ${r.b}(${r.bx},${r.by})${r.bPinned ? '*' : ''}  px=${r.px.toFixed(1)} py=${r.py.toFixed(1)}`,
    );
  }
  console.error(`  (* = pinned)`);
  process.exit(1);
}

/* ----------------------------------------------------------------- */
/* derive canvas dimensions from settled layout                      */
/*                                                                   */
/* Canvas isn't hard-coded any more — it's the bbox of the settled  */
/* node cloud plus a uniform padding. Nodes are translated so the    */
/* min-corner of their bbox sits at (PAD, PAD). Result: no "walls"; */
/* the canvas grows to fit whatever the force pass produces.         */
/* ----------------------------------------------------------------- */

{
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const n of nodes) {
    const b = BBOX[n.type] ?? { w: 120, h: 40 };
    if (n.x - b.w / 2 < minX) minX = n.x - b.w / 2;
    if (n.x + b.w / 2 > maxX) maxX = n.x + b.w / 2;
    if (n.y - b.h / 2 < minY) minY = n.y - b.h / 2;
    if (n.y + b.h / 2 > maxY) maxY = n.y + b.h / 2;
  }
  // Translate so the bbox top-left sits at (PAD, PAD).
  const tx = VIEWPORT_PAD - minX;
  const ty = VIEWPORT_PAD - minY;
  for (const n of nodes) {
    n.x += tx;
    n.y += ty;
  }
  // Mutate CANVAS to the new derived dimensions (used by the output
  // header below + by downstream code that reads world.canvas).
  CANVAS.w = Math.round(maxX - minX + 2 * VIEWPORT_PAD);
  CANVAS.h = Math.round(maxY - minY + 2 * VIEWPORT_PAD);
}

/* ----------------------------------------------------------------- */
/* final integerise + canonical-coverage assertion                   */
/* ----------------------------------------------------------------- */

for (const n of nodes) {
  n.x = Math.round(n.x);
  n.y = Math.round(n.y);
}

for (const u of universe.nodes) {
  if (!CANONICAL_TYPES.has(u.type)) continue;
  if (!positionMap.has(u.id)) {
    console.error(`layout-world: canonical node missing from output: ${u.id}`);
    process.exit(1);
  }
}

/* ----------------------------------------------------------------- */
/* write                                                             */
/* ----------------------------------------------------------------- */

const universeHash = hash32(fs.readFileSync(universePath, 'utf-8'));
const out = {
  canvas: CANVAS,
  universeHash: `0x${universeHash.toString(16).padStart(8, '0')}`,
  seed: SEED,
  iterations: ITER,
  resolverPasses: resolverPass,
  positions: Object.fromEntries(
    nodes.map((n) => [n.id, { x: n.x, y: n.y }]),
  ),
};

const outPath = path.join(projectRoot, 'src/scenes/world.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(out, null, 2));

console.log(`wrote ${path.relative(projectRoot, outPath)}`);
console.log(`  canonical nodes: ${nodes.length}  (scaffold: ${scaffoldNodes.length})`);
console.log(`  phase 1 iters:   ${PHASE1_ITER}`);
console.log(`  phase 2 iters:   ${ITER}`);
console.log(`  resolver passes: ${resolverPass}`);
console.log(`  seed:            0x${SEED.toString(16)}`);
