/**
 * Near-fullscreen source-document rendering for vignette A's ingest beats.
 * Image asset loaded from src/assets/generated/<id>.png; chef attribution from
 * copy.en.json (NOT baked into the asset).
 *
 * - The image sits on top of a "card" — two stacked rounded <rect>s. The
 *   front rect (bg-3, 1px border) is the mount; a slightly-offset back
 *   rect a few px below creates a "physical document on a table" stack
 *   without an SVG filter (which clipped at small scales and was invisible
 *   on dark canvas because the floodColor was hard-coded black).
 * - Chef-chip centred horizontally beneath the image with a small inset (12px).
 * - Multiple source-cards per beat are supported by Canvas.tsx; each card is
 *   rendered with its own `position` (the centroid of its cluster). The
 *   optional `scale` prop lets dense beats render smaller cards.
 */
import { motion } from 'framer-motion';
import { maybe } from '../../copy';

interface Props {
  sourceId: string;
  chefKey?: string;
  position: { x: number; y: number };
  /** Multiplier on the default card size. Used by dense beats (3+ cards). */
  scale?: number;
}

// Asset imports — vite resolves and inlines as base64 in the singlefile build.
import handwritten from '../../assets/generated/handwritten-card.png';
import blog from '../../assets/generated/blog-screenshot.png';
import magazine from '../../assets/generated/magazine-spread.png';
import cookbook from '../../assets/generated/cookbook-page.png';
import tinned from '../../assets/generated/tinned-food-label.png';
import dietary from '../../assets/generated/dietary-guide.png';
import sisig from '../../assets/generated/sisig-youtube.png';
import stifado from '../../assets/generated/stifado-cookbook.png';
import chickpea from '../../assets/generated/chickpea-blog.png';
import pasta from '../../assets/generated/pasta-package.png';
import oliveOil from '../../assets/generated/olive-oil-bottle.png';

const ID_TO_ASSET: Record<string, string | undefined> = {
  'source-handwritten': handwritten,
  'source-blog': blog,
  'source-magazine': magazine,
  'source-cookbook': cookbook,
  'source-tinned': tinned,
  'source-dietary': dietary,
  'source-sisig-youtube': sisig,
  'source-stifado-cookbook': stifado,
  'source-chickpea-blog': chickpea,
  'source-pasta-package': pasta,
  'source-olive-oil-bottle': oliveOil,
};

const DEFAULT_W = 560;
const DEFAULT_H = 360;
const CHIP_INSET = 12;
// Card backdrop: rect a bit larger than the image (so a frame is visible
// around the image) + a second rect offset down-right behind it for the
// "stacked paper / shadow" effect. Both rects scale with the card.
const CARD_PAD = 14;          // padding between image and front-card edge
const CARD_OFFSET = 10;       // back-card offset from front-card (down + right)
const CARD_RADIUS = 8;        // corner radius for both rects

export function SourceCard({ sourceId, chefKey, position, scale = 1 }: Props) {
  const href = ID_TO_ASSET[sourceId];
  if (!href) return null;
  const chef = maybe(chefKey ?? null);
  const w = DEFAULT_W * scale;
  const h = DEFAULT_H * scale;
  const pad = CARD_PAD * scale;
  const offset = CARD_OFFSET * scale;
  const radius = CARD_RADIUS * scale;
  // Card frame coords: front-card surrounds the image by `pad` on each
  // side; back-card sits at front-card + (offset, offset). Drawn in
  // back-to-front order so the front card occludes the back one along
  // the top-left two edges, leaving the offset visible bottom-right.
  const frontX = position.x - w / 2 - pad;
  const frontY = position.y - h / 2 - pad;
  const frontW = w + pad * 2;
  const frontH = h + pad * 2;
  const imageBottom = position.y + h / 2;
  return (
    <motion.g
      key={sourceId}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
      className="source-card-layer"
      style={{ transformOrigin: `${position.x}px ${position.y}px` }}
    >
      <rect
        className="source-card-back"
        x={frontX + offset}
        y={frontY + offset}
        width={frontW}
        height={frontH}
        rx={radius}
      />
      <rect
        className="source-card-front"
        x={frontX}
        y={frontY}
        width={frontW}
        height={frontH}
        rx={radius}
      />
      <image
        className="source-card-image"
        href={href}
        x={position.x - w / 2}
        y={position.y - h / 2}
        width={w}
        height={h}
        preserveAspectRatio="xMidYMid meet"
      />
      {chef && (
        <g transform={`translate(${position.x},${imageBottom + pad + CHIP_INSET})`}>
          <rect
            className="chef-chip-bg"
            x={-(chef.length * 4 + 16)}
            y={-2}
            width={chef.length * 8 + 32}
            height={26}
            rx={13}
          />
          <text
            className="chef-chip-label mono"
            textAnchor="middle"
            dominantBaseline="middle"
            x={0}
            y={11}
          >
            {chef}
          </text>
        </g>
      )}
    </motion.g>
  );
}
