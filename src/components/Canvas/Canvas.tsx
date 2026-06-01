import { AnimatePresence, motion, useSpring, useMotionTemplate, useMotionValueEvent, useTransform } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { ResolvedFrame } from '../../data/loaders';
import {
  nodeById,
  cadenceWorldNodeIds,
  canonicalWorldPositions,
} from '../../data/loaders';
import type { TransitionState, ViewBox } from '../../state/use-scene-state';
import { Edges } from './Edges';
import { NodeView } from './nodes/Nodes';
import { SourceCard } from './SourceCard';
import { world } from '../../data/loaders';

interface Props {
  frame: ResolvedFrame;
  manualCamera: ViewBox | null;
  /**
   * Cadence state machine: `idle` once any cross-vignette transition has
   * settled. Used to gate the zoom-target spring so a fresh zoom-to-cluster
   * doesn't fire mid-cadence (cadence's own leg2-in spring would otherwise
   * be re-targeted before the world-view pause is visible).
   */
  transitionState: TransitionState;
  /**
   * Target opacity for every `DietaryRule` node group in this render.
   * 0 = invisible (vignettes A/B/C/E, cadence midpoints); 1 = visible
   * (vignette D + leg2-in to D). Per demo-experience §DietaryRule reveal
   * is owned by the cadence into D-Adapt.
   */
  dietaryOpacityTarget: 0 | 1;
  /**
   * Target opacity for every `Tool` node group in this render. 0 in
   * vignettes A/B/C/D + cadence midpoints; 1 in vignette E (the Automate
   * finale) + during the leg2-in fade into E. Per demo-experience §Tool
   * nodes hidden outside E-Automate.
   */
  toolsOpacityTarget: 0 | 1;
  panBy: (dx: number, dy: number) => void;
  zoomAt: (factor: number, cx: number, cy: number, normX: number, normY: number) => void;
}

const TRANSITION_DURATION_MS = 800;
const EDGE_SHOW_MS = 160;
const DRAG_THRESHOLD_PX = 5;
const WHEEL_FACTOR_CLAMP_MIN = 0.5;
const WHEEL_FACTOR_CLAMP_MAX = 2;
const PINCH_FACTOR_CLAMP_MIN = 0.5;
const PINCH_FACTOR_CLAMP_MAX = 2;

interface PointerInfo {
  x: number;
  y: number;
}

