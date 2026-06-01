import { AnimatePresence, motion } from 'framer-motion';
import type { EdgePredicate, GraphEdge, Position } from '../../types';

interface Props {
  edges: GraphEdge[];
  positions: Record<string, Position>;
  edgesVisible: boolean;
  /**
   * Node ids treated as "dimmed" for this frame. Any edge with at least one
   * endpoint in this set renders with the `is-dimmed` class (grayscale +
   * lowered opacity) so the focal half/cluster reads as foreground.
   */
  dimmedNodeIds?: Set<string> | null;
  /**
   * Per-beat flag — when true, render a midpoint predicate-label on every
   * visible edge. Used by vignette A's scaffold-opener (and a couple of
   * other beats) to land the ontology / substitution vocabulary.
   */
  showLabels?: boolean;
  /**
   * When showLabels is true AND this list is non-null, only edges whose
   * predicate appears here get a label. Used by B's ask-clicked to label
   * ONLY the canSubstituteFor edge (not the usesIngredient edges).
   */
  labelPredicates?: EdgePredicate[] | null;
  /**
   * Multiplied into the rendered opacity of any edge whose endpoint is in
   * `dimmedNodeIds`. Default 1 (no extra fade). Drives the
   * `Beat.fadeNonFocalOnZoom` behaviour — Canvas passes `1 - zoomT` so
   * dimmed edges fade out in lockstep with the camera dive.
   */
  dimmedFadeOpacity?: number;
}

/**
 * Predicate → human-readable label for the showLabels render path. Kept
 * in sync with the canonical edge predicates per
 * openspec/specs/demo-experience §Predicate-label vocabulary.
 */
const PREDICATE_LABEL: Record<EdgePredicate, string> = {
  hasStep: 'has step',
  usesIngredient: 'uses',
  usesEquipment: 'uses',
  canSubstituteFor: 'substitute',
  governedBy: 'governed by',
  extractedFrom: 'from',
  branchesOn: 'branches on',
  isA: 'is a',
  uses: 'uses',
  hasSubstitution: 'swap',
  from: 'from',
  to: 'to',
  reason: 'because',
};

export function Edges({ edges, positions, edgesVisible, dimmedNodeIds, showLabels = false, labelPredicates = null, dimmedFadeOpacity = 1 }: Props) {
  const labelSet = labelPredicates ? new Set(labelPredicates) : null;
  return (
    <g className="edges-layer">
      <AnimatePresence>
        {edgesVisible &&
          edges.map((e) => {
            const a = positions[e.from];
            const b = positions[e.to];
            if (!a || !b) return null;
            const isDimmed =
              dimmedNodeIds !== null &&
              dimmedNodeIds !== undefined &&
              (dimmedNodeIds.has(e.from) || dimmedNodeIds.has(e.to));
            const key = `${e.from}->${e.to}-${e.predicate}`;
            const labelThis = showLabels && (labelSet === null || labelSet.has(e.predicate));
            // When fadeNonFocalOnZoom is active upstream, dimmed edges also
            // fade to invisible. Non-dimmed edges keep full opacity.
            const targetOpacity = isDimmed ? dimmedFadeOpacity : 1;
            return (
              <motion.g
                key={key}
                data-edge-from={e.from}
                data-edge-to={e.to}
                initial={{ opacity: 0 }}
                animate={{ opacity: targetOpacity }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: [0.4, 0, 0.2, 1] }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className={`edge predicate-${e.predicate}${isDimmed ? ' is-dimmed' : ''}`}
                />
                {labelThis && (
                  <EdgeLabel ax={a.x} ay={a.y} bx={b.x} by={b.y} text={PREDICATE_LABEL[e.predicate]} dimmed={isDimmed} />
                )}
              </motion.g>
            );
          })}
      </AnimatePresence>
    </g>
  );
}

/**
 * Edge-midpoint label with a small rect background so it reads over the
 * edge line + underlying nodes. Renders only when `showLabels` is true on
 * the active beat (per `Beat.showEdgeLabels`).
 */
function EdgeLabel({ ax, ay, bx, by, text, dimmed }: { ax: number; ay: number; bx: number; by: number; text: string; dimmed: boolean }) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  // Crude width estimate: ~6.5px per char at 12px mono.
  const w = Math.max(28, text.length * 6.5 + 10);
  const h = 16;
  return (
    <g className={`edge-label-group${dimmed ? ' is-dimmed' : ''}`}>
      <rect
        x={mx - w / 2}
        y={my - h / 2}
        width={w}
        height={h}
        rx={3}
        className="edge-label-bg"
      />
      <text
        x={mx}
        y={my + 4}
        textAnchor="middle"
        className="edge-label mono"
      >
        {text}
      </text>
    </g>
  );
}
