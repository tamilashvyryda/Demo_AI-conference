import { scenes } from '../../data/loaders';
import { t } from '../../copy';

interface Props {
  activeId: string;
  onJump: (id: string) => void;
}

const ONTOLOGY_TYPES = [
  'Recipe',
  'Step',
  'Ingredient',
  'Equipment',
  'DietaryRule',
  'Source',
] as const;

export function Sidebar({ activeId, onJump }: Props) {
  return (
    <aside className="chrome-sidebar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true" />
        <div className="brand-name">{t('chrome.brand')}</div>
      </div>

      <nav className="sidebar-section">
        <div className="sidebar-header">{t('chrome.sidebar.vignettesHeader')}</div>
        <ul className="vignette-list">
          {scenes.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className={`vignette-item${s.id === activeId ? ' active' : ''}`}
                onClick={() => onJump(s.id)}
              >
                {t(s.title)}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section className="sidebar-section">
        <div className="sidebar-header">{t('chrome.sidebar.ontologyHeader')}</div>
        <ul className="ontology-list">
          {ONTOLOGY_TYPES.map((type) => (
            <li key={type} className="ontology-row">
              <span className={`ontology-swatch swatch-${type.toLowerCase()}`} aria-hidden="true" />
              <span className="ontology-label">{t(`nodes.type.${type}`)}</span>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
