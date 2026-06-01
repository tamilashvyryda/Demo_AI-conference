/**
 * Per-type node renderers. Each reads:
 *   - position from props (looked up from scene.computed.positions in parent)
 *   - label/copy via t(node.labelKey)
 *   - styling via CSS classes that map to tokens.css custom properties
 *
 * Source icon affordance appears on every non-Source node at the top-right
 * corner.
 */
import { motion } from 'framer-motion';
import { t } from '../../../copy';
import type { GraphNode, Position, StepNode as StepNodeT, StepOverride } from '../../../types';
import { SourceIcon } from './SourceIcon';

interface Props {
  node: GraphNode;
  position: Position;
  highlighted: boolean;
  detail: 'world' | 'subgraph' | 'inspector';
  onSourceClick?: () => void;
  /** Per-beat overrides applied to a Step node (process layout). */
  stepOverride?: StepOverride;
  /** Dimmed when this node isn't in the current beat's focal cluster. */
  dimmed?: boolean;
  /**
   * Optional visual variant for the highlight. `'attention'` triggers a
   * subtle stroke-width pulse loop instead of the default glow. Used by
   * D-Adapt's `classified` beat to point at the 3 meat recipes.
   */
  highlightStyle?: 'attention';
  /**
   * Skip framer-motion's 480ms x/y tween. Use this when the parent is
   * already driving the position via per-frame interpolation
   * (`nodeZoomTransitions` lerp): the default tween starts a NEW 480ms
   * animation on every interpolation tick, so the rendered node lags
   * the lerped target by ~480ms and detaches from edges that read the
   * lerped coords directly. With this flag the transform is applied
   * instantly via an SVG attribute and edges + nodes stay in lockstep.
   */
  noPositionAnimate?: boolean;
}

export function NodeView({ node, position, highlighted, detail, onSourceClick, stepOverride, dimmed, highlightStyle, noPositionAnimate }: Props) {
  const { x, y } = position;
  const highlightClass = highlighted
    ? highlightStyle === 'attention' ? ' is-attention' : ' is-highlighted'
    : '';
  const className = `node-group type-${node.type}${highlightClass}${dimmed ? ' is-dimmed' : ''}`;
  const inner = (
    <>
      {renderShape(node, position, detail, stepOverride)}
      {node.type !== 'Source' && (
        <SourceIcon
          x={(position.w ?? defaultDim(node).w) / 2 - 6}
          y={-(position.h ?? defaultDim(node).h) / 2 + 6}
          onClick={onSourceClick}
        />
      )}
    </>
  );
  if (noPositionAnimate) {
    // Instant per-frame position via SVG transform; no motion tween. Used
    // when the parent drives the node through `nodeZoomTransitions` lerp.
    return (
      <g
        className={className}
        data-node-id={node.id}
        data-node-type={node.type}
        transform={`translate(${x} ${y})`}
      >
        {inner}
      </g>
    );
  }
  return (
    <motion.g
      className={className}
      data-node-id={node.id}
      data-node-type={node.type}
      initial={false}
      animate={{ x, y }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.48, ease: [0.4, 0, 0.2, 1] }}
    >
      {inner}
    </motion.g>
  );
}

function defaultDim(node: GraphNode): { w: number; h: number } {
  switch (node.type) {
    case 'Recipe':       return { w: 200, h: 56 };
    case 'Step':         return { w: 116, h: 26 };
    case 'Ingredient':   return { w: 96,  h: 28 };
    case 'Equipment':    return { w: 116, h: 28 };
    case 'DietaryRule':  return { w: 116, h: 32 };
    case 'Source':       return { w: 88,  h: 26 };
    // Ontology layer (review-2-ontology):
    case 'Process':      return { w: 200, h: 56 };
    case 'ProcessStep':  return { w: 160, h: 44 };
    case 'Class':        return { w: 140, h: 40 };
    case 'Tool':         return { w: 140, h: 56 };
    case 'Substitution': return { w: 120, h: 32 };
    default:             return { w: 140, h: 60 };
  }
}

