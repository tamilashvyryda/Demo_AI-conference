/**
 * types.ts — the closed type vocabulary the renderer + scripts agree on.
 *
 * Universe: graph data. Scenes: per-vignette layout + visibility.
 * Copy: every visible string.
 */

export type NodeType =
  | 'Recipe'
  | 'Step'
  | 'Ingredient'
  | 'Equipment'
  | 'DietaryRule'
  | 'Source'
  // Ontology layer added by review-2-ontology: gives the audience a visible
  // representation of "cooking is a process, recipes are processes, the
  // agent talks to external tools" — see openspec/specs/domain-model.
  | 'Process'
  | 'ProcessStep'
  | 'Class'
  | 'Tool'
  | 'Substitution'
  // Legacy connector types — kept in NodeType for back-compat during the
  // migration but no longer used (Tool nodes replace them as graph members).
  | 'Calendar'
  | 'Pantry'
  | 'ShoppingList'
  | 'Budget';

export type EdgePredicate =
  | 'hasStep'
  | 'usesIngredient'
  | 'usesEquipment'
  | 'canSubstituteFor'
  | 'governedBy'
  | 'extractedFrom'
  | 'branchesOn'
  // Ontology layer predicates (review-2-ontology):
  | 'isA'
  | 'uses'
  | 'hasSubstitution'
  | 'from'
  | 'to'
  | 'reason';

export type LayoutKind = 'organic' | 'process' | 'radial';
export type Detail = 'world' | 'subgraph' | 'inspector';

// --- node shapes -----------------------------------------------------------

export interface BaseNode {
  id: string;
  type: NodeType;
  /** Copy key for the audience-visible label of this node. */
  labelKey: string;
}

export interface RecipeNode extends BaseNode {
  type: 'Recipe';
  meta?: { steps: number; ingredients: number; duration?: number };
}

export interface StepNode extends BaseNode {
  type: 'Step';
  /** Copy key for full instruction text (process view). `labelKey` carries the short pill text. */
  nameFullKey: string;
  /** Step duration in minutes. Drives process layout x. */
  duration: number;
  /** Process layout slot: which horizontal lane this step sits in. */
  lane?: number;
  /** Process layout slot: when this step starts (minutes). */
  tStart?: number;
  /** Which recipe this step belongs to (denormalised for fast layout). */
  recipe: string;
}

export interface IngredientNode extends BaseNode {
  type: 'Ingredient';
}

export interface EquipmentNode extends BaseNode {
  type: 'Equipment';
}

export interface DietaryRuleNode extends BaseNode {
  type: 'DietaryRule';
}

export interface SourceNode extends BaseNode {
  type: 'Source';
  /** Tone tag from copy (e.g. b.label, c.label). */
  kind?: string;
  /** Asset id matching src/assets/generated/<id>.png; absent for external systems. */
  asset?: string;
}

export interface ConnectorNode extends BaseNode {
  type: 'Calendar' | 'Pantry' | 'ShoppingList' | 'Budget';
}

// Ontology layer nodes (review-2-ontology). Process / ProcessStep / Class are
// abstraction-level scaffold nodes; Tool represents an external system
// integration point in the graph; Substitution is a reified context-bearing
// substitution (carries explicit edges to recipe + from + to + reason).
export interface ProcessNode extends BaseNode {
  type: 'Process';
}
export interface ProcessStepNode extends BaseNode {
  type: 'ProcessStep';
}
export interface ClassNode extends BaseNode {
  type: 'Class';
}
export interface ToolNode extends BaseNode {
  type: 'Tool';
  /** Short integration description the agent uses when picking the tool. NOT external state. */
  meta?: { description?: string };
}
export interface SubstitutionNode extends BaseNode {
  type: 'Substitution';
}

export type GraphNode =
  | RecipeNode
  | StepNode
  | IngredientNode
  | EquipmentNode
  | DietaryRuleNode
  | SourceNode
  | ProcessNode
  | ProcessStepNode
  | ClassNode
  | ToolNode
  | SubstitutionNode
  | ConnectorNode;

// --- edge shapes -----------------------------------------------------------

export interface BaseEdge {
  from: string;
  to: string;
  predicate: EdgePredicate;
}

export interface SubstitutionEdge extends BaseEdge {
  predicate: 'canSubstituteFor';
  /** Which dietary rule the substitution is valid under. */
  context: 'vegan-only' | 'vegetarian-only' | 'gluten-free-only' | 'general';
}

export type GraphEdge = BaseEdge | SubstitutionEdge;

// --- universe --------------------------------------------------------------

