/**
 * Connector panels — render Calendar / Pantry / ShoppingList / Budget as HTML
 * panels at canvas edges (NOT inside the SVG canvas alongside graph nodes).
 * Active only when scene.intent.connectors is non-empty (vignette D + E).
 *
 * Two icon variants ship side-by-side for A/B at lockup:
 *   - default ("chrome"): inline SVG line-art, theme-aware, zero asset weight
 *   - ?icons=asset:       generated chromakey PNGs from src/assets/generated/
 */
import { t } from '../../copy';
import { nodeById } from '../../data/loaders';
import { ConnectorIconChrome } from './ConnectorIcons';
import { ConnectorIconAsset } from './ConnectorIconAsset';

interface Props {
  connectorIds: string[];
  iconVariant?: 'chrome' | 'asset';
}

export function ConnectorPanels({ connectorIds, iconVariant = 'chrome' }: Props) {
  if (connectorIds.length === 0) return null;
  return (
    <div className="connector-strip" aria-label="external connectors">
      {connectorIds.map((id) => {
        const node = nodeById.get(id);
        if (!node) return null;
        return (
          <div key={id} className={`connector-panel connector-${node.type.toLowerCase()}`}>
            <div className="connector-icon-slot">
              {iconVariant === 'asset'
                ? <ConnectorIconAsset type={node.type} />
                : <ConnectorIconChrome type={node.type} />}
            </div>
            <div className="connector-type mono">{t(`nodes.type.${node.type}`)}</div>
            <div className="connector-name">{t(node.labelKey)}</div>
          </div>
        );
      })}
    </div>
  );
}
