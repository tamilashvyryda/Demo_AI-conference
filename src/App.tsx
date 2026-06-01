import { useEffect } from 'react';
import type { Mode } from './mode';
import { useSceneState } from './state/use-scene-state';
import { Sidebar } from './components/Chrome/Sidebar';
import { TopBar } from './components/Chrome/TopBar';
import { Dock } from './components/Chrome/Dock';
import { Canvas } from './components/Canvas/Canvas';
import { ConnectorPanels } from './components/Canvas/ConnectorPanels';
import { ToastBar } from './components/Canvas/ToastBar';
import { PromptBar } from './components/Canvas/PromptBar';
import { StreamingContextPanel } from './components/Canvas/StreamingContextPanel';
import { scenes } from './data/loaders';
import { maybe, t } from './copy';
import { installCaptureHook } from './capture';

interface Props {
  mode: Mode;
}

export function App({ mode }: Props) {
  const s = useSceneState(mode);
  const { frame } = s;
  useEffect(() => {
    if (mode === 'capture') installCaptureHook(s.jumpBeat, s.jumpVignette);
  }, [mode, s.jumpBeat, s.jumpVignette]);
  const promptKey = promptKeyFor(s.vignetteId, frame.beat.id);
  const beatCtaLabel = maybe(frame.beat.ctaKey ?? null);
  // End-of-vignette CTA: when the LAST beat of the current vignette has no
  // CTA of its own AND a next vignette exists, surface a "Continue to <next
  // title>" button in the prompt-bar zone. Without this, stage mode has no
  // in-canvas affordance to advance across vignettes (handoff issue #4).
  const nextVignette = nextVignetteFor(s.vignetteId, frame.beatIndex, frame.scene.beats.length);
  const isEndOfVignette = beatCtaLabel === null && nextVignette !== null;
  // E's `Connect` CTA does TWO things in one click — reveals the 4 Tool
  // nodes (intra-beat fade) and then advances to `read-context` after the
  // fade duration.
  const isEConnect = s.vignetteId === 'e' && frame.beat.id === 'world-opener';
  // E's `Plan` CTA on beat 2: starts the gathering-context animation
  // (sidebar fills with 4 cards over ~9.6s) then auto-advances to beat 3.
  // CTA hidden once gathering is running.
  const isEPlan = s.vignetteId === 'e' && frame.beat.id === 'read-context' && !s.contextGathering;
  const isEGathering = s.vignetteId === 'e' && frame.beat.id === 'read-context' && s.contextGathering;
  // E's `Execute` CTA flips actionsExecuted but does NOT advance —
  // beat 3 stays mounted while the action cards stream into the sidebar.
  const isEExecute = s.vignetteId === 'e' && frame.beat.id === 'take-actions' && !s.actionsExecuted;
  // Beat-3-after-execute swallows the CTA: while cards are streaming +
  // afterwards, no further CTA action is needed (E is the last vignette).
  const isEBeatThreeDone = s.vignetteId === 'e' && frame.beat.id === 'take-actions' && s.actionsExecuted;
  const ctaLabel = isEndOfVignette
    ? t('chrome.continueTo')
    : isEGathering
      ? null  // hide CTA while beat-2 gathering animation runs
      : beatCtaLabel;
  const onCta = isEndOfVignette
    ? () => s.jumpVignette(nextVignette.id)
    : isEConnect
      ? () => { s.revealTools(); window.setTimeout(s.advance, 600); }
      : isEPlan
        ? () => { s.gatherContext(); window.setTimeout(s.advance, 8200); }
        : isEExecute
          ? () => s.executeActions()
          : isEBeatThreeDone
            ? () => {}
            : s.advance;
  const dockHasContent = (frame.beat.dockKeys?.length ?? 0) > 0;
  // Vignette A drives every advance via the prompt-bar — no dock surface for
  // any of its beats (per the vignette-a-extract change).
  const showDock = dockHasContent && s.vignetteId !== 'a';
  // E beats 2 + 3 mount a streaming sidebar in the right chrome column.
  // Takes the same grid slot as the Dock; the two are mutually exclusive
  // (E's late beats have no dock content anyway).
  //
  // Beat-2 panel content gates on `contextGathering`: empty until the
  // user clicks Plan. Beat-3 panel content branches on `actionsExecuted`:
  //   false → render the beat-2 context lines (still visible from the read)
  //   true  → render the beat-3 action cards (header switches to Agent actions)
  const beatTwoPreGather = s.vignetteId === 'e' && frame.beat.id === 'read-context' && !s.contextGathering;
  const beatThreePreExecute = s.vignetteId === 'e' && frame.beat.id === 'take-actions' && !s.actionsExecuted;
  const panelLines = beatTwoPreGather
    ? []
    : beatThreePreExecute
      ? frame.streamingContextLines
      : (frame.actionCards.length > 0 ? [] : frame.streamingContextLines);
  const panelActionCards = (beatTwoPreGather || beatThreePreExecute) ? [] : frame.actionCards;
  const showStreamingPanel = panelLines.length > 0 || panelActionCards.length > 0;
  const showRightChrome = showDock || showStreamingPanel;
  const typingActive = isTypingBeat(s.vignetteId, frame.beat.id);
  // Pulse the parent Tool + its edges when each action card / context line
  // mounts. The "flow" animation lives in CSS classes; we just add/remove.
  // Direction:
  //   'forward' (beat 3, write) — dashes flow ProcessStep → Tool
  //   'reverse' (beat 2, read)  — dashes flow Tool → ProcessStep
  const pulseTool = (toolId: string, direction: 'forward' | 'reverse') => {
    const tool = document.querySelector(`[data-node-id="${CSS.escape(toolId)}"]`);
    if (tool) {
      tool.classList.add('tool-reading');
      window.setTimeout(() => tool.classList.remove('tool-reading'), 1200);
    }
    const edgeClass = direction === 'forward' ? 'edge-flowing' : 'edge-flowing-reverse';
    const edges = document.querySelectorAll(
      `[data-edge-from="${CSS.escape(toolId)}"], [data-edge-to="${CSS.escape(toolId)}"]`,
    );
    edges.forEach((edge) => {
      edge.classList.add(edgeClass);
      window.setTimeout(() => edge.classList.remove(edgeClass), 1200);
    });
  };
  const onActionCardMount = (card: { toolId: string }) => pulseTool(card.toolId, 'forward');
  // Beat-2 context-line → tool mapping (line index drives which Tool pulses).
  // Line 0 is the "Gathering context…" header — no tool pulse for it; the
  // next 3 lines map to the 3 read tools in order.
  const lineToToolId: (string | null)[] = [null, 'tool-pantry', 'tool-calendar', 'tool-budget'];
  const onLineMount = (_lineKey: string, i: number) => {
    const toolId = lineToToolId[i];
    if (toolId) pulseTool(toolId, 'reverse');
  };

  return (
    <>
      <Sidebar activeId={s.vignetteId} onJump={s.jumpVignette} />
      <TopBar
        scene={frame.scene}
        beatIndex={frame.beatIndex}
        mode={mode}
        theme={s.theme}
        onFlipTheme={s.flipTheme}
        onJumpBeat={(idx) => s.jumpBeat(s.vignetteId, idx)}
      />
      <main className={`chrome-main${showRightChrome ? '' : ' no-dock'}`}>
        <div className="chrome-canvas">
          <Canvas
            frame={frame}
            manualCamera={s.manualCamera}
            transitionState={s.transitionState}
            dietaryOpacityTarget={s.dietaryOpacityTarget}
            toolsOpacityTarget={s.toolsOpacityTarget}
            panBy={s.panBy}
            zoomAt={s.zoomAt}
          />
          <ConnectorPanels connectorIds={frame.connectorIds} iconVariant={iconVariant()} />
          <ToastBar
            toastKey={frame.beat.toastKey}
            ctaLabel={maybe('e.toastCta')}
            onCta={s.advance}
          />
          <PromptBar
            promptKey={promptKey}
            ctaLabel={ctaLabel}
            onAsk={onCta}
            beatId={`${s.vignetteId}-${frame.beat.id}`}
            typing={typingActive}
          />
        </div>
        {showDock && <Dock beat={frame.beat} />}
        {showStreamingPanel && (
          <StreamingContextPanel
            key={panelActionCards.length > 0 ? 'panel-actions' : 'panel-lines'}
            lines={panelLines}
            actionCards={panelActionCards.length > 0 ? panelActionCards : undefined}
            onLineMount={onLineMount}
            onCardMount={onActionCardMount}
          />
        )}
      </main>
    </>
  );
}

