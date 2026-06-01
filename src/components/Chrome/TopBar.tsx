import { t } from '../../copy';
import type { Mode } from '../../mode';
import type { Scene } from '../../types';

interface Props {
  scene: Scene;
  beatIndex: number;
  mode: Mode;
  theme: 'dark' | 'light';
  onFlipTheme: () => void;
  onJumpBeat: (idx: number) => void;
}

export function TopBar({ scene, beatIndex, mode, theme, onFlipTheme, onJumpBeat }: Props) {
  return (
    <header className="chrome-topbar">
      <div className="breadcrumb">
        <span className="breadcrumb-app">{t('chrome.brand')}</span>
        <span className="breadcrumb-sep">·</span>
        <span className="breadcrumb-scene">{t(scene.title)}</span>
      </div>

      <div className="beat-dots" role="tablist" aria-label="beats">
        {scene.beats.map((b, i) => (
          <button
            key={b.id}
            type="button"
            role="tab"
            aria-selected={i === beatIndex}
            className={`beat-dot${i === beatIndex ? ' active' : ''}${i < beatIndex ? ' done' : ''}`}
            onClick={() => onJumpBeat(i)}
            title={b.id}
          />
        ))}
      </div>

      <div className="topbar-spacer" />

      {mode === 'dev' && (
        <div className="beat-counter mono">
          {t('chrome.topbar.beatLabel')} {beatIndex + 1}/{scene.beats.length}
        </div>
      )}

      <div className="status-chip">
        <span className="status-dot" aria-hidden="true" />
        <span>{t('chrome.topbar.statusLive')}</span>
      </div>

      {(mode === 'dev' || mode === 'capture') && (
        <button type="button" className="theme-toggle" onClick={onFlipTheme} aria-label={t('chrome.topbar.themeToggle')}>
          {theme === 'dark' ? '◐' : '◑'}
        </button>
      )}
    </header>
  );
}