function renderShape(
  node: GraphNode,
  pos: Position,
  detail: 'world' | 'subgraph' | 'inspector',
  stepOverride?: StepOverride,
) {
  const dim = { w: pos.w ?? defaultDim(node).w, h: pos.h ?? defaultDim(node).h };
  const label = t(node.labelKey);

  switch (node.type) {
    case 'Recipe':
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={8}
            className="node-shape recipe-card"
          />
          <text x={0} y={detail === 'world' ? 4 : -6} textAnchor="middle" className="node-label recipe-label">
            {label}
          </text>
          {detail !== 'world' && node.meta && (
            <text x={0} y={14} textAnchor="middle" className="node-meta mono">
              {node.meta.steps}-step · {node.meta.ingredients}-ing · {node.meta.duration ?? '?'} min
            </text>
          )}
        </g>
      );

    case 'Step': {
      const step = node as StepNodeT;
      const isProcess = (pos.h ?? 0) > 60;  // process layout uses tall step boxes
      if (isProcess) {
        return renderProcessStep(step, dim, stepOverride);
      }
      // World-view pill
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={dim.h / 2}
            className="node-shape step-pill"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label step-pill-label">
            {label}
          </text>
        </g>
      );
    }

    case 'Ingredient':
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={dim.h / 2}
            className="node-shape ingredient-pill"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label">
            {label}
          </text>
        </g>
      );

    case 'Equipment':
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={4}
            className="node-shape equipment-tag"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label mono">
            {label}
          </text>
        </g>
      );

    case 'DietaryRule':
      return (
        <g>
          <polygon
            points={hexPoints(dim.w, dim.h)}
            className="node-shape dietary-hex"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label dietary-label">
            {label}
          </text>
        </g>
      );

    case 'Source':
      return (
        <g>
          <circle r={dim.h / 2 + 2} className="node-shape source-dot" />
          <text x={dim.h / 2 + 8} y={4} className="node-label source-label">
            {label}
          </text>
        </g>
      );

    // Ontology layer (review-2-ontology). Distinct shapes per type so the
    // audience reads abstraction level (process vs class vs tool vs reified
    // substitution) at a glance.

    case 'Process':
      // Outlined rounded rectangle with a DOUBLE border.
      return (
        <g>
          <rect
            x={-dim.w / 2 - 3}
            y={-dim.h / 2 - 3}
            width={dim.w + 6}
            height={dim.h + 6}
            rx={10}
            className="node-shape process-frame-outer"
          />
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={8}
            className="node-shape process-frame-inner"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label process-label">
            {label}
          </text>
        </g>
      );

    case 'ProcessStep':
      // Filled rounded rectangle, accent-2 background.
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={6}
            className="node-shape process-step-box"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label process-step-label">
            {label}
          </text>
        </g>
      );

    case 'Class':
      // Outlined rounded rectangle with a DASHED border.
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={8}
            className="node-shape class-frame"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label class-label">
            {label}
          </text>
        </g>
      );

    case 'Tool':
      // Rectangle with a small notch clipped from the top-right corner
      // (app-card silhouette).
      return (
        <g>
          <path
            d={toolCardPath(dim.w, dim.h)}
            className="node-shape tool-card"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label tool-label">
            {label}
          </text>
        </g>
      );

    case 'Substitution':
      // Rounded chip with swap-arrow glyph.
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={dim.h / 2}
            className="node-shape substitution-chip"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label substitution-label mono">
            {`↔ ${label}`}
          </text>
        </g>
      );

    default:
      return (
        <g>
          <rect
            x={-dim.w / 2}
            y={-dim.h / 2}
            width={dim.w}
            height={dim.h}
            rx={6}
            className="node-shape connector-panel"
          />
          <text x={0} y={4} textAnchor="middle" className="node-label">
            {label}
          </text>
        </g>
      );
  }
}

/**
 * Rounded rectangle path with a small triangular notch clipped from the
 * top-right corner — Tool node silhouette suggesting an "app card with a
 * corner badge". Notch is 14px wide and 14px tall along the corner.
 */
function toolCardPath(w: number, h: number): string {
  const left = -w / 2;
  const right = w / 2;
  const top = -h / 2;
  const bottom = h / 2;
  const r = 6;
  const notch = 14;
  return [
    `M ${left + r} ${top}`,
    `L ${right - notch} ${top}`,
    `L ${right} ${top + notch}`,
    `L ${right} ${bottom - r}`,
    `Q ${right} ${bottom} ${right - r} ${bottom}`,
    `L ${left + r} ${bottom}`,
    `Q ${left} ${bottom} ${left} ${bottom - r}`,
    `L ${left} ${top + r}`,
    `Q ${left} ${top} ${left + r} ${top}`,
    'Z',
  ].join(' ');
}