export function Canvas({ frame, manualCamera, transitionState, dietaryOpacityTarget, toolsOpacityTarget, panBy, zoomAt }: Props) {
  const { camera, positions, visibleNodeIds, visibleEdges, scene, beat, highlightedIds, zoomTarget, focalClusterIds, chipInstances, nodeZoomTransitions } = frame;
  // Set of visible node ids NOT in the focal cluster. Used both to apply
  // `is-dimmed` to the node itself and to dim any edge that touches a
  // dimmed endpoint.
  const dimmedNodeIds = focalClusterIds
    ? new Set(visibleNodeIds.filter((id) => !focalClusterIds.has(id)))
    : null;
  // Per `Beat.fadeNonFocalOnZoom`: dimmed nodes/edges opacity-fade with the
  // camera zoom progress (zoomT ∈ [0,1] below). Default is 1 — non-focal
  // stays painted (just dim-classed). When the flag is on, by the time the
  // camera spring settles, only the focal cluster remains visible.
  const fadeNonFocal = beat.fadeNonFocalOnZoom === true && focalClusterIds !== null;
  // When Tools are hidden (E beat 1 pre-reveal), drop edges to Tools from
  // the render set so they fade IN with the Tools (via AnimatePresence)
  // rather than sit pre-drawn behind the gated-out Tool nodes.
  const toolEdgesVisible = toolsOpacityTarget === 1;
  // Inverse: per `Beat.revealNonFocalOnMount`, non-focal nodes/edges fade
  // IN from 0 → 1 as progressT animates. Used by E's `read-context` to
  // reveal the full canonical world around the scaffold + Tools left
  // visible from beat 1.
  const revealNonFocal = frame.revealNonFocalOnMount === true && focalClusterIds !== null;
  const [edgesVisible, setEdgesVisible] = useState(true);
  const svgRef = useRef<SVGSVGElement | null>(null);
  // Tracks active pointers for pinch detection + drag delta accounting.
  const pointersRef = useRef<Map<number, PointerInfo>>(new Map());
  // Per-drag bookkeeping: anchor screen-position, accumulated movement, exceeded-threshold flag.
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    exceededThreshold: boolean;
  } | null>(null);
  // Pinch baseline distance for delta factor on each move.
  const pinchRef = useRef<{ lastDist: number } | null>(null);

  // Four-phase scene transition: hide edges → move nodes + zoom → show edges.
  // We trigger on frame.beat.id || scene.id changes.
  useEffect(() => {
    setEdgesVisible(false);
    const showT = setTimeout(() => setEdgesVisible(true), TRANSITION_DURATION_MS - EDGE_SHOW_MS);
    return () => clearTimeout(showT);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id, beat.id]);

  // Effective viewBox: manualCamera overrides the scripted target until reset.
  const target = manualCamera ?? parseViewBox(camera.viewBox);
  // Slower spring when zoom-during-typing is requested so the camera arrival
  // and prompt-typing completion roughly coincide (~1500 ms).
  const springDuration = zoomTarget ? 1300 : 600;
  const x = useSpring(target.x, { duration: springDuration });
  const y = useSpring(target.y, { duration: springDuration });
  const w = useSpring(target.w, { duration: springDuration });
  const h = useSpring(target.h, { duration: springDuration });
  useEffect(() => {
    x.set(target.x);
    y.set(target.y);
    w.set(target.w);
    h.set(target.h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.x, target.y, target.w, target.h]);
  // Zoom-during-typing: when the beat carries a zoomTarget AND the user is
  // not manually controlling the camera, kick a second spring re-target a
  // beat after mount so the static camera (world view) is briefly visible
  // before the dive into the focal cluster.
  //
  // Gated on `transitionState === 'idle'` so when the presenter enters this
  // beat via cadence (two-leg cross-vignette transition), the zoom-target
  // spring waits until cadence's own leg2-in has settled before kicking. If
  // it didn't wait, cadence's spring would still be animating to the opener
  // camera while this effect re-targets to the focal cluster — the two
  // springs fight and the world-view pause never materialises.
  //
  // Pre-zoom delay extended to 600 ms (was 200 ms) so the world-view pause
  // is unambiguously visible to the audience before the dive begins.
  const zoomTargetVB = zoomTarget?.viewBox ?? null;
  // Zoom-bounds + zoom-progress are co-driven: bounds populated the moment
  // the zoom spring fires; useMotionValueEvent then maps the spring's `w`
  // value to a normalized progress t∈[0,1] for the per-node lerp (per
  // layout-discipline §Runtime interpolates in lockstep with the camera).
  const zoomBoundsRef = useRef<{ fromW: number; targetW: number } | null>(null);
  const [zoomT, setZoomT] = useState(0);
  useEffect(() => {
    if (!zoomTargetVB) return;
    if (manualCamera) return;
    if (transitionState !== 'idle') return;
    const id = window.setTimeout(() => {
      const zt = parseViewBox(zoomTargetVB);
      zoomBoundsRef.current = { fromW: w.get(), targetW: zt.w };
      setZoomT(0);
      x.set(zt.x);
      y.set(zt.y);
      w.set(zt.w);
      h.set(zt.h);
    }, 600);
    return () => {
      window.clearTimeout(id);
      zoomBoundsRef.current = null;
      setZoomT(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id, beat.id, zoomTargetVB, !!manualCamera, transitionState]);

  useMotionValueEvent(w, 'change', (latest) => {
    const b = zoomBoundsRef.current;
    if (!b) return;
    const denom = b.targetW - b.fromW;
    if (Math.abs(denom) < 1) return;
    const next = Math.max(0, Math.min(1, (latest - b.fromW) / denom));
    // Only re-render when t actually changes by a perceptible amount.
    setZoomT((prev) => (Math.abs(prev - next) > 0.005 ? next : prev));
  });

  // beatT — mount-driven 0→1 ramp that drives `nodeZoomTransitions` lerp
  // and `fadeNonFocalOnZoom` opacity, INDEPENDENT of whether the beat
  // carries a real camera zoom delta. Same 600ms delay + 1300ms duration
  // as the camera spring so when both are active they stay in lockstep;
  // when only beatT runs (B beat 1 after viewport widening), ingredients
  // still fly in and the non-focal background still fades on schedule.
  const beatTSpring = useSpring(0, { duration: 1300 });
  const [beatT, setBeatT] = useState(0);
  useMotionValueEvent(beatTSpring, 'change', (latest) => {
    setBeatT((prev) => (Math.abs(prev - latest) > 0.005 ? latest : prev));
  });
  useEffect(() => {
    beatTSpring.set(0);
    setBeatT(0);
    const id = window.setTimeout(() => beatTSpring.set(1), 600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.id, beat.id]);
  // Drive lerp + fade off whichever progress signal is further along —
  // zoomT when a real camera dive is in flight, beatT otherwise.
  const progressT = Math.max(zoomT, beatT);

  // Pre-compute the live position map every render. Nodes named in
  // `nodeZoomTransitions` get their interpolated (from→to lerp) position;
  // every other node passes through unchanged. This map is the single
  // source of truth for BOTH the node render loop and the Edges component
  // so edge attachment points follow the moving nodes (per the
  // `Edge attachment points follow interpolated nodes` requirement).
  const interpolatedPositions: typeof positions = (() => {
    if (!nodeZoomTransitions) return positions;
    const out: typeof positions = { ...positions };
    for (const id of Object.keys(nodeZoomTransitions)) {
      const next = interpolateNodePosition(id, positions[id], nodeZoomTransitions, progressT);
      if (next) out[id] = next as typeof positions[string];
    }
    return out;
  })();
  const viewBox = useMotionTemplate`${useTransform(x, (v) => Math.round(v))} ${useTransform(y, (v) => Math.round(v))} ${useTransform(w, (v) => Math.round(v))} ${useTransform(h, (v) => Math.round(v))}`;

  // Attach native wheel listener so we can call preventDefault (React's
  // synthetic onWheel is passive by default in modern Chromium).
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;
    function onWheel(e: WheelEvent) {
      if (!svgRef.current) return;
      e.preventDefault();
      const rect = svgRef.current.getBoundingClientRect();
      const normX = (e.clientX - rect.left) / rect.width;
      const normY = (e.clientY - rect.top) / rect.height;
      // Current effective viewBox (read live values from the spring).
      const curX = x.get();
      const curY = y.get();
      const curW = w.get();
      const curH = h.get();
      const cursorCanvasX = curX + normX * curW;
      const cursorCanvasY = curY + normY * curH;
      const raw = 1 + e.deltaY * 0.001;
      const factor = Math.max(WHEEL_FACTOR_CLAMP_MIN, Math.min(WHEEL_FACTOR_CLAMP_MAX, raw));
      zoomAt(factor, cursorCanvasX, cursorCanvasY, normX, normY);
    }
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [x, y, w, h, zoomAt]);

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (!svgRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      // First (and possibly only) pointer: arm a potential drag.
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        exceededThreshold: false,
      };
      // Capture lazily — only once we cross the drag threshold — to leave
      // short clicks alone so per-node click affordances still fire.
    } else if (pointersRef.current.size === 2) {
      // Second pointer landed: pinch mode. Disarm the drag (it would have
      // confused the math anyway) and seed pinch baseline.
      dragRef.current = null;
      const pts = [...pointersRef.current.values()];
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      pinchRef.current = { lastDist: Math.hypot(dx, dy) };
    }
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!svgRef.current) return;
    const tracked = pointersRef.current.get(e.pointerId);
    if (!tracked) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const pts = [...pointersRef.current.values()];
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      const dist = Math.hypot(dx, dy);
      const last = pinchRef.current.lastDist;
      if (last > 0 && dist > 0) {
        const raw = last / dist; // distance grows → factor < 1 (zoom in)
        const factor = Math.max(PINCH_FACTOR_CLAMP_MIN, Math.min(PINCH_FACTOR_CLAMP_MAX, raw));
        const rect = svgRef.current.getBoundingClientRect();
        const midClientX = (pts[0].x + pts[1].x) / 2;
        const midClientY = (pts[0].y + pts[1].y) / 2;
        const normX = (midClientX - rect.left) / rect.width;
        const normY = (midClientY - rect.top) / rect.height;
        const curX = x.get();
        const curY = y.get();
        const curW = w.get();
        const curH = h.get();
        const canvasX = curX + normX * curW;
        const canvasY = curY + normY * curH;
        zoomAt(factor, canvasX, canvasY, normX, normY);
      }
      pinchRef.current.lastDist = dist;
      return;
    }

    // Single-pointer drag-pan path.
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const totalDx = e.clientX - drag.startX;
    const totalDy = e.clientY - drag.startY;
    if (!drag.exceededThreshold) {
      if (Math.hypot(totalDx, totalDy) < DRAG_THRESHOLD_PX) return;
      drag.exceededThreshold = true;
      // Now we're committed to a drag — capture the pointer so we keep
      // getting move events even if the cursor leaves the SVG.
      try {
        svgRef.current.setPointerCapture(e.pointerId);
      } catch {
        /* capture may fail on synthetic pointers; ignore */
      }
    }
    const moveDx = e.clientX - drag.lastX;
    const moveDy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    const rect = svgRef.current.getBoundingClientRect();
    const curW = w.get();
    const curH = h.get();
    // Project screen-space delta into canvas-space.
    const canvasDx = (moveDx / rect.width) * curW;
    const canvasDy = (moveDy / rect.height) * curH;
    panBy(canvasDx, canvasDy);
  }

  function endPointer(e: React.PointerEvent<SVGSVGElement>) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (dragRef.current?.pointerId === e.pointerId) {
      const wasDragging = dragRef.current.exceededThreshold;
      dragRef.current = null;
      if (wasDragging && svgRef.current && svgRef.current.hasPointerCapture(e.pointerId)) {
        try {
          svgRef.current.releasePointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
    }
  }

  const detail = scene.intent.detail;

  return (
    <motion.svg
      ref={svgRef}
      className="canvas-svg"
      viewBox={viewBox as unknown as string}
      preserveAspectRatio="xMidYMid meet"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      style={{ touchAction: 'none' }}
    >
      {/* SVG drop-shadow filter for source-card images. CSS filter:
          drop-shadow on SVG <image> doesn't render reliably across browsers.
          Parameters are in SVG units; source cards render at ~560 SVG units
          wide, so shadow values need to be CHUNKY (dy=40, stdDeviation=48)
          to read as a halo at projection scale — small CSS-style numbers
          (dy=8 / stdDev=12) vanish into single-pixel territory once the
          viewBox is scaled to canvas. Filter region extended via x/y/width/
          height percentages so the shadow isn't clipped by the bbox. */}
      <defs>
        {/* The old <filter id="source-card-shadow"> was removed when
            SourceCard switched to a 2-rect backdrop (sidesteps filter-
            region clipping at small scales AND theme contrast bugs). */}
        {/* Arrowhead for isA edges — the arrow tip points AT the Process
            / Class node (the parent), making the "instance is-a class"
            direction visually unambiguous. orient="auto-start-reverse"
            flips the marker based on the line direction. */}
        <marker
          id="edge-arrowhead-isA"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="9"
          markerHeight="9"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" className="edge-arrowhead-isA" />
        </marker>
      </defs>
      {frame.splitScreen ? (
        // Beat 4 split-screen comparison: render BOTH halves simultaneously.
        // Top half = original process (dimmed via grayscale + dashed outline),
        // bottom half = optimised process (full colour). One SHARED time axis
        // above the top half. Regular per-node / per-edge rendering is skipped.
        <SplitScreenLayer frame={frame} />
      ) : (
        <>
          {/* MutedCanonicalLayer for B's ask-clicked was removed in favor of
              a cleaner focal view — the muted background was adding visual
              noise (lots of dimmed nodes scattered across the larger canvas,
              edges between them not rendering since edges filter against
              the beat's visible set). The is-dimmed dim-via-focal-cluster
              mechanism already gives a softer focus signal where needed. */}

          {/* edges sit beneath nodes in z-order — applies to graph edges AND
              to chip-edges (step → chip). Both render BEFORE any node group.
              Position map is the LIVE interpolated map: any node listed in
              `nodeZoomTransitions` reads its current lerp position so edge
              endpoints follow the node along the inward-fly animation
              (per `Edge attachment points follow interpolated nodes`). */}
          <Edges
            edges={toolEdgesVisible ? visibleEdges : visibleEdges.filter((e) => {
              const fromType = nodeById.get(e.from)?.type;
              const toType = nodeById.get(e.to)?.type;
              return fromType !== 'Tool' && toType !== 'Tool';
            })}
            positions={interpolatedPositions}
            edgesVisible={edgesVisible}
            dimmedNodeIds={dimmedNodeIds}
            showLabels={frame.showEdgeLabels}
            labelPredicates={frame.edgeLabelPredicates}
            dimmedFadeOpacity={
              fadeNonFocal ? Math.max(0, 1 - progressT)
              : revealNonFocal ? Math.min(1, progressT)
              : 1
            }
          />
          <ChipInstancesLayer
            instances={chipInstances}
            positions={positions}
            beatPositions={frame}
            dimmedNodeIds={dimmedNodeIds}
            edgesVisible={edgesVisible}
            renderPart="edges"
          />

          {/* process time axis: hairline + mono ticks at the top of the lane area */}
          <ProcessTimeAxis frame={frame} />

          {/* nodes — beneath the source-card layer when one is visible.
              Zoom-from-worldview lerps positions in lockstep with the camera
              spring (per layout-discipline §Runtime interpolates in lockstep
              with the camera). DietaryRule nodes animate their group opacity
              independently (canonically placed but hidden until vignette D
              per demo-experience §DietaryRule reveal). */}
          <AnimatePresence>
            {visibleNodeIds.map((id) => {
              const node = nodeById.get(id);
              if (!node) return null;
              const stepOverride = beat.stepOverrides?.[id];
              const dimmed = focalClusterIds !== null && !focalClusterIds.has(id);
              // Pull from the shared interpolated map so edges + nodes
              // agree on coords every frame.
              const interpolated = interpolatedPositions[id];
              // Nodes named in `nodeZoomTransitions` are being lerped
              // per-frame by this component — disable NodeView's own
              // 480ms framer tween for them so the rendered position
              // matches the lerped position (and the edges) every frame
              // instead of trailing by ~480ms.
              const isInterpolating = nodeZoomTransitions !== null &&
                Object.prototype.hasOwnProperty.call(nodeZoomTransitions, id);
              if (!interpolated) return null;
              const highlightStyle = beat.highlightStyle;
              if (node.type === 'DietaryRule') {
                return (
                  <motion.g
                    key={node.id}
                    data-dietary-node="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: dietaryOpacityTarget }}
                    transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
                    style={{ pointerEvents: dietaryOpacityTarget === 0 ? 'none' : 'auto' }}
                  >
                    <NodeView
                      node={node}
                      position={interpolated}
                      highlighted={highlightedIds.has(id)}
                      highlightStyle={highlightStyle}
                      detail={detail}
                      stepOverride={stepOverride}
                      dimmed={dimmed}
                    />
                  </motion.g>
                );
              }
              if (node.type === 'Tool') {
                return (
                  <motion.g
                    key={node.id}
                    data-tool-node="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: toolsOpacityTarget }}
                    transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
                    style={{ pointerEvents: toolsOpacityTarget === 0 ? 'none' : 'auto' }}
                  >
                    <NodeView
                      node={node}
                      position={interpolated}
                      highlighted={highlightedIds.has(id)}
                      highlightStyle={highlightStyle}
                      detail={detail}
                      stepOverride={stepOverride}
                      dimmed={dimmed}
                    />
                  </motion.g>
                );
              }
              // Per `Beat.fadeNonFocalOnZoom`: dimmed nodes fade to invisible
              // in lockstep with the zoom progress so by the time the camera
              // settles, only the focal cluster remains painted.
              if ((fadeNonFocal || revealNonFocal) && dimmed) {
                const fadeOpacity = fadeNonFocal
                  ? Math.max(0, 1 - progressT)
                  : Math.min(1, progressT);
                return (
                  <g key={node.id} style={{ opacity: fadeOpacity }}>
                    <NodeView
                      node={node}
                      position={interpolated}
                      highlighted={highlightedIds.has(id)}
                      highlightStyle={highlightStyle}
                      detail={detail}
                      stepOverride={stepOverride}
                      dimmed={dimmed}
                      noPositionAnimate={isInterpolating}
                    />
                  </g>
                );
              }
              return (
                <NodeView
                  key={node.id}
                  node={node}
                  position={interpolated}
                  highlighted={highlightedIds.has(id)}
                  highlightStyle={highlightStyle}
                  detail={detail}
                  stepOverride={stepOverride}
                  dimmed={dimmed}
                  noPositionAnimate={isInterpolating}
                />
              );
            })}
          </AnimatePresence>

          {/* Per-step chip pills. Edges to these chips were already drawn
              above (renderPart="edges") so they sit behind the step nodes. */}
          <ChipInstancesLayer
            instances={chipInstances}
            positions={positions}
            beatPositions={frame}
            dimmedNodeIds={dimmedNodeIds}
            edgesVisible={edgesVisible}
            renderPart="pills"
          />
        </>
      )}

      {/* Source-document near-fullscreen layer (vignette A only). Rendered LAST
          so it paints above every node + edge group during ingest beats. */}
      <AnimatePresence>
        {frame.sourceCards.map((card) => (
          <SourceCard
            key={card.sourceId}
            sourceId={card.sourceId}
            chefKey={card.chefKey}
            position={card.position}
            scale={card.scale}
          />
        ))}
      </AnimatePresence>

      {/* E-Automate beats 2 + 3 panel was here; now lives in App.tsx
          chrome (right column) so it doesn't ride the SVG pan/zoom. */}

      {/* E-Automate beat 2: pulse animation triggered for each node id in
          frame.pulseSequence, staggered ~400ms between starts. Fires on
          beat-mount only. */}
      <PulseTrigger frame={frame} />
    </motion.svg>
  );
}

