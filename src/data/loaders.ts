import universeJson from './universe.json';
import sceneA from '../scenes/scene-a.json';
import sceneB from '../scenes/scene-b.json';
import sceneC from '../scenes/scene-c.json';
import sceneD from '../scenes/scene-d.json';
import sceneE from '../scenes/scene-e.json';
import worldJson from '../scenes/world.json';

import type {
  Universe,
  GraphNode,
  GraphEdge,
  Scene,
  Beat,
  Position,
  Camera,
  EdgePredicate,
  TimeAxisData,
  ChipInstance,
} from '../types';

export const universe = universeJson as unknown as Universe;
export const world = worldJson as unknown as {
  canvas: { w: number; h: number };
  positions: Record<string, Position>;
};

export const scenes: Scene[] = [sceneA, sceneB, sceneC, sceneD, sceneE] as unknown as Scene[];

export const nodeById = new Map<string, GraphNode>(universe.nodes.map((n) => [n.id, n]));
export const edges: GraphEdge[] = universe.edges;

/**
 * The home-position camera: the full canvas with a small focal padding.
 * Used as the mid-point of every cross-vignette transition so that each
 * vignette enters and exits through the world view.
 */
const WORLD_VIEW_PADDING = 60;
export const worldViewCamera: Camera = {
  viewBox: `${-WORLD_VIEW_PADDING} ${-WORLD_VIEW_PADDING} ${world.canvas.w + WORLD_VIEW_PADDING * 2} ${world.canvas.h + WORLD_VIEW_PADDING * 2}`,
};

/**
 * Canonical world set: every node in the universe whose type is in
 * CANONICAL_TYPES. Per layout-discipline §Canonical world set membership,
 * connector nodes (Calendar/Pantry/ShoppingList/Budget) are NOT part of
 * the canonical world — they render as separate `ConnectorPanels` chrome.
 *
 * Positions come from `world.json` (force-laid-out by
 * `scripts/layout-world.mjs` per `world-view-force-layout`). Bbox defaults
 * mirror `NATURAL_BBOX` in `scripts/layout-scenes.mjs` so chrome reads at
 * the same size everywhere.
 *
 * `DietaryRule` nodes are part of the canonical set (force-laid-out at
 * canonical positions) but rendered invisible until vignette E reveals
 * them (per `demo-experience §DietaryRule reveal is owned by the D → E
 * cadence`). The renderer reads `dietaryNodeIds` to gate visibility
 * separately from the visible-id list.
 */