function iconVariant(): 'chrome' | 'asset' {
  const v = new URLSearchParams(window.location.search).get('icons');
  return v === 'asset' ? 'asset' : 'chrome';
}

/**
 * Identify the vignette that follows the current one — but only when the
 * presenter is on the LAST beat of the current vignette. Returning non-null
 * gates the in-bar "Continue to <next>" CTA so it doesn't show up on
 * intermediate ctaKey-null beats (e.g. D's `agent-running` mid-flow) where
 * the right next action is the next beat, not the next vignette.
 */
function nextVignetteFor(
  vignetteId: string,
  beatIndex: number,
  beatsLen: number,
): { id: string; title: string } | null {
  if (beatIndex < beatsLen - 1) return null;
  const idx = scenes.findIndex((s) => s.id === vignetteId);
  const next = idx >= 0 ? scenes[idx + 1] : undefined;
  return next ? { id: next.id, title: next.title } : null;
}

function promptKeyFor(vignetteId: string, beatId: string): string | null {
  // Vignette A (two-phase: show + extract per source). Each `*-show` beat
  // types in a fresh prompt that describes the source(s) on screen NOW. The
  // following `*-extract` beat keeps the same prompt key (so the completed
  // text stays in the bar without re-typing — see `isTypingBeat`).
  if (vignetteId === 'a') {
    switch (beatId) {
      case 'scaffold-opener':  return 'a.prompts.scaffoldOpener';
      case 'malzer-show':
      case 'malzer-extract':   return 'a.prompts.malzer';
      case 'grandma-show':
      case 'grandma-extract':  return 'a.prompts.grandma';
      case 'mixed-show':
      case 'mixed-extract':    return 'a.prompts.mixed';
      default:                 return null;
    }
  }
  // Vignette C: opener prompt persists through process-original. At the
  // start of process-optimised a second prompt types in: "How much time
  // do I save?" — leads naturally into beat 4 (impact) which carries the
  // answer. impact keeps c.prompt2 as completed text.
  if (vignetteId === 'c') {
    if (beatId === 'process-original') return 'c.prompt';
    if (beatId === 'process-optimised' || beatId === 'impact') return 'c.prompt2';
  }
  // Vignette D (Adapt — review-2-d-adapt). Three beats; two prompts. The
  // world-opener types the classify prompt; the classified beat types the
  // adapt prompt; the substituted beat keeps the second prompt visible as
  // completed text (no further typing).
  if (vignetteId === 'd') {
    switch (beatId) {
      case 'world-opener': return 'd.prompt1';
      case 'classified':
      case 'substituted':  return 'd.prompt2';
      default:             return null;
    }
  }
  // Vignette E (Automate — post vignette-e-rework). 3 beats, 2 prompts:
  //   world-opener: e.prompts.connect ("Connect to my kitchen apps.")
  //   read-context: e.prompts.plan    ("Help me plan my dinners this week.")
  //   take-actions: e.prompts.plan    (persists as completed text alongside
  //                                     the Execute → action stream)
  if (vignetteId === 'e') {
    return beatId === 'world-opener' ? 'e.prompts.connect' : 'e.prompts.plan';
  }
  // Vignette B: the prompt persists across world-opener AND ask-clicked
  // as completed text so the audience sees what was asked while reading
  // the answer in the dock.
  if (vignetteId === 'b' && (beatId === 'world-opener' || beatId === 'ask-clicked')) {
    return 'b.prompt';
  }
  // After vignette-b-cta-collapse, C carries typing + CTA on a single
  // `world-opener` beat — no separate `after-typing` beat any more.
  if (beatId !== 'typing' && beatId !== 'world-opener') return null;
  switch (vignetteId) {
    case 'c': return 'c.prompt';
    default:  return null;
  }
}

function isTypingBeat(vignetteId: string, beatId: string): boolean {
  // Vignette A two-phase: typing fires only on `*-show` beats. `*-extract`
  // beats keep the same promptKey but with typing=false, so PromptBar shows
  // the completed text without re-animating it.
  if (vignetteId === 'a') {
    return beatId === 'scaffold-opener'
      || beatId === 'malzer-show'
      || beatId === 'grandma-show'
      || beatId === 'mixed-show';
  }
  // Vignette D: classified beat types the second prompt; substituted keeps
  // it as completed text (no re-type).
  if (vignetteId === 'd') {
    return beatId === 'world-opener' || beatId === 'classified';
  }
  // Vignette C: world-opener types c.prompt; process-optimised types
  // c.prompt2 ("How much time do I save?"); the other C beats keep the
  // active prompt as completed text.
  if (vignetteId === 'c') {
    return beatId === 'world-opener' || beatId === 'process-optimised';
  }
  // Vignette E: world-opener types e.prompts.connect; read-context types
  // e.prompts.plan; take-actions persists plan as completed text.
  if (vignetteId === 'e') {
    return beatId === 'world-opener' || beatId === 'read-context';
  }
  return beatId === 'typing' || beatId === 'world-opener';
}