/**
 * E-Automate beat 2 (`read-context`): for each id in `frame.pulseSequence`,
 * temporarily add a `.node-pulse` className to the matching node group at
 * a staggered start time. The CSS keyframe in app.css drives the visual.
 * Side-effect-only component (returns null); uses DOM queries to attach
 * the class because the node groups are rendered by the AnimatePresence
 * above and we don't want to entangle their rendering with pulse state.
 */
function PulseTrigger({ frame }: { frame: ResolvedFrame }) {
  useEffect(() => {
    if (frame.pulseSequence.length === 0) return;
    const PULSE_DURATION_MS = 600;
    const PULSE_STAGGER_MS = 400;
    const timers: number[] = [];
    const cleanups: Array<() => void> = [];
    frame.pulseSequence.forEach((id, i) => {
      const startT = i * PULSE_STAGGER_MS;
      const startTimer = window.setTimeout(() => {
        const el = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
        if (!el) return;
        el.classList.add('node-pulse');
        const endTimer = window.setTimeout(() => {
          el.classList.remove('node-pulse');
        }, PULSE_DURATION_MS);
        timers.push(endTimer);
      }, startT);
      timers.push(startTimer);
      cleanups.push(() => {
        const el = document.querySelector(`[data-node-id="${CSS.escape(id)}"]`);
        el?.classList.remove('node-pulse');
      });
    });
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      cleanups.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame.scene.id, frame.beat.id]);
  return null;
}

