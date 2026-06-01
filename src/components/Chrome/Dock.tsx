import { maybe, t } from '../../copy';
import type { Beat, MoveCardIcon } from '../../types';

interface Props {
  beat: Beat;
}

export function Dock({ beat }: Props) {
  const dockKeys = beat.dockKeys ?? [];

  if (dockKeys.length === 0) {
    return (
      <aside className="chrome-dock empty-dock">
        <div className="dock-empty-message">{t('dock.empty')}</div>
      </aside>
    );
  }

  return (
    <aside className="chrome-dock">
      <div className="dock-body">
        {dockKeys.map((k, i) => {
          // Impact summary key (vignette C beat 4): two big-number cards
          // (Original / Optimised) + a saving badge. Renders as a single
          // dock element regardless of how the key is composed.
          if (k === 'c.impact.summary') {
            return <ImpactSummary key={i} />;
          }
          // Move-card key (vignette C process-optimised): a key whose value
          // is an object with .name / .body / .saving renders as a structured
          // card with an icon glyph matching the canvas mark.
          const cardIcon = moveCardIconFor(k);
          if (cardIcon) {
            return <MoveCard key={i} keyPath={k} icon={cardIcon} />;
          }
          // Vignette B suggestion-card key: any `b.answers.*` resolves to
          // an object with `.title` + `.action`. Renders as a uniform card
          // with title row + imperative action row (no separate hint text).
          if (k.startsWith('b.answers.')) {
            return <SuggestionCard key={i} keyPath={k} />;
          }
          const text = maybe(k);
          if (!text) return null;
          // Heuristic: first key in a group is a header.
          const isHeader = k.endsWith('Header') || k.endsWith('header');
          if (isHeader) return <h3 key={i} className="dock-header">{text}</h3>;
          return <div key={i} className="dock-row">{text}</div>;
        })}
      </div>
    </aside>
  );
}

/**
 * Vignette C beat 4 impact summary: two big-number cards (Original / Optimised)
 * + saving badge. The before/after canvas split-screen IS the comparison; this
 * dock element just states the numbers explicitly for the audience.
 */
function ImpactSummary() {
  const origLabel = maybe('c.impact.originalLabel') ?? 'Original';
  const origValue = maybe('c.impact.originalValue') ?? '';
  const optLabel = maybe('c.impact.optimisedLabel') ?? 'Optimised';
  const optValue = maybe('c.impact.optimisedValue') ?? '';
  const saving = maybe('c.impact.savingBadge') ?? '';
  return (
    <div className="dock-impact-summary">
      <div className="dock-row dock-row--impact dock-row--impact-original">
        <div className="dock-impact-label">{origLabel}</div>
        <div className="dock-impact-value mono">{origValue}</div>
      </div>
      <div className="dock-row dock-row--impact dock-row--impact-optimised">
        <div className="dock-impact-label">{optLabel}</div>
        <div className="dock-impact-value mono">{optValue}</div>
      </div>
      {saving && <div className="dock-impact-saving">{saving}</div>}
    </div>
  );
}

/**
 * Return the icon identifier for a dock key if it refers to one of the
 * vignette-C move cards (c.moves.parallelise / .substitute / .skip), else
 * null. Keeping the mapping here keeps Dock.tsx the single source of truth
 * for card-key recognition.
 */
function moveCardIconFor(key: string): MoveCardIcon | null {
  if (key === 'c.moves.parallelise') return 'parallelise';
  if (key === 'c.moves.substitute') return 'substitute';
  if (key === 'c.moves.skip') return 'skip';
  return null;
}

/**
 * Vignette B suggestion card. Each card carries a recipe title + an imperative
 * action line. Cards share uniform width + projection-readable typography (≥
 * 18px title, ≥ 16px action) so the audience reads from the back of the room.
 */
function SuggestionCard({ keyPath }: { keyPath: string }) {
  const title = maybe(`${keyPath}.title`);
  const action = maybe(`${keyPath}.action`);
  if (!title) return null;
  return (
    <div className="dock-row dock-row--suggestion">
      <div className="suggestion-title">{title}</div>
      {action && <div className="suggestion-action">{action}</div>}
    </div>
  );
}

function MoveCard({ keyPath, icon }: { keyPath: string; icon: MoveCardIcon }) {
  const name = maybe(`${keyPath}.name`);
  const body = maybe(`${keyPath}.body`);
  const saving = maybe(`${keyPath}.saving`);
  if (!name) return null;
  return (
    <div className={`dock-row dock-row--move dock-row--move-${icon}`}>
      <div className="dock-move-icon" aria-hidden>
        <MoveIcon kind={icon} />
      </div>
      <div className="dock-move-body">
        <div className="dock-move-name">{name}</div>
        {body && <div className="dock-move-text">{body}</div>}
      </div>
      {saving && <div className="dock-move-saving mono">{saving}</div>}
    </div>
  );
}

function MoveIcon({ kind }: { kind: MoveCardIcon }) {
  // 24×24 SVG primitives, no external assets. Stroke uses currentColor so
  // theming inherits from the surrounding card colour.
  switch (kind) {
    case 'parallelise':
      // Two horizontal lines stacked — two lanes sharing time.
      return (
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <line x1={3} y1={8} x2={21} y2={8} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
          <line x1={3} y1={16} x2={21} y2={16} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
      );
    case 'substitute':
      // Curved arrow loop — one thing swapped for another.
      return (
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <path
            d="M5 8h10a4 4 0 0 1 0 8h-2"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <polyline
            points="16,5 13,8 16,11"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );
    case 'skip':
      // Circle with diagonal strike — drop / forbid.
      return (
        <svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <circle cx={12} cy={12} r={9} stroke="currentColor" strokeWidth={2} fill="none" />
          <line x1={6} y1={6} x2={18} y2={18} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </svg>
      );
  }
}
