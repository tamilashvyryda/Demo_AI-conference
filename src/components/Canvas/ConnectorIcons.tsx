/**
 * Chrome-SVG variant of the connector icons. Pure stroked line-art that picks
 * up its colour from the surrounding `var(--accent-4)` token. Matched in shape
 * to the image-gen prompts in scripts/source-prompts.md sections 8–11.
 */
import type { NodeType } from '../../types';

interface Props {
  type: NodeType;
}

export function ConnectorIconChrome({ type }: Props) {
  switch (type) {
    case 'Calendar':
      return (
        <svg viewBox="0 0 40 40" className="connector-icon-chrome" aria-hidden="true">
          <rect x="6" y="9" width="28" height="25" rx="2" />
          <line x1="10" y1="6" x2="10" y2="12" />
          <line x1="30" y1="6" x2="30" y2="12" />
          <line x1="6" y1="15" x2="34" y2="15" />
          <circle className="connector-icon-dot" cx="22" cy="24" r="2" />
        </svg>
      );
    case 'Pantry':
      return (
        <svg viewBox="0 0 40 40" className="connector-icon-chrome" aria-hidden="true">
          <rect x="9" y="6" width="22" height="30" rx="1" />
          <line x1="20" y1="6" x2="20" y2="36" />
          <circle cx="17" cy="20" r="0.8" />
          <circle cx="23" cy="20" r="0.8" />
          <line x1="9" y1="16" x2="31" y2="16" />
          <line x1="9" y1="26" x2="31" y2="26" />
        </svg>
      );
    case 'ShoppingList':
      return (
        <svg viewBox="0 0 40 40" className="connector-icon-chrome" aria-hidden="true">
          <rect x="8" y="9" width="24" height="27" rx="1.5" />
          <rect x="15" y="5" width="10" height="6" rx="1" />
          <rect x="12" y="16" width="3" height="3" />
          <line x1="18" y1="17.5" x2="28" y2="17.5" />
          <rect x="12" y="22" width="3" height="3" />
          <line x1="18" y1="23.5" x2="28" y2="23.5" />
          <rect x="12" y="28" width="3" height="3" className="connector-icon-empty" />
          <line x1="18" y1="29.5" x2="28" y2="29.5" />
        </svg>
      );
    case 'Budget':
      return (
        <svg viewBox="0 0 40 40" className="connector-icon-chrome" aria-hidden="true">
          <rect x="6" y="11" width="28" height="20" rx="2" />
          <line x1="13" y1="26" x2="13" y2="20" />
          <line x1="20" y1="26" x2="20" y2="17" />
          <line x1="27" y1="26" x2="27" y2="14" />
        </svg>
      );
    default:
      return null;
  }
}