/**
 * Per-node lerp for the zoom-from-worldview phase. When the beat carries a
 * `nodeZoomTransitions` entry for this node, the rendered (x, y, w, h)
 * interpolates from `from*` (canonical world) toward `to*` (next-beat
 * subgraph) using the shared `zoomT ∈ [0, 1]` parameter driven by the
 * camera spring. Outside the zoom phase OR for nodes not in the map, the
 * static `pos` is returned unchanged.
 */
function interpolateNodePosition(
  id: string,
  pos: { x: number; y: number; w?: number; h?: number } | undefined,
  transitions: ResolvedFrame['nodeZoomTransitions'],
  t: number,
): { x: number; y: number; w?: number; h?: number } | null {
  if (!pos) return null;
  if (!transitions) return pos;
  const tr = transitions[id];
  if (!tr) return pos;
  return {
    x: tr.fromX + (tr.toX - tr.fromX) * t,
    y: tr.fromY + (tr.toY - tr.fromY) * t,
    w: tr.fromW + (tr.toW - tr.fromW) * t,
    h: tr.fromH + (tr.toH - tr.fromH) * t,
  };
}

function parseViewBox(s: string): { x: number; y: number; w: number; h: number } {
  const [x, y, w, h] = s.split(/\s+/).map(Number);
  return { x, y, w, h };
}

