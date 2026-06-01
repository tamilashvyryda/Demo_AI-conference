/**
 * Right-edge chrome panel for vignette E beats 2 + 3. Renders in the DOM
 * (NOT inside the SVG canvas), so pan/zoom on the graph leaves it alone.
 * Mounted by App.tsx into the chrome's right column.
 *
 * Two content modes (one per beat — never both in the same render):
 *   - `lines`:        beat 2 (`read-context`). Dot-prefix context cards
 *                     streaming top-to-bottom, one per pulse, copy-key
 *                     driven. Conversational agent narration.
 *   - `actionCards`:  beat 3 (`take-actions`). Icon + title + subtitle
 *                     cards, one per ~400ms, each pulse fires its
 *                     `toolId` Tool as the card mounts.
 *
 * Both modes auto-scroll so the newest card pins to the bottom; older
 * cards scroll off the top once the panel fills.
 */
import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { t } from '../../copy';
import calendarIcon from '../../assets/generated/app-icon-calendar.png';
import shoppingIcon from '../../assets/generated/app-icon-shopping.png';

const ICON_MAP: Record<'calendar' | 'shopping', string> = {
  calendar: calendarIcon,
  shopping: shoppingIcon,
};

export interface ActionCard {
  toolId: string;
  iconKey: 'calendar' | 'shopping';
  titleKey: string;
  subtitleKey: string;
}

interface Props {
  /** Beat 2 mode: copy keys for the dot-prefix context cards. */
  lines?: string[];
  /** Beat 3 mode: icon+title+subtitle action cards. */
  actionCards?: ActionCard[];
  /** Optional pulse dispatcher for beat 2 — called as each line mounts. */
  onLineMount?: (lineKey: string, index: number) => void;
  /** Optional pulse dispatcher for beat 3 — called as each card mounts. */
  onCardMount?: (card: ActionCard, index: number) => void;
  /** Called when the LAST card in the sequence has finished its slot. */
  onComplete?: () => void;
}

// Context lines stream in slowly (one per beat for narration); action
// cards stream in fast (notification-style).
//
// 2400 ms per context line buys: ~500 ms for the line text to fade in,
// ~1.2 s for the edge-flow animation to complete in full, then ~700 ms
// of pause before the next line appears. Every flow animation finishes
// visibly before the next one starts.
//
// Special case: line 0 is the silent "Gathering context…" header which
// has NO flow animation, so its tail-pause can be shorter — the next
// line (first real read) fires after HEADER_PAUSE_MS, not the full
// STAGGER_MS_LINES.
const STAGGER_MS_LINES = 2400;
const HEADER_PAUSE_MS = 1200; // pause after the gathering header (50% of normal)
const STAGGER_MS_ACTIONS = 400;

function lineDelayMs(i: number): number {
  if (i <= 0) return 0;
  return HEADER_PAUSE_MS + (i - 1) * STAGGER_MS_LINES;
}

export function StreamingContextPanel({
  lines,
  actionCards,
  onLineMount,
  onCardMount,
  onComplete,
}: Props) {
  const mode = actionCards && actionCards.length > 0 ? 'actions' : 'lines';
  const stagger = mode === 'actions' ? STAGGER_MS_ACTIONS : STAGGER_MS_LINES;
  const total = mode === 'actions' ? actionCards!.length : (lines?.length ?? 0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Auto-scroll to bottom after every render so the newest card stays pinned.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  });
  // Action-cards mode (beat 3): per-card pulse callbacks at the slots.
  useEffect(() => {
    if (mode !== 'actions' || !actionCards) return;
    const timers: number[] = [];
    for (let i = 0; i < actionCards.length; i++) {
      timers.push(window.setTimeout(() => {
        onCardMount?.(actionCards[i], i);
      }, i * STAGGER_MS_ACTIONS));
    }
    if (onComplete) {
      timers.push(window.setTimeout(onComplete, actionCards.length * STAGGER_MS_ACTIONS));
    }
    return () => { for (const id of timers) window.clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, actionCards?.length]);
  // Lines mode (beat 2): per-line pulse callbacks at the (slower) slots.
  useEffect(() => {
    if (mode !== 'lines' || !lines) return;
    const timers: number[] = [];
    for (let i = 0; i < lines.length; i++) {
      timers.push(window.setTimeout(() => {
        onLineMount?.(lines[i], i);
      }, lineDelayMs(i)));
    }
    return () => { for (const id of timers) window.clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, lines?.length]);

  if (total === 0) return null;

  const headerKey = mode === 'actions' ? 'e.actionPanel.header' : 'e.contextPanel.header';
  return (
    <aside className="streaming-context-panel">
      <div className="streaming-context-header mono">{t(headerKey)}</div>
      <div className="streaming-context-scroll" ref={scrollRef}>
        {mode === 'lines' && (
          <ul className="streaming-context-lines">
            {lines!.map((key, i) => (
              <motion.li
                key={`${i}-${key}`}
                className="streaming-context-line"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.5,
                  delay: lineDelayMs(i) / 1000,
                  ease: [0.4, 0, 0.2, 1],
                }}
              >
                <span className="context-dot" aria-hidden="true" />
                {t(key)}
              </motion.li>
            ))}
          </ul>
        )}
        {mode === 'actions' && (
          <ul className="streaming-action-cards">
            {actionCards!.map((card, i) => (
              <motion.li
                key={`${i}-${card.titleKey}`}
                className="streaming-action-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.32,
                  delay: (i * stagger) / 1000,
                  ease: [0.4, 0, 0.2, 1],
                }}
              >
                <img
                  className="action-card-icon"
                  src={ICON_MAP[card.iconKey]}
                  alt=""
                  aria-hidden="true"
                />
                <div className="action-card-text">
                  <div className="action-card-title">{t(card.titleKey)}</div>
                  <div className="action-card-subtitle">{t(card.subtitleKey)}</div>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
