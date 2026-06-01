/**
 * Top-centre prompt bar for vignettes B/C/D's typing-into-the-input rhythm.
 * Shown when a beat has a `prompt` key. In capture mode the prompt is pre-
 * filled; in stage mode it types character-by-character.
 */
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { maybe } from '../../copy';

interface Props {
  promptKey: string | null;
  ctaLabel: string | null;
  onAsk: () => void;
  beatId: string;
  typing: boolean;
}

const TYPING_MS = 1600;

export function PromptBar({ promptKey, ctaLabel, onAsk, beatId, typing }: Props) {
  const fullText = maybe(promptKey);
  const [typedChars, setTypedChars] = useState<number>(
    typing && fullText ? 0 : (fullText?.length ?? 0),
  );

  useEffect(() => {
    if (!typing || !fullText) {
      setTypedChars(fullText?.length ?? 0);
      return;
    }
    setTypedChars(0);
    const step = TYPING_MS / fullText.length;
    const id = window.setInterval(() => {
      setTypedChars((c) => {
        if (c >= fullText.length) {
          window.clearInterval(id);
          return c;
        }
        return c + 1;
      });
    }, step);
    return () => window.clearInterval(id);
  }, [promptKey, typing, beatId, fullText]);

  // Render when there's prompt text OR a standalone CTA (end-of-vignette
  // "Continue to next" surfaces here on beats that have no promptKey but DO
  // get the next-vignette CTA from App.tsx).
  if (!fullText && !ctaLabel) return null;

  const shown = fullText ? fullText.slice(0, typedChars) : '';
  const done = !fullText || typedChars >= fullText.length;

  return (
    <AnimatePresence>
      <motion.div
        className={`prompt-bar${fullText ? '' : ' prompt-bar-cta-only'}`}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
      >
        {fullText && (
          <div className="prompt-input mono">
            <span className="prompt-chevron" aria-hidden="true">›</span>
            {/* Text + caret in one span so the caret ALWAYS sits right
                after the last typed character — even when the prompt
                wraps across multiple lines. Separate-sibling caret would
                end up at the end of the flex line, not after the text. */}
            <span className="prompt-text">
              {shown}
              <span className="prompt-caret">▍</span>
            </span>
          </div>
        )}
        {done && ctaLabel && (
          <button type="button" className="prompt-cta" onClick={onAsk}>{ctaLabel}</button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
