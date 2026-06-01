/**
 * SourceIcon — small always-visible affordance in a non-Source node's top-right.
 * Renders as a 14×14 circle with a tiny tick mark. Purely decorative; clicking
 * is wired by the parent component.
 */

interface Props {
  x: number;
  y: number;
  onClick?: () => void;
}

export function SourceIcon({ x, y, onClick }: Props) {
  return (
    <g
      className="source-icon"
      transform={`translate(${x},${y})`}
      onClick={onClick}
      role="button"
    >
      <circle r={8} className="source-icon-bg" />
      <text textAnchor="middle" dominantBaseline="central" className="source-icon-glyph">
        §
      </text>
    </g>
  );
}