const CANONICAL_NODE_TYPES = new Set<GraphNode['type']>([
  'Recipe', 'DietaryRule', 'Source', 'Step', 'Ingredient', 'Equipment',
  // Ontology layer (review-2-ontology):
  'Process', 'ProcessStep', 'Class', 'Tool', 'Substitution',
]);
const CANONICAL_BBOX: Partial<Record<GraphNode['type'], { w: number; h: number }>> = {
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
const CANONICAL_PREDICATES = new Set<EdgePredicate>([
  'governedBy', 'extractedFrom', 'hasStep', 'usesIngredient', 'usesEquipment',
  // Ontology layer (review-2-ontology):
  'isA', 'uses', 'hasSubstitution', 'from', 'to', 'reason',
]);

export const canonicalWorldNodeIds: string[] = universe.nodes
  .filter((n) => CANONICAL_NODE_TYPES.has(n.type))
  .map((n) => n.id);

export const dietaryNodeIds: string[] = universe.nodes
  .filter((n) => n.type === 'DietaryRule')
  .map((n) => n.id);

export const toolNodeIds: string[] = universe.nodes
  .filter((n) => n.type === 'Tool')
  .map((n) => n.id);

export const substitutionNodeIds: string[] = universe.nodes
  .filter((n) => n.type === 'Substitution')
  .map((n) => n.id);

const substitutionNodeIdSet = new Set(substitutionNodeIds);

/**
 * The ontology-scaffold node ids visible during vignette A. 7 nodes —
 * domain-process + proc-home-cooking + 4 ProcessSteps + class-recipe.
 * (class-dietary was dropped from the universe entirely per user
 * direction — dietary concept enters via the dietary-partner-vegetarian
 * instance in D-Adapt, with no class-anchor.) The scaffold is introduced
 * in A's `scaffold-opener` and stays visible through every subsequent A
 * beat so the audience watches recipes attach to the scaffold via `isA`
 * edges as they're ingested.
 */
const A_SCAFFOLD_IDS = [
  'domain-process',
  'proc-home-cooking',
  'pstep-procure',
  'pstep-plan',
  'pstep-prep',
  'pstep-cook',
  'class-recipe',
];

const dietaryNodeIdSet = new Set(dietaryNodeIds);
const toolNodeIdSet = new Set(toolNodeIds);

export function getCanonicalBbox(type: GraphNode['type']): { w: number; h: number } {
  return CANONICAL_BBOX[type] ?? { w: 120, h: 40 };
}

/**
 * Positions for every canonical node, read from `world.json` + bbox
 * defaults. Used by `worldView: true` beats (via `resolveFrame`) and by
 * the cadence midpoint paint.
 */
export const canonicalWorldPositions: Record<string, Position> = (() => {
  const out: Record<string, Position> = {};
  for (const id of canonicalWorldNodeIds) {
    const wp = world.positions[id];
    if (!wp) continue;
    const node = nodeByIdFromUniverse(id);
    const bbox = node ? getCanonicalBbox(node.type) : { w: 120, h: 40 };
    out[id] = { x: wp.x, y: wp.y, w: bbox.w, h: bbox.h };
  }
  return out;
})();

/**
 * Cadence-default visible node set: every canonical node EXCEPT dietary,
 * Tools, and Substitution instances. Dietary is hidden until D-Adapt
 * reveals it; Tools are hidden until E-Automate reveals them; Substitutions
 * are added by D-Adapt's `substituted` beat and should not appear in any
 * other vignette's world view. Cadence midpoint paint always excludes
 * all three regardless of destination vignette.
 */
export const cadenceWorldNodeIds: string[] = canonicalWorldNodeIds.filter(
  (id) => !dietaryNodeIdSet.has(id) && !toolNodeIdSet.has(id) && !substitutionNodeIdSet.has(id),
);

const cadenceVisSet = new Set(cadenceWorldNodeIds);

/**
 * Structural edges among canonical nodes (used at the cadence midpoint
 * and at every `worldView: true` beat). Includes the per-recipe chain
 * (hasStep / usesIngredient / usesEquipment) so the audience reads the
 * full structural skeleton of the graph at world scale.
 *
 * NOTE: edges with at least one DietaryRule endpoint are filtered against
 * `cadenceVisSet` here so they don't appear during cadence; the runtime
 * filters again per-beat against the active visible set.
 */
export const cadenceWorldVisibleEdges: GraphEdge[] = universe.edges.filter(
  (e) => CANONICAL_PREDICATES.has(e.predicate) && cadenceVisSet.has(e.from) && cadenceVisSet.has(e.to),
);

/**
 * Full canonical edge set (used inside vignette E where dietary is
 * visible, AND as the edge pool at every `worldView: true` beat — the
 * per-beat visible-edge filter then intersects with the beat's visible
 * node set).
 */
const canonicalVisSet = new Set(canonicalWorldNodeIds);
export const canonicalWorldVisibleEdges: GraphEdge[] = universe.edges.filter(
  (e) => CANONICAL_PREDICATES.has(e.predicate) && canonicalVisSet.has(e.from) && canonicalVisSet.has(e.to),
);

// Back-compat aliases: prior code (cadence override in use-scene-state)
// imported these names from when the canonical set was Recipe+Dietary+Source.
// Re-exported here so the upgrade lands without touching every consumer.
export const worldViewNodeIds = cadenceWorldNodeIds;
export const worldViewPositions = canonicalWorldPositions;
export const worldViewVisibleEdges = cadenceWorldVisibleEdges;

function nodeByIdFromUniverse(id: string): GraphNode | undefined {
  return universe.nodes.find((n) => n.id === id);
}

export function sceneById(id: string): Scene {
  const s = scenes.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scene: ${id}`);
  return s;
}

export interface ResolvedFrame {
  scene: Scene;
  beat: Beat;
  beatIndex: number;
  positions: Record<string, Position>;
  camera: Camera;
  visibleNodeIds: string[];
  visibleEdges: GraphEdge[];
  highlightedIds: Set<string>;
  visiblePredicates: Set<EdgePredicate>;
  connectorIds: string[];
  /** Centroid of the extracted-cluster the source-card sits on top of (vignette A). */
  sourceCardPosition: { x: number; y: number } | null;
  /**
   * Resolved source-cards for this beat. Empty array when the beat carries
   * neither `sourceCard` nor `sourceCards`. Otherwise one entry per card,
   * with the absolute canvas position the card should render at and an
   * optional `scale` multiplier (default 1; <1 for dense multi-card beats).
   */
  sourceCards: Array<{
    sourceId: string;
    chefKey?: string;
    position: { x: number; y: number };
    scale: number;
  }>;
  /**
   * Process time-axis tick data when the scene is a process layout. For
   * `impact-shown` style beats, contains both the current (compressed) and
   * the original axis so the renderer can draw dual end labels.
   */
  timeAxis: TimeAxisData | null;
  /** Original (un-overridden) time axis — only present when in a process beat with stepOverrides. */
  timeAxisOriginal: TimeAxisData | null;
  /**
   * Target viewBox the camera spring should animate to during this beat's
   * typing animation. Derived from `beat.focalCluster` at build time.
   * Null when the beat has no zoom-during-typing intent.
   */
  zoomTarget: Camera | null;
  /**
   * Node ids in the focal cluster for this beat. Renderer applies an
   * `is-dimmed` class to visible non-focal nodes. Null when the beat doesn't
   * specify a focus.
   */
  focalClusterIds: Set<string> | null;
  /**
   * Split-screen comparison layout for vignette C's impact beat. When
   * present, the Canvas renders TWO process compositions stacked vertically:
   * the `top` half (original process, dimmed) and the `bottom` half
   * (optimised process, full colour), each with its own time axis.
   *
   * Position keys are SUFFIXED with `__top` / `__bottom` to namespace each
   * half's per-node positions and avoid collision in the position map.
   */
  splitScreen: {
    top: Record<string, Position>;
    bottom: Record<string, Position>;
    /**
     * SHARED time axis positioned above the top half. Both halves use the
     * same pxPerMin so the optimised half visually compresses. The bottom
     * half does NOT carry its own axis.
     */
    topAxis: TimeAxisData;
  } | null;
  /**
   * Per-step chip instances (Ingredient / Equipment). The SAME nodeId may
   * appear in multiple instances when several steps reference it. The
   * Canvas renders one chip per instance and one straight edge from each
   * chip back to its owning step.
   */
  chipInstances: ChipInstance[];
  /**
   * For `worldView=true` beats with a `zoomTarget`, the per-node
   * (from, to) deltas the renderer interpolates in lockstep with the
   * post-pause camera spring. `from*` reads from canonical world position;
   * `to*` reads from the NEXT beat's resolved position. Only nodes
   * visible at BOTH beats appear in this map; the runtime fades in / out
   * the rest via AnimatePresence.
   *
   * Precomputed by `scripts/layout-scenes.mjs`; null for beats that
   * have no `worldView+focalCluster+zoomTarget` combination.
   */
  nodeZoomTransitions: Record<
    string,
    { fromX: number; fromY: number; toX: number; toY: number; fromW: number; fromH: number; toW: number; toH: number }
  > | null;
  /**
   * Per-beat flag — when true, the renderer paints each visible edge with
   * a midpoint label (predicateLabel lookup). Used by vignette A's
   * scaffold-opener + D-Adapt's substituted beat to land the ontology /
   * substitution vocabulary. Default false.
   */
  showEdgeLabels: boolean;
  /**
   * Optional predicate filter for edge labels. When non-null AND
   * showEdgeLabels is true, only edges whose predicate is in this list
   * receive a label. When null, every visible edge gets a label.
   */
  edgeLabelPredicates: EdgePredicate[] | null;
  /**
   * E-Automate beat 3 (`take-actions`): action cards streamed into the
   * right-edge `StreamingContextPanel`. Each entry pulses its named Tool
   * as the card mounts. iconKey selects the bundled PNG; title/subtitle
   * keys resolve against `copy.en.json`. Empty array when the beat
   * declares no cards.
   */
  actionCards: Array<{
    toolId: string;
    iconKey: 'calendar' | 'shopping';
    titleKey: string;
    subtitleKey: string;
  }>;
  /**
   * Inverse of `fadeNonFocalOnZoom` — when true the renderer fades
   * non-focal nodes/edges IN (0→1) on beat mount instead of OUT (1→0)
   * during a zoom. Used by E's `read-context` to reveal the full
   * canonical world that beat 1's scaffold-only opener left out.
   */
  revealNonFocalOnMount: boolean;
  /**
   * E-Automate beat 2 (`read-context`): node ids that pulse sequentially.
   * Empty array when the beat declares no pulse sequence.
   */
  pulseSequence: string[];
  /**
   * E-Automate beat 2 (`read-context`): streaming side-panel content lines.
   * Empty array when the beat declares no streaming context.
   */
  streamingContextLines: string[];
}

export function resolveFrame(sceneId: string, beatIndex: number): ResolvedFrame {
  const scene = sceneById(sceneId);
  const safeIndex = Math.max(0, Math.min(scene.beats.length - 1, beatIndex));
  const beat = scene.beats[safeIndex];

  // Position resolution:
  //
  // worldView=true beats render at CANONICAL positions only — scene-level
  // `overrides.positions` does NOT apply (per layout-discipline §Per-scene
  // layout reflow allowed: "World view beats use canonical positions").
  // The `beatPositions[beat.id]` overlay (e.g. process scenes' world-view
  // step placements) still applies because layout-scenes.mjs has already
  // populated it with canonical positions for those beats.
  //
  // Non-worldView beats keep the existing base + override + beatOverlay
  // resolution path (per the same spec scenario "Subgraph relaxation").
  const base = (scene.computed?.positions ?? {}) as Record<string, Position>;
  const beatPositions =
    (scene.computed?.beatPositions ?? {}) as Record<string, Record<string, Position>>;
  const beatOverlay = beatPositions[beat.id];
  const positions: Record<string, Position> = beat.worldView
    ? { ...canonicalWorldPositions, ...(beatOverlay ?? {}) }
    : (() => {
        const overrides = (scene.overrides?.positions ?? {}) as Record<string, Partial<Position>>;
        const p: Record<string, Position> = { ...base };
        for (const [id, ovr] of Object.entries(overrides)) {
          p[id] = { ...(p[id] ?? { x: 0, y: 0 }), ...ovr } as Position;
        }
        if (beatOverlay) {
          for (const [id, q] of Object.entries(beatOverlay)) {
            p[id] = q;
          }
        }
        return p;
      })();

  const cameras = (scene.computed?.cameras ?? {}) as Record<string, Camera>;
  const camera: Camera =
    scene.overrides?.camera as Camera ??
    cameras[beat.id] ??
    cameras['default'] ??
    { viewBox: `0 0 ${world.canvas.w} ${world.canvas.h}` };

  const intentVisible = scene.intent.visibleNodes ?? [];
  const beatVisibleRaw = beat.visibleNodes === undefined || beat.visibleNodes === null
    ? intentVisible
    : beat.visibleNodes;
  const connectorIds = scene.intent.connectors ?? [];
  const isProcessScene = scene.intent.layout.kind === 'process';
  // worldView=true beats: visibility logic.
  //
  // DEFAULT (beat.visibleNodes null/empty): render the canonical visible
  // set — B/C/D openers paint cadenceWorldNodeIds (canonical minus dietary
  // + tools); vignette E paints canonicalWorldNodeIds (everything).
  // Per-beat focal curation moves to `focalCluster` (dims via `is-dimmed`).
  //
  // EXPLICIT (beat.visibleNodes is a non-empty list): respect it. Used by
  // vignette A's `scaffold-opener` which intentionally shows ONLY the
  // ontology scaffold (8 nodes) — full canonical reveal happens at A's
  // `finalise` beat instead. Without this branch the scaffold-opener
  // would paint all 100+ canonical nodes and the audience would see no
  // distinguishable scaffold.
  const hasExplicitVisible = Array.isArray(beat.visibleNodes) && beat.visibleNodes.length > 0;
  let canonicalBeatVisible = beat.worldView && !hasExplicitVisible
    ? (scene.id === 'e' ? canonicalWorldNodeIds : cadenceWorldNodeIds)
    : beatVisibleRaw;

  // Vignette A: the ontology scaffold introduced in the scaffold-opener
  // stays visible across every subsequent beat (per user direction — the
  // pre-universe scaffold remains as the audience watches specific recipes
  // attach to it via isA edges). Skip the scaffold-opener itself (which
  // already lists exactly the scaffold).
  if (scene.id === 'a' && beat.id !== 'scaffold-opener') {
    const merged = new Set<string>(canonicalBeatVisible);
    for (const id of A_SCAFFOLD_IDS) merged.add(id);
    canonicalBeatVisible = Array.from(merged);
  }
  // For process scenes, chip-type nodes (Ingredient + Equipment) render via
  // chipInstances (per-step repeats), NOT via the standard visibleNodeIds
  // pipeline that would render a single instance per node id. Strip them so
  // the renderer doesn't double-paint the first instance — but only when
  // the process beat is NOT a worldView opener (worldView beats want
  // ingredients + equipment to render as graph nodes at canonical positions,
  // not as chips around steps).
  const hideNodesSet = new Set(beat.hideNodes ?? []);
  const visibleNodeIds = canonicalBeatVisible.filter((id) => {
    if (connectorIds.includes(id)) return false;
    if (hideNodesSet.has(id)) return false;
    if (isProcessScene && !beat.worldView) {
      const n = nodeById.get(id);
      if (n?.type === 'Ingredient' || n?.type === 'Equipment') return false;
    }
    return true;
  });

  // worldView=true beats render the full canonical edge set among visible
  // nodes (per layout-discipline §World-view beats render structural edges).
  // Per-beat `visiblePredicates` is ignored for these beats; the canonical
  // structural set is the authoritative filter.
  const visiblePredicates = beat.worldView
    ? new Set(CANONICAL_PREDICATES)
    : new Set(
        (beat.visiblePredicates ?? scene.intent.visiblePredicates ?? []) as EdgePredicate[],
      );
  // Vignette A non-opener beats: the scaffold is now in the visible set
  // (per A_SCAFFOLD_IDS merge above). Add `isA`, `hasStep`, `uses` to the
  // beat's visiblePredicates so the scaffold's structural edges (plus the
  // newly-ingested recipes' isA edges to class-recipe) actually render.
  // ALSO add `usesIngredient` + `usesEquipment` so step → ingredient and
  // step → equipment edges render after each *-extract beat reveals the
  // recipe's chain (per user direction — A beat 2 was showing nodes but
  // no edges connecting steps to ingredients/equipment).
  if (scene.id === 'a' && beat.id !== 'scaffold-opener') {
    visiblePredicates.add('isA');
    visiblePredicates.add('hasStep');
    visiblePredicates.add('uses');
    visiblePredicates.add('usesIngredient');
    visiblePredicates.add('usesEquipment');
  }

  const visSet = new Set(visibleNodeIds);
  // Per-beat equipment substitution (vignette C optimised): tracked so the
  // edge filter drops the step's ORIGINAL equipment edge (chipInstances
  // emits the substituted-equipment chip + edge).
  const substitutedEquipmentByStep = new Map<string, string>();
  if (beat.stepOverrides) {
    for (const [stepId, ovr] of Object.entries(beat.stepOverrides)) {
      if (ovr.equipment) substitutedEquipmentByStep.set(stepId, ovr.equipment);
    }
  }
  // For process beats, step→chip edges are NOT drawn through the standard
  // edges pipeline. The Canvas's chip-instance layer renders one straight
  // edge per chip instance back to its owning step — that way each repeat
  // of (say) eq-dutch-oven has its own short edge to the right step,
  // instead of one phantom edge to the first-instance position.
  const visibleEdges: GraphEdge[] = edges.filter((e) => {
    if (!visiblePredicates.has(e.predicate)) return false;
    if (!visSet.has(e.from) || !visSet.has(e.to)) return false;
    if (
      isProcessScene &&
      (e.predicate === 'usesIngredient' || e.predicate === 'usesEquipment') &&
      nodeById.get(e.from)?.type === 'Step'
    ) {
      // Step→chip edges in process layout are owned by chipInstances.
      return false;
    }
    return true;
  });

  const highlightedIds = new Set<string>([
    ...(scene.intent.highlights ?? []),
    ...(beat.highlight ?? []),
  ]);

  const sourceCardPositions =
    (scene.computed?.sourceCardPositions ?? {}) as Record<string, { x: number; y: number }>;
  const sourceCardPositionsMulti =
    (scene.computed?.sourceCardPositionsMulti ?? {}) as Record<string, Record<string, { x: number; y: number }>>;
  const sourceCardPosition = beat.sourceCard
    ? sourceCardPositions[beat.id] ?? null
    : null;

  // Resolve sourceCards: either a single `sourceCard` or a `sourceCards` array.
  const sourceCards: ResolvedFrame['sourceCards'] = [];
  if (beat.sourceCard) {
    const pos = sourceCardPositions[beat.id]
      ?? worldPositionForSource(beat.sourceCard.sourceId);
    sourceCards.push({
      sourceId: beat.sourceCard.sourceId,
      chefKey: beat.sourceCard.chefKey,
      position: pos,
      scale: 1,
    });
  } else if (beat.sourceCards && beat.sourceCards.length > 0) {
    const perBeatMap = sourceCardPositionsMulti[beat.id] ?? {};
    // Smaller scale for dense beats so multiple cards fit on screen.
    const scale = beat.sourceCards.length >= 4 ? 0.55 : 0.7;
    for (const sc of beat.sourceCards) {
      const pos = perBeatMap[sc.sourceId] ?? worldPositionForSource(sc.sourceId);
      sourceCards.push({
        sourceId: sc.sourceId,
        chefKey: sc.chefKey,
        position: pos,
        scale,
      });
    }
  }

  const timeAxisMap =
    (scene.computed?.timeAxis ?? {}) as Record<string, TimeAxisData>;
  const timeAxis: TimeAxisData | null =
    scene.intent.layout.kind === 'process'
      ? timeAxisMap[beat.id] ?? timeAxisMap['default'] ?? null
      : null;
  // Original axis: only meaningful when the current beat overrides steps.
  const timeAxisOriginal: TimeAxisData | null =
    timeAxis && beat.stepOverrides ? timeAxisMap['default'] ?? null : null;

  const zoomTargets =
    (scene.computed?.zoomTargets ?? {}) as Record<string, Camera>;
  const zoomTarget: Camera | null = zoomTargets[beat.id] ?? null;
  const focalClusterIds: Set<string> | null =
    beat.focalCluster && beat.focalCluster.length > 0
      ? new Set(beat.focalCluster)
      : null;

  // Split-screen overlay: when the beat is flagged splitScreen and the
  // layout pass populated computed.splitScreen[beat.id], expose both halves
  // + the SHARED top axis to the renderer. The Canvas renders both halves
  // simultaneously, top dimmed (original) and bottom full colour (optimised),
  // both reading off the same shared time scale.
  const splitScreenMap =
    (scene.computed?.splitScreen ?? {}) as Record<string, { top: Record<string, Position>; bottom: Record<string, Position> }>;
  const splitScreenAxesMap =
    (scene.computed?.splitScreenAxes ?? {}) as Record<string, { top: TimeAxisData }>;
  const splitScreen: ResolvedFrame['splitScreen'] =
    beat.splitScreen && splitScreenMap[beat.id] && splitScreenAxesMap[beat.id]
      ? {
          top: splitScreenMap[beat.id].top,
          bottom: splitScreenMap[beat.id].bottom,
          topAxis: splitScreenAxesMap[beat.id].top,
        }
      : null;

  // Chip instances: per-step Ingredient + Equipment placements. Per-beat
  // overlay falls back to the `default` set when the beat has no override.
  const chipInstancesMap =
    (scene.computed?.chipInstances ?? {}) as Record<string, ChipInstance[]>;
  let chipInstances: ChipInstance[] = [];
  if (isProcessScene && !beat.worldView) {
    chipInstances = chipInstancesMap[beat.id] ?? chipInstancesMap['default'] ?? [];
    // Filter to only those chips whose nodeId is in the beat's visible set,
    // so the beat's per-beat visibility (e.g. process-optimised dropping
    // eq-dutch-oven) actually hides them.
    const beatVisSet = new Set(beatVisibleRaw);
    chipInstances = chipInstances.filter((inst) => beatVisSet.has(inst.nodeId));
  }

  // Per-beat node-zoom transitions: precomputed (fromX, fromY, toX, toY,
  // fromW, fromH, toW, toH) deltas for nodes shared between THIS beat (a
  // worldView+focalCluster+zoomTarget combo) and the NEXT beat. The runtime
  // interpolates these in lockstep with the post-pause camera spring per
  // layout-discipline §Zoom-from-worldview node interpolation is precomputed.
  const nodeZoomTransitionsMap =
    (scene.computed?.nodeZoomTransitions ?? {}) as Record<
      string,
      Record<
        string,
        { fromX: number; fromY: number; toX: number; toY: number; fromW: number; fromH: number; toW: number; toH: number }
      >
    >;
  const nodeZoomTransitions = nodeZoomTransitionsMap[beat.id] ?? null;

  const showEdgeLabels = beat.showEdgeLabels === true;
  const edgeLabelPredicates: EdgePredicate[] | null = beat.edgeLabelPredicates ?? null;

  const actionCards = beat.actionCards ?? [];
  const pulseSequence = beat.pulseSequence ?? [];
  const streamingContextLines = beat.streamingContextLines ?? [];
  const revealNonFocalOnMount = beat.revealNonFocalOnMount === true;

  return {
    scene,
    beat,
    beatIndex: safeIndex,
    positions,
    camera,
    visibleNodeIds,
    visibleEdges,
    highlightedIds,
    visiblePredicates,
    connectorIds,
    sourceCardPosition,
    sourceCards,
    timeAxis,
    timeAxisOriginal,
    zoomTarget,
    focalClusterIds,
    splitScreen,
    chipInstances,
    nodeZoomTransitions,
    showEdgeLabels,
    edgeLabelPredicates,
    actionCards,
    pulseSequence,
    streamingContextLines,
    revealNonFocalOnMount,
  };
}

function worldPositionForSource(sourceId: string): { x: number; y: number } {
  const p = world.positions[sourceId];
  return p ?? { x: world.canvas.w / 2, y: world.canvas.h / 2 };
}