/**
 * Vignette B `ask-clicked` muted background. Renders every canonical world
 * node NOT in the beat's focal visible set at its canonical position with
 * `is-dimmed`. Sits behind the active edges + focal nodes; quiets the rest
 * of the graph without removing it from the canvas. Per demo-experience
 * §Vignette B mutes background canonical graph.
 */
function MutedCanonicalLayer({ focalVisibleIds }: { focalVisibleIds: string[] }) {
  const focalSet = new Set(focalVisibleIds);
  return (
    <g className="muted-canonical-layer" aria-hidden>
      {cadenceWorldNodeIds.map((id) => {
        if (focalSet.has(id)) return null;
        const node = nodeById.get(id);
        const pos = canonicalWorldPositions[id];
        if (!node || !pos) return null;
        return (
          <NodeView
            key={`muted-${id}`}
            node={node}
            position={pos}
            highlighted={false}
            detail="world"
            dimmed
          />
        );
      })}
    </g>
  );
}

/**
 * Vignette C beat 4 split-screen comparison. Renders TWO process compositions
 * stacked vertically — top = original (dimmed), bottom = optimised (full
 * colour). Each half has its own time axis above it. Edges within each half
 * connect step → ingredient/equipment chips; cross-half edges are not drawn.
 *
 * Per-half node ids carry a `__top` / `__bottom` suffix in the position map
 * (set by layout-scenes.mjs computeProcessSplitScreen) so the same Step
 * universe id can render twice without collision.
 */
