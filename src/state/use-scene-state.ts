import { useCallback, useEffect, useRef, useState } from 'react';
import {
  resolveFrame,
  scenes,
  world,
  worldViewCamera,
  worldViewNodeIds,
  worldViewPositions,
  worldViewVisibleEdges,
} from '../data/loaders';
import type { ResolvedFrame } from '../data/loaders';
import type { Mode } from '../mode';

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Cross-vignette cadence: the camera spring rides through the world view in
 * two legs. `idle` is the resting state; `leg1-out` is the pull-back from the
 * outgoing beat's camera to the world-view camera (frame still belongs to the
 * OUTGOING vignette); `leg2-in` is the dive from the world-view camera into
 * the NEW vignette's opener (frame is the new beat).
 */
export type TransitionState = 'idle' | 'leg1-out' | 'leg1-hold' | 'leg2-in';

/** One leg of the two-leg cross-vignette transition (ms). */
export const TRANSITION_LEG_MS = 600;
/**
 * Hold the camera at the world-view target between leg1-out arrival and the
 * leg2-in re-target, so the audience actually sees the world view rather than
 * watching the camera bounce off it for one frame. ~500 ms is enough to read
 * "we're back at the home view" without dragging the cross-vignette transition.
 */
export const TRANSITION_HOLD_MS = 500;

export interface SceneState {
  frame: ResolvedFrame;
  mode: Mode;
  vignetteId: string;
  beatIndex: number;
  transitionState: TransitionState;
  /**
   * Destination vignette id of an in-flight cross-vignette transition. Set
   * when `jumpVignette(id)` is called; cleared back to null once the
   * cadence settles to `idle`. Used by the renderer to fade DietaryRule
   * nodes in during `leg2-in` when the destination is `e`, per
   * demo-experience §Dietary fades in during leg2-in to E.
   */
  destinationVignetteId: string | null;
  /**
   * Target dietary-node opacity for this exact render. 1 inside vignette D
   * (the Adapt vignette; reveals dietary-partner-vegetarian) or fading to
   * 1 during leg2-in to D; 0 everywhere else. The renderer applies this
   * to every DietaryRule node's group opacity.
   */
  dietaryOpacityTarget: 0 | 1;
  /**
   * Target Tool-node opacity for this exact render. 1 inside vignette E
   * (the Automate vignette; reveals Tool nodes) or fading to 1 during
   * leg2-in to E; 0 everywhere else. The renderer applies this to every
   * Tool node's group opacity.
   */
  toolsOpacityTarget: 0 | 1;
  /** True once E's `Connect` CTA has been clicked in this beat-1 mount. */
  toolsRevealed: boolean;
  /** Flip `toolsRevealed` to true — used by E's beat-1 connect CTA. */
  revealTools: () => void;
  /**
   * True once E's `Plan` CTA has been clicked in beat-2. Until clicked,
   * the sidebar is empty and no tool pulses fire; once true the
   * gathering-context cards start streaming in.
   */
  contextGathering: boolean;
  /** Flip `contextGathering` to true — used by E's beat-2 plan CTA. */
  gatherContext: () => void;
  /**
   * True once E's `Execute` CTA has been clicked in beat-3. While false,
   * the sidebar continues to show beat-2's context lines; once true, the
   * sidebar header switches to "Agent actions" and the action cards
   * stream in.
   */
  actionsExecuted: boolean;
  /** Flip `actionsExecuted` to true — used by E's beat-3 execute CTA. */
  executeActions: () => void;
  advance: () => void;
  retreat: () => void;
  jumpVignette: (id: string) => void;
  jumpBeat: (vignetteId: string, beatIndex: number) => void;
  flipTheme: () => void;
  theme: 'dark' | 'light';
  /**
   * Transient presenter-driven viewport that overrides the scripted camera
   * until the next beat-state change. `null` = follow the scripted camera.
   */
  manualCamera: ViewBox | null;
  /** Pan the manual viewBox by a canvas-space delta. */
  panBy: (dx: number, dy: number) => void;
  /**
   * Zoom around a canvas-space anchor: factor < 1 zooms in, factor > 1 zooms out.
   * Anchor (cx, cy) stays at the same relative screen position after zoom.
   * normX / normY are the cursor's [0..1] position within the SVG viewport so
   * we can recompute (x, y) such that the canvas-space anchor lands back under
   * the cursor.
   */
  zoomAt: (factor: number, cx: number, cy: number, normX: number, normY: number) => void;
}

const FIRST_VIGNETTE = scenes[0].id;

const MIN_VB_WIDTH = 200;
const MAX_VB_WIDTH_MULT = 2;

