import { motion, AnimatePresence } from 'framer-motion';
import { maybe } from '../../copy';

interface Props {
  toastKey: string | null | undefined;
  ctaLabel?: string | null;
  onCta?: () => void;
}

export function ToastBar({ toastKey, ctaLabel, onCta }: Props) {
  const text = maybe(toastKey ?? null);
  if (!text) return null;
  return (
    <AnimatePresence>
      <motion.div
        className="toast-bar"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.36, ease: [0.4, 0, 0.2, 1] }}
      >
        <span className="toast-text">{text}</span>
        {ctaLabel && (
          <button type="button" className="toast-cta" onClick={onCta}>{ctaLabel}</button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