export interface Universe {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// --- scenes ----------------------------------------------------------------

export interface Position { x: number; y: number; w?: number; h?: number; }
export interface Camera { viewBox: string; zoom?: number; }

export interface SceneIntent {
  detail: Detail;
  layout: { kind: LayoutKind; anchor?: string };
  visibleNodes: string[];
  visiblePredicates: EdgePredicate[];
  highlights?: string[];
  focalPadding?: number;
  /** Connector ids (Calendar / Pantry / ShoppingList / Budget) rendered as edge panels, not in the SVG graph. */
  connectors?: string[];
}

export interface SceneComputed {
  positions: Record<string, Position>;
  /** Keyed by beat id; the special `default` key applies when no beat-specific framing exists. */
  cameras: Record<string, Camera>;
  /** Keyed by beat id; centroid of the source-card cluster for vignette A source beats. */
  sourceCardPositions?: Record<string, { x: number; y: number }>;
  /** Keyed by beat id; per-source positions for multi-source ingest beats. */
  sourceCardPositionsMulti?: Record<string, Record<string, { x: number; y: number }>>;
  /**
   * Per-beat position overlays for process scenes whose beats carry
   * `stepOverrides` (per-step duration / lane edits). Layered on top of the
   * base `positions` map when the matching beat is active so that variable-
   * width step boxes contract/expand and parallelised lanes animate.
   */
  beatPositions?: Record<string, Record<string, Position>>;
  /**
   * Per-beat time-axis tick positions for the process composition. The
   * `default` key applies to beats with no stepOverrides; each overridden
   * beat gets its own entry with re-computed cumulative ticks.
   */
  timeAxis?: Record<string, TimeAxisData>;
  /**
   * Per-beat target viewBox the camera spring animates toward during the
   * beat's typing animation. Derived from `beat.focalCluster` at build time.
   */
  zoomTargets?: Record<string, Camera>;
  /**
   * Per-beat split-screen position overlays. Used by vignette C's impact
   * beat to render two process compositions simultaneously: `top` holds the
   * original process layout (dimmed) shifted into the upper half of the
   * canvas, `bottom` holds the optimised process layout (full colour) in
   * the lower half. Both halves share ONE time axis (see `splitScreenAxes`,
   * top entry only).
   */
  splitScreen?: Record<string, { top: Record<string, Position>; bottom: Record<string, Position> }>;
  /**
   * Per-beat time-axis data for split-screen beats. Only the `top` axis is
   * populated — both halves share this shared scale, positioned above the
   * top half so the audience reads one timeline that the optimised half
   * proportionally compresses against.
   */
  splitScreenAxes?: Record<string, { top: TimeAxisData }>;
  /**
   * Per-beat per-step chip instances. Replaces the single-position chip
   * placement so the SAME node id (e.g. eq-dutch-oven) can appear under
   * multiple steps that reference it. Each entry carries the owning step id
   * (for the edge endpoint) and the underlying node id (for label lookup).
   * The `default` key applies to process beats that have no stepOverrides.
   */
  chipInstances?: Record<string, ChipInstance[]>;
  /**
   * Per-beat node-zoom transitions. For each beat with
   * `worldView+focalCluster+zoomTarget`, lists the (from, to) coords for
   * every node visible at BOTH that beat AND the next beat. The runtime
   * lerps these in lockstep with the camera spring during the zoom-from-
   * worldview phase (per layout-discipline §Zoom-from-worldview node
   * interpolation is precomputed).
   */
  nodeZoomTransitions?: Record<
    string,
    Record<
      string,
      { fromX: number; fromY: number; toX: number; toY: number; fromW: number; fromH: number; toW: number; toH: number }
    >
  >;
}

/**
 * One placement of an Ingredient or Equipment chip under a specific step.
 * Same nodeId may appear in many ChipInstances (one per step that uses it).
 */
export interface ChipInstance {
  /** Owning step id — drives the chip→step edge endpoint. */
  stepId: string;
  /** Underlying universe node id — drives the chip's label + type. */
  nodeId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /**
   * Per visual-system §Equipment-substitution dual-render in C: when a
   * step has its equipment substituted (`stepOverrides.equipment`), the
   * layout emits BOTH the substitute (full opacity) AND the original
   * equipment (marked `dimmed: true`). The renderer applies `is-dimmed`
   * to chips carrying this flag.
   */
  dimmed?: boolean;
}

export interface TimeAxisTick {
  minute: number;
  x: number;
}

export interface TimeAxisData {
  ticks: TimeAxisTick[];
  totalMinutes: number;
  endX: number;
  axisY: number;
}

export interface SceneOverrides {
  positions?: Record<string, Partial<Position>>;
  camera?: Partial<Camera>;
}

export interface Beat {
  id: string;
  /** Copy key for the primary CTA, or null if no advance affordance from this beat. */
  ctaKey?: string | null;
  /** Optional copy keys appended into the right-hand dock when this beat is active. */
  dockKeys?: string[];
  /** Which nodes are highlighted in this beat (subset of intent.visibleNodes). */
  highlight?: string[];
  /** Per-beat predicate filter (overrides intent.visiblePredicates if present). */
  visiblePredicates?: EdgePredicate[];
  /** Per-beat visible-node override (rarely used; intent.visibleNodes is the default). */
  visibleNodes?: string[];
  /** Per-beat camera override (e.g. vignette-A pans between sources). */
  camera?: Camera;
  /** Per-beat scene-graph overrides for source-document near-fullscreen rendering. */
  sourceCard?: { sourceId: string; chefKey?: string };
  /**
   * Multi-source variant for dense ingest beats (vignette A beats 3 and 4).
   * When set, the renderer draws one source-card per entry side by side, each
   * anchored to its respective cluster centroid. `sourceCard` and `sourceCards`
   * are mutually exclusive.
   */
  sourceCards?: Array<{ sourceId: string; chefKey?: string }>;
  /** Optional notification toast for vignette-E intro. */
  toastKey?: string;
  /** Diagnostic exemption for layout-lint (max-density beats during hand-tune). */
  lintSkip?: boolean;
  /**
   * Flags this beat as the cumulative zoomed-out world view. The renderer
   * draws structural edges; layout-lint relaxes overlap / clearance / count.
   */
  worldView?: boolean;
  /**
   * Per-beat overrides for individual Step nodes in process layouts. Used by
   * vignette C's optimisation beats: parallelise (lane: 1), substitute
   * (duration + equipment change), skip (state: 'skip'). The layout script
   * recomputes widths/x positions per beat; the renderer reads `state` +
   * `equipment` to swap chip content + add accent outlines / strike-through.
   */
  stepOverrides?: Record<string, StepOverride>;
  /**
   * Node ids that form the "focal cluster" for this beat. Non-focal visible
   * nodes render with an `is-dimmed` opacity class. Used by vignette C's
   * world-view opener to foreground the bolognese subgraph.
   */
  focalCluster?: string[];
  /**
   * Target viewBox the camera spring should animate TO during this beat's
   * typing animation. Used by vignette C's opener to zoom from world to the
   * bolognese cluster while the prompt types. The renderer reads this on
   * mount of a typing beat and starts a spring from the static camera toward
   * `zoomTarget`. Absent on non-typing beats.
   */
  zoomTarget?: Camera;
  /**
   * Marks a beat as a split-screen before/after process comparison. The
   * layout script computes two sets of step positions (top = original,
   * bottom = optimised) into `scene.computed.splitScreen[beat.id]`, and
   * the Canvas renders both halves with independent time axes. Used by
   * vignette C's impact beat.
   */
  splitScreen?: boolean;
  /**
   * When true, the renderer paints each visible edge with a midpoint label
   * (per-predicate string from the predicateLabel map). Used by vignette
   * A's `scaffold-opener` to land the ontology vocabulary (isA / hasStep /
   * uses) and by D-Adapt's `substituted` beat to land the substitution
   * vocabulary (hasSubstitution / from / to / reason). Default false; once
   * a beat with this flag advances to a beat without it, labels fade out.
   */
  showEdgeLabels?: boolean;
  /**
   * When set alongside `showEdgeLabels: true`, restricts labelled edges
   * to those whose predicate appears in this list. Used by B's `ask-clicked`
   * to label only the `canSubstituteFor` substitution edge between fennel
   * and celery without labelling the 3 `usesIngredient` edges from recipes.
   * When absent (and `showEdgeLabels` is true), every visible edge gets a label.
   */
  edgeLabelPredicates?: EdgePredicate[];
  /**
   * Per-beat node-id exclusion list. Subtracts from the resolved visible
   * set AFTER the canonical-fallback. Used to hide specific nodes (e.g.
   * source-cookbook during C's world-opener zoom into bolognese) without
   * curating the full visibleNodes list by hand.
   */
  hideNodes?: string[];
  /**
   * Visual treatment applied to nodes listed in `highlight`. `'attention'`
   * triggers a subtle stroke-width pulse loop (~2s) — used by D-Adapt's
   * `classified` beat to draw the eye to the 3 meat recipes that need
   * substitution. Defaults to the standard `is-highlighted` glow.
   */
  highlightStyle?: 'attention';
  /**
   * E-Automate beat 3 (`take-actions`): action cards streaming into the
   * right-edge `StreamingContextPanel`. Each entry pulses its named Tool
   * node as the card mounts. iconKey selects which bundled app-icon PNG
   * to render in the card (registry has `calendar` + `shopping`); the
   * title + subtitle copy keys resolve against `copy.en.json` at render
   * time. Order in the array = visible order in the sidebar; renderer
   * mounts one card per 400 ms.
   */
  actionCards?: Array<{
    toolId: string;
    iconKey: 'calendar' | 'shopping';
    titleKey: string;
    subtitleKey: string;
  }>;
  /**
   * E-Automate beat 2 (`read-context`): node ids that pulse sequentially as
   * the agent "reads" them from the graph. Each named node receives a brief
   * scale + opacity loop (~600ms) with ~400ms stagger between starts. Pulse
   * fires on first beat-mount only; re-renders don't re-fire.
   */
  pulseSequence?: string[];
  /**
   * E-Automate beat 2 (`read-context`): one line per data point the agent
   * collected from a tool/source. Rendered into a `StreamingContextPanel`
   * on the canvas right edge; lines stream in one per ~400ms.
   */
  streamingContextLines?: string[];
  /**
   * When true on a `worldView + zoomTarget` beat, suppresses
   * nodeZoomTransitions generation so nodes stay at canonical positions
   * while the camera zooms. Used by vignette C's `world-opener` which
   * should zoom only — the rearrangement to timeline layout moves to the
   * subsequent `process-original` beat per the C beat-split.
   */
  noNodeRearrange?: boolean;
  /**
   * When true on a beat with a focalCluster + zoomTarget, every visible node
   * NOT in the focal cluster (and every edge with at least one such endpoint)
   * opacity-fades to 0 in lockstep with the zoom progress. By the time the
   * camera spring settles, only the focal cluster remains painted. Used by
   * B's `world-opener` to dissolve the cadence-world background as the
   * camera dives into the 5-node recipes+ingredients subgraph that beat 2
   * will reveal.
   */
  fadeNonFocalOnZoom?: boolean;
  /**
   * Inverse of `fadeNonFocalOnZoom`: when true on a beat with a
   * focalCluster, every visible node NOT in the focal cluster (and every
   * edge with at least one such endpoint) opacity-fades IN from 0 to 1
   * over ~800ms on beat mount. Used by E's `read-context` to reveal the
   * full canonical world as the agent "now sees the whole graph" — beat 1
   * ended on a scaffold-only state; beat 2 mounts and the recipes / etc.
   * fade in around the existing scaffold + Tools.
   *
   * SHALL NOT be set simultaneously with `fadeNonFocalOnZoom` on the
   * same beat.
   */
  revealNonFocalOnMount?: boolean;
  /**
   * Per-beat position overrides — survives `npm run layout:scenes`. The
   * build script merges these into `computed.beatPositions[beat.id]` AND
   * uses them when sizing the beat's zoom-target viewBox. Use when a single
   * beat needs a node moved without affecting the canonical layout or
   * sibling beats (e.g. D's `substituted` lifts dietary-partner-vegetarian
   * up next to bolognese so the substitution story reads as one tight
   * cluster).
   */
  positionOverrides?: Record<string, { x: number; y: number; w?: number; h?: number }>;
}

/**
 * Per-step edits scoped to a single beat. Covers vignette C's three
 * optimisation moves (parallelise / substitute / skip).
 */
export interface StepOverride {
  /** Overrides the universe step's duration (drives box width). */
  duration?: number;
  /** Moves the step to a different lane (0 = main, 1 = above for parallel). */
  lane?: number;
  /**
   * Overrides the universe step's tStart (minutes from process start). Used
   * by vignette C's parallelise move to position the pasta step so it OVERLAPS
   * the post-substitute simmer's last N minutes (rather than starting at
   * the universe-canonical tStart 143).
   */
  tStart?: number;
  /** Equipment chip override — substitute mark. References an Equipment node id. */
  equipment?: string;
  /** Visual state for this step in this beat. */
  state?: 'skip' | 'substitute' | 'parallelise';
}

export interface Scene {
  id: string;
  title: string; // copy key
  intent: SceneIntent;
  computed: SceneComputed;
  overrides?: SceneOverrides;
  beats: Beat[];
}

// --- copy ------------------------------------------------------------------

export type CopyTree = { [k: string]: string | CopyTree };

// --- dock move card vocabulary (vignette C optimised) --------------------

/** One optimisation move rendered as a structured dock card. */
export type MoveCardIcon = 'parallelise' | 'substitute' | 'skip';

// --- action vocabulary (dock cards, CTAs) ---------------------------------

export type Action =
  | { kind: 'advanceBeat' }
  | { kind: 'jumpVignette'; vignette: string }
  | { kind: 'flipTheme' }
  | { kind: 'noop' };