function SplitScreenLayer({ frame }: { frame: ResolvedFrame }) {
  const split = frame.splitScreen;
  if (!split) return null;
  const { beat, chipInstances } = frame;

  // Chip instances live ONLY in the bottom half (the dimmed top half doesn't
  // carry chips). They were emitted by layout-scenes with stepId =
  // `${stepId}__bottom`, so they wire into the bottom-half position map.

  return (
    <g className="split-screen-layer">
      {/* SHARED time axis above the top half */}
      <g className="time-axis">
        <line
          className="time-axis-line"
          x1={split.topAxis.ticks[0]?.x ?? 0}
          y1={split.topAxis.axisY}
          x2={split.topAxis.endX}
          y2={split.topAxis.axisY}
        />
        {split.topAxis.ticks.map((tk) => (
          <g key={`shared-tick-${tk.minute}`}>
            <line
              className="time-axis-tick"
              x1={tk.x}
              x2={tk.x}
              y1={split.topAxis.axisY - 4}
              y2={split.topAxis.axisY + 4}
            />
            <text
              x={tk.x}
              y={split.topAxis.axisY - 8}
              textAnchor="middle"
              className="time-axis-label"
            >
              {`${tk.minute} min`}
            </text>
          </g>
        ))}
      </g>

      {/* Chip-edges FIRST (z-order: under all nodes per global discipline) */}
      <ChipInstancesLayer
        instances={chipInstances}
        positions={{ ...split.top, ...split.bottom }}
        beatPositions={frame}
        dimmedNodeIds={null}
        edgesVisible={true}
        dimmedSuffix="__top"
        renderPart="edges"
      />

      {/* Top half — original, DIMMED */}
      <SplitHalf
        positions={split.top}
        suffix="__top"
        dimmed={true}
        stepOverrides={null}
      />
      {/* Bottom half — optimised, FULL COLOUR */}
      <SplitHalf
        positions={split.bottom}
        suffix="__bottom"
        dimmed={false}
        stepOverrides={beat.stepOverrides ?? null}
      />

      {/* Chip pills (edges already drawn above) */}
      <ChipInstancesLayer
        instances={chipInstances}
        positions={{ ...split.top, ...split.bottom }}
        beatPositions={frame}
        dimmedNodeIds={null}
        edgesVisible={true}
        dimmedSuffix="__top"
        renderPart="pills"
      />
    </g>
  );
}