function clampViewBox(vb: ViewBox): ViewBox {
  const aspect = vb.h / vb.w;
  const maxW = world.canvas.w * MAX_VB_WIDTH_MULT;
  let w = Math.max(MIN_VB_WIDTH, Math.min(maxW, vb.w));
  let h = w * aspect;
  // Centre constrained to [0, canvas.w] × [0, canvas.h]
  const cx = Math.max(0, Math.min(world.canvas.w, vb.x + vb.w / 2));
  const cy = Math.max(0, Math.min(world.canvas.h, vb.y + vb.h / 2));
  const x = cx - w / 2;
  const y = cy - h / 2;
  return { x, y, w, h };
}

export function useSceneState(mode: Mode): SceneState {
  const [vignetteId, setVignetteId] = useState<string>(FIRST_VIGNETTE);
  const [beatIndex, setBeatIndex] = useState<number>(0);
  const [transitionState, setTransitionState] = useState<TransitionState>('idle');
  const [destinationVignetteId, setDestinationVignetteId] = useState<string | null>(null);
  const [manualCamera, setManualCamera] = useState<ViewBox | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(
    (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // The resolved frame; during leg1-out + leg1-hold it still belongs to the
  // OUTGOING vignette, but the camera is pulled back to the world-view target
  // AND the node / edge / position sets are swapped to the canonical world
  // view. Camera-only override left the outgoing vignette's tiny subgraph
  // sitting in the middle of a near-empty viewport (per handoff issue #1) —
  // overriding the full visual set makes the world view actually read as
  // "we're back at the home view with everything visible".
  //
  // Source-cards, chip-instances, split-screen + zoom-target are all cleared
  // for the world-view phase so no leftover vignette chrome paints over the
  // canonical layout.
  const baseFrame = resolveFrame(vignetteId, beatIndex);
  // World-view midpoint suppression: vignette A is the "before anything is
  // known" opener. We NEVER paint the canonical world before A — neither at
  // session start nor when cadencing into A from another vignette. So when
  // the destination of an in-flight cadence is `a`, the midpoint stays on
  // the outgoing vignette's contents (with the camera still pulling back
  // via worldViewCamera) rather than swapping to the canonical world set.
  const inWorldView = transitionState === 'leg1-out' || transitionState === 'leg1-hold';
  const suppressWorldView = destinationVignetteId === 'a';
  const frame: ResolvedFrame = inWorldView && !suppressWorldView
    ? {
        ...baseFrame,
        camera: worldViewCamera,
        visibleNodeIds: worldViewNodeIds,
        visibleEdges: worldViewVisibleEdges,
        positions: worldViewPositions,
        highlightedIds: new Set<string>(),
        focalClusterIds: null,
        sourceCardPosition: null,
        sourceCards: [],
        chipInstances: [],
        splitScreen: null,
        zoomTarget: null,
        timeAxis: null,
        timeAxisOriginal: null,
        nodeZoomTransitions: null,
      }
    : baseFrame;

  // Two-leg cross-vignette transition timers. Held in refs so a second
  // jumpVignette mid-flight cancels the in-flight one and restarts cleanly.
  const legOneTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const legTwoTimerRef = useRef<number | null>(null);

  const cancelPendingLegs = useCallback(() => {
    if (legOneTimerRef.current !== null) {
      window.clearTimeout(legOneTimerRef.current);
      legOneTimerRef.current = null;
    }
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (legTwoTimerRef.current !== null) {
      window.clearTimeout(legTwoTimerRef.current);
      legTwoTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelPendingLegs(), [cancelPendingLegs]);

  // toolsRevealed — flipped by E's `Connect` CTA on beat 1; reset on
  // every (vignette, beat) change so re-entering E starts hidden again.
  const [toolsRevealed, setToolsRevealed] = useState(false);
  // contextGathering — flipped by E's `Plan` CTA on beat 2; gates whether
  // the sidebar starts streaming the gathering-context cards.
  const [contextGathering, setContextGathering] = useState(false);
  // actionsExecuted — flipped by E's `Execute` CTA on beat 3; gates the
  // sidebar's context → actions content switch.
  const [actionsExecuted, setActionsExecuted] = useState(false);
  useEffect(() => {
    setToolsRevealed(false);
    setContextGathering(false);
    setActionsExecuted(false);
  }, [vignetteId, beatIndex]);
  const revealTools = useCallback(() => setToolsRevealed(true), []);
  const gatherContext = useCallback(() => setContextGathering(true), []);
  const executeActions = useCallback(() => setActionsExecuted(true), []);

  const advance = useCallback(() => {
    setManualCamera(null);
    setBeatIndex((bi) => {
      const scene = scenes.find((s) => s.id === vignetteId)!;
      return Math.min(bi + 1, scene.beats.length - 1);
    });
  }, [vignetteId]);

  const retreat = useCallback(() => {
    setManualCamera(null);
    setBeatIndex((bi) => Math.max(0, bi - 1));
  }, []);

  const jumpVignette = useCallback((id: string) => {
    setManualCamera(null);
    cancelPendingLegs();
    setDestinationVignetteId(id);
    setTransitionState('leg1-out');
    legOneTimerRef.current = window.setTimeout(() => {
      legOneTimerRef.current = null;
      // Camera has arrived at world view. HOLD it there (camera override
      // still applies in leg1-hold) so the audience actually reads the
      // world view rather than seeing the spring bounce off it.
      setTransitionState('leg1-hold');
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        // Swap to the new vignette's opener; camera target now becomes the
        // new opener camera, leg2-in spring dives in.
        setVignetteId(id);
        setBeatIndex(0);
        setTransitionState('leg2-in');
        legTwoTimerRef.current = window.setTimeout(() => {
          legTwoTimerRef.current = null;
          setTransitionState('idle');
          setDestinationVignetteId(null);
        }, TRANSITION_LEG_MS);
      }, TRANSITION_HOLD_MS);
    }, TRANSITION_LEG_MS);
  }, [cancelPendingLegs]);

  const jumpBeat = useCallback((id: string, idx: number) => {
    // Direct beat jump (capture-mode replay) bypasses the cadence: it needs
    // to land on the exact target frame for a deterministic screenshot.
    setManualCamera(null);
    cancelPendingLegs();
    setTransitionState('idle');
    setVignetteId(id);
    setBeatIndex(idx);
  }, [cancelPendingLegs]);

  const flipTheme = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }, []);

  /**
   * Seed manualCamera from the scripted camera the first time the presenter
   * interacts with the canvas during a beat. Subsequent gestures mutate the
   * existing manualCamera.
   */
  const currentScriptedViewBox = useCallback((): ViewBox => {
    const [x, y, w, h] = frame.camera.viewBox.split(/\s+/).map(Number);
    return { x, y, w, h };
  }, [frame.camera.viewBox]);

  const panBy = useCallback((dx: number, dy: number) => {
    setManualCamera((prev) => {
      const base = prev ?? currentScriptedViewBox();
      return clampViewBox({ ...base, x: base.x - dx, y: base.y - dy });
    });
  }, [currentScriptedViewBox]);

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number, normX: number, normY: number) => {
      setManualCamera((prev) => {
        const base = prev ?? currentScriptedViewBox();
        // Pre-clamp request so we don't fight against bounds during scroll.
        const aspect = base.h / base.w;
        const maxW = world.canvas.w * MAX_VB_WIDTH_MULT;
        const requestedW = base.w * factor;
        const newW = Math.max(MIN_VB_WIDTH, Math.min(maxW, requestedW));
        const newH = newW * aspect;
        const newX = cx - normX * newW;
        const newY = cy - normY * newH;
        return clampViewBox({ x: newX, y: newY, w: newW, h: newH });
      });
    },
    [currentScriptedViewBox],
  );

  // Capture mode: keyboard advance via arrow keys + 1..5
  useEffect(() => {
    if (mode !== 'capture' && mode !== 'dev') return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight' || e.key === ' ') { advance(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { retreat(); e.preventDefault(); }
      else if (/^[1-5]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        const s = scenes[idx];
        if (s) jumpVignette(s.id);
        e.preventDefault();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, advance, retreat, jumpVignette]);

  // Dietary opacity gate. Per demo-experience §DietaryRule reveal is owned
  // by the cadence into D-Adapt: dietary hidden in A/B/C/E and across
  // cadence midpoints; fades in during `leg2-in` when destination is `d`;
  // visible in vignette D at `idle`.
  const dietaryOpacityTarget: 0 | 1 =
    (transitionState === 'idle' && vignetteId === 'd') ||
    (transitionState === 'leg2-in' && destinationVignetteId === 'd')
      ? 1
      : 0;

  // Tool opacity gate. Tools stay HIDDEN throughout: vignettes A/B/C/D,
  // cross-vignette cadence (including the leg2-in into E), AND E's
  // `world-opener` beat. They reveal — visually — on beat advance from
  // E's world-opener to E's read-context (per user direction: E beat 1
  // opens with the same node set as A's finalise; Tools appear as the
  // beat advances after the 'Connect to my apps' prompt + CTA).
  // Carve-out: vignette E's `world-opener` reveals Tools intra-beat when
  // the Connect CTA flips `toolsRevealed`. Outside that case, the original
  // gate stands (Tools hidden in vignettes A/B/C/D + cadence + E's opener
  // before the Connect click).
  const toolsOpacityTarget: 0 | 1 =
    transitionState === 'idle' &&
    vignetteId === 'e' &&
    (baseFrame.beat.id !== 'world-opener' || toolsRevealed)
      ? 1
      : 0;

  return {
    frame,
    mode,
    vignetteId,
    beatIndex,
    transitionState,
    destinationVignetteId,
    dietaryOpacityTarget,
    toolsOpacityTarget,
    toolsRevealed,
    revealTools,
    contextGathering,
    gatherContext,
    actionsExecuted,
    executeActions,
    advance,
    retreat,
    jumpVignette,
    jumpBeat,
    flipTheme,
    theme,
    manualCamera,
    panBy,
    zoomAt,
  };
}