function hexPoints(w: number, h: number): string {
  const inset = h / 2;
  const pts = [
    [-w / 2 + inset, -h / 2],
    [w / 2 - inset, -h / 2],
    [w / 2, 0],
    [w / 2 - inset, h / 2],
    [-w / 2 + inset, h / 2],
    [-w / 2, 0],
  ];
  return pts.map((p) => p.join(',')).join(' ');
}

function sequenceNumberOf(step: StepNodeT): string {
  const m = step.labelKey.match(/\.(?:pf|bol|cap|apf|ts)(\d+)\./);
  return m ? m[1] : '·';
}

/**
 * Process-view step box: variable-width rect + numeral + body + duration.
 * Ingredients + equipment render as SEPARATE graph nodes on the labels lane
 * below this box (not as chips inside) — see scripts/layout-scenes.mjs.
 * Per-beat `stepOverride` may swap the visible duration / add an accent
 * outline (substitute) / strike-through the body (skip).
 */
function renderProcessStep(step: StepNodeT, dim: { w: number; h: number }, ovr?: StepOverride) {
  const effectiveDuration = ovr?.duration ?? step.duration;

  const stateClass =
    ovr?.state === 'skip'
      ? ' is-skip'
      : ovr?.state === 'substitute'
        ? ' is-substitute'
        : ovr?.state === 'parallelise'
          ? ' is-parallelise'
          : '';
  const bodyClass = ovr?.state === 'skip' ? ' is-strikethrough' : '';

  // Two-line body wrap: split into up-to-two tspans on the cleanest word
  // boundary near the middle. Uses a per-100px char budget heuristic so
  // short-duration boxes (~96 px wide) wrap aggressively, wide boxes (560
  // px) keep their body in one line.
  const bodyText = t(step.labelKey).replace(/^\d+\s·\s/, '');
  const charsPerPx = 0.12; // empirical: 17px Roboto ≈ 0.12 chars/px
  // Leave inner left/right padding (14 + 12 px) for body.
  const innerWidth = dim.w - 14 - 12;
  const charBudget = Math.max(8, Math.floor(innerWidth * charsPerPx));
  const lines = wrapToTwoLines(bodyText, charBudget);
  const bodyX = -dim.w / 2 + 14;
  const bodyY = -dim.h / 2 + 70;
  const lineHeight = 20;

  return (
    <g className={`step-process${stateClass}`}>
      <rect
        x={-dim.w / 2}
        y={-dim.h / 2}
        width={dim.w}
        height={dim.h}
        rx={6}
        className="node-shape step-process-box"
      />
      <text x={-dim.w / 2 + 14} y={-dim.h / 2 + 50} className="step-numeral">
        {sequenceNumberOf(step)}
      </text>
      <text x={bodyX} y={bodyY} className={`step-process-body${bodyClass}`}>
        {lines.map((ln, i) => (
          <tspan key={i} x={bodyX} dy={i === 0 ? 0 : lineHeight}>
            {ln}
          </tspan>
        ))}
      </text>
      <text
        x={dim.w / 2 - 10}
        y={-dim.h / 2 + 26}
        textAnchor="end"
        className="step-duration mono"
      >
        {`${effectiveDuration} min`}
      </text>
    </g>
  );
}

/**
 * Split `text` into at most 2 lines that each fit within `charBudget`
 * characters, breaking on word boundaries. If the first line still overflows
 * after greedy packing, truncate with an ellipsis. The second line truncates
 * similarly. Spec: body never overflows the box; never overlaps the numeral
 * or duration meta.
 */
function wrapToTwoLines(text: string, charBudget: number): string[] {
  if (text.length <= charBudget) return [text];
  const words = text.split(/\s+/);
  let line1 = '';
  let i = 0;
  for (; i < words.length; i++) {
    const next = line1 ? line1 + ' ' + words[i] : words[i];
    if (next.length > charBudget) break;
    line1 = next;
  }
  // If even the first word didn't fit, hard-truncate.
  if (i === 0) {
    return [truncate(words[0], charBudget)];
  }
  const rest = words.slice(i).join(' ');
  if (rest.length <= charBudget) return [line1, rest];
  return [line1, truncate(rest, charBudget)];
}

function truncate(s: string, budget: number): string {
  if (s.length <= budget) return s;
  if (budget <= 1) return '…';
  return s.slice(0, Math.max(1, budget - 1)) + '…';
}