function SplitHalf({
  positions,
  suffix,
  dimmed,
  stepOverrides,
}: {
  positions: Record<string, { x: number; y: number; w?: number; h?: number }>;
  suffix: '__top' | '__bottom';
  dimmed: boolean;
  stepOverrides: Record<string, import('../../types').StepOverride> | null;
}) {
  return (
    <g className={`split-half${dimmed ? ' is-dimmed-half' : ''}`}>
      {/* Step nodes for this half */}
      {Object.entries(positions).map(([key, pos]) => {
        const baseId = key.endsWith(suffix) ? key.slice(0, -suffix.length) : key;
        const node = nodeById.get(baseId);
        if (!node) return null;
        // For the top half (dimmed), the equipment-substitute override does
        // NOT apply — top shows the original process. For the bottom half,
        // the stepOverride drives the step's visual state (substitute /
        // parallelise / skip — though skip is filtered out in layout).
        const ovr = stepOverrides?.[baseId];
        return (
          <NodeView
            key={`${baseId}${suffix}`}
            node={node}
            position={pos as { x: number; y: number; w?: number; h?: number }}
            highlighted={false}
            detail="subgraph"
            stepOverride={ovr}
            dimmed={dimmed}
          />
        );
      })}
    </g>
  );
}

/**
 * Renders one chip per ChipInstance plus one straight edge from the chip
 * back to its owning step. Used both by the main process layout and by the
 * split-screen bottom half.
 *
 * `positions` is the lookup map that resolves the owning step's centre
 * coordinates. For the main flow that's `frame.positions`; for the
 * split-screen bottom half that's `split.bottom` (the stepId is suffixed
 * with `__bottom`).
 */
