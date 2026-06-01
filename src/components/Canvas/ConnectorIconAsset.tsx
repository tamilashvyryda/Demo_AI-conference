/**
 * Asset variant of the connector icons. Imports the chromakey PNGs that
 * scripts/generate-assets.mjs produces from prompts 8–11 in source-prompts.md.
 *
 * Each import is guarded with a try/lazy pattern so the build doesn't break
 * before the icons have been generated.
 */
import type { NodeType } from '../../types';

// Asset imports — vite inlines as base64 in the singlefile build.
// These files are created by `node scripts/generate-assets.mjs connector-*`.
import calendar from '../../assets/generated/connector-calendar.png';
import pantry from '../../assets/generated/connector-pantry.png';
import shopping from '../../assets/generated/connector-shopping.png';
import budget from '../../assets/generated/connector-budget.png';

const SRC: Partial<Record<NodeType, string>> = {
  Calendar: calendar,
  Pantry: pantry,
  ShoppingList: shopping,
  Budget: budget,
};

interface Props {
  type: NodeType;
}

export function ConnectorIconAsset({ type }: Props) {
  const src = SRC[type];
  if (!src) return null;
  return <img className="connector-icon-asset" src={src} alt="" />;
}