function ChipInstancesLayer({
  instances,
  positions,
  beatPositions: _beatPositions,
  dimmedNodeIds,
  edgesVisible,
  dimmedSuffix,
  renderPart = 'both',
}: {
  instances: import('../../types').ChipInstance[];
  positions: Record<string, { x: number; y: number; w?: number; h?: number }>;
  beatPositions: ResolvedFrame;
  dimmedNodeIds: Set<string> | null;
  edgesVisible: boolean;
  /** If set, any chip whose stepId ends with this suffix renders dimmed. */
  dimmedSuffix?: string;
  /**
   * Which part of the layer to render. The chip-edges MUST render before any
   * node-group in the SVG tree so edges sit beneath nodes (per the global
   * layout-discipline z-order rule). Callers in process beats split the
   * render: `renderPart="edges"` before NodeView; `renderPart="pills"` after.
   */
  renderPart?: 'edges' | 'pills' | 'both';
}) {
  if (!instances || instances.length === 0) return null;
  const isInstDimmed = (inst: import('../../types').ChipInstance): boolean => {
    // Equipment-substitution dual-render: the layout marks the ORIGINAL
    // equipment chip dimmed alongside its substitute (visual-system §C
    // equipment-substitution dual-render).
    if (inst.dimmed) return true;
    if (dimmedSuffix && inst.stepId.endsWith(dimmedSuffix)) return true;
    if (dimmedNodeIds?.has(inst.stepId)) return true;
    if (dimmedNodeIds?.has(inst.nodeId)) return true;
    // Also dim if the universe-base step id is dimmed (e.g. when focal
    // cluster is set but the step exists with a __bottom suffix).
    const baseStepId = inst.stepId.replace(/__(top|bottom)$/, '');
    if (dimmedNodeIds?.has(baseStepId)) return true;
    return false;
  };
  const showEdges = renderPart !== 'pills';
  const showPills = renderPart !== 'edges';
  return (
    <g className={`chip-instances-layer chip-part-${renderPart}`}>
      {showEdges && edgesVisible && (
        <g className="chip-edges-layer">
          {instances.map((inst, i) => {
            const step = positions[inst.stepId];
            if (!step) return null;
            const isDimmed = isInstDimmed(inst);
            const baseStepId = inst.stepId.replace(/__(top|bottom)$/, '');
            const node = nodeById.get(inst.nodeId);
            const predicate = node?.type === 'Equipment' ? 'usesEquipment' : 'usesIngredient';
            return (
              <line
                key={`chip-edge-${inst.stepId}-${inst.nodeId}-${i}`}
                data-step-id={baseStepId}
                data-chip-id={inst.nodeId}
                x1={step.x}
                y1={step.y}
                x2={inst.x}
                y2={inst.y}
                className={`edge predicate-${predicate}${isDimmed ? ' is-dimmed' : ''}`}
              />
            );
          })}
        </g>
      )}
      {showPills && instances.map((inst, i) => {
        const node = nodeById.get(inst.nodeId);
        if (!node) return null;
        const isDimmed = isInstDimmed(inst);
        return (
          <g
            key={`chip-inst-${inst.stepId}-${inst.nodeId}-${i}`}
            data-chip-instance="true"
            data-step-id={inst.stepId}
            data-equipment-id={node.type === 'Equipment' ? inst.nodeId : undefined}
            data-ingredient-id={node.type === 'Ingredient' ? inst.nodeId : undefined}
          >
            <NodeView
              node={node}
              position={{ x: inst.x, y: inst.y, w: inst.w, h: inst.h }}
              highlighted={false}
              detail="subgraph"
              dimmed={isDimmed}
            />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Hairline time axis + mono tick labels for the process-composition view. Only
 * renders when the active scene's layout is `process` AND the active beat is
 * NOT a world-view opener (so the axis stays hidden during the cross-vignette
 * world-view beats and appears once the process snaps in). When the beat
 * carries stepOverrides AND the beat id is `impact-shown`, the axis also
 * renders the dual "original vs compressed" end labels.
 */
function ProcessTimeAxis({ frame }: { frame: ResolvedFrame }) {
  const { scene, beat, timeAxis, timeAxisOriginal } = frame;
  if (scene.intent.layout.kind !== 'process') return null;
  if (beat.worldView) return null;
  if (!timeAxis) return null;

  const tickLabelY = timeAxis.axisY - 8;
  const tickLineY1 = timeAxis.axisY - 4;
  const tickLineY2 = timeAxis.axisY + 4;

  const showDual = beat.id === 'impact' && timeAxisOriginal !== null;
  const compressedLabelX = timeAxis.endX;
  const originalLabelX = timeAxisOriginal?.endX ?? timeAxis.endX;

  return (
    <g className="time-axis">
      <line
        className="time-axis-line"
        x1={timeAxis.ticks[0]?.x ?? 0}
        y1={timeAxis.axisY}
        x2={Math.max(timeAxis.endX, originalLabelX)}
        y2={timeAxis.axisY}
      />
      {timeAxis.ticks.map((tk) => (
        <g key={`tick-${tk.minute}`}>
          <line
            className="time-axis-tick"
            x1={tk.x}
            x2={tk.x}
            y1={tickLineY1}
            y2={tickLineY2}
          />
          <text x={tk.x} y={tickLabelY} textAnchor="middle" className="time-axis-label">
            {`${tk.minute} min`}
          </text>
        </g>
      ))}
      {showDual && (
        <>
          <text
            x={originalLabelX + 8}
            y={timeAxis.axisY + 4}
            textAnchor="start"
            className="time-axis-label is-original"
          >
            {`original ${timeAxisOriginal!.totalMinutes} min`}
          </text>
          <text
            x={compressedLabelX + 8}
            y={timeAxis.axisY + 22}
            textAnchor="start"
            className="time-axis-label is-compressed"
          >
            {`compressed ${timeAxis.totalMinutes} min`}
          </text>
        </>
      )}
    </g>
  );
}
