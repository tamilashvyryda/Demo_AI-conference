## Context

The canvas SVG renders with `viewBox={cameraViewBox}` where `cameraViewBox` is the spring-interpolated target derived from the active beat's `computed.cameras` entry. There's no input handling on the SVG root today — `pointer-events` flow through to nodes that have explicit handlers (the source-icon affordance is the only one), and unhandled clicks do nothing.

Adding pan + zoom means intercepting pointer events at the SVG-root level, computing camera deltas from those events, and feeding the resulting viewBox into the existing spring mechanism. The complication: the spring is currently driven by the scripted camera; the manual layer needs to take precedence without breaking the scripted reset on advance.

## Goals / Non-Goals

**Goals:**

- Standard desktop + touch gesture set: wheel zoom, click-drag pan, pinch zoom.
- Cursor-anchored zoom (wheel zooming in centres on where the cursor is, not on the viewBox centre).
- Manual exploration during a beat is transient: next beat advance restores the scripted camera.
- Bounded: can't zoom out infinitely or pan into negative-infinity space; constrained to a reasonable extent of canvas dimensions.

**Non-Goals:**

- Not a free-form canvas tool (no node dragging, no edge editing, no selection box).
- Not persistent across sessions (no localStorage of viewport).
- Not a presenter-mode keyboard shortcut for "save this camera as a beat" — that's a build-time concern.
- Not a smooth animated reset on advance — the existing spring handles that transparently.

## Decisions

**Layer manual viewBox on top of scripted viewBox; manual wins until reset.**
The state machine gains `manualCamera: ViewBox | null`. Renderer picks `manualCamera ?? scriptedCamera`. On `advance` / `retreat` / `jumpVignette` / `jumpBeat`, set `manualCamera = null` — the renderer snaps back to scripted (via the existing spring, so visually it animates).

**Cursor-anchored wheel zoom: compute zoom factor, find cursor's canvas-space point, recompute viewBox so that point stays under the cursor.**
This is the standard zoom-to-cursor formula. With `viewBox = (x, y, w, h)`: on wheel event with `deltaY`, compute `factor = 1 + deltaY * 0.001` (clamped), find cursor canvas coords as `cx = x + (clientX / svgWidth) * w`, `cy = y + (clientY / svgHeight) * h`, set `w' = w * factor`, `h' = h * factor`, `x' = cx - (clientX / svgWidth) * w'`, `y' = cy - (clientY / svgHeight) * h'`. Update manualCamera.

**Drag-to-pan: pointer-down captures, pointer-move updates manualCamera by delta * (viewBox.w / svgWidth), pointer-up releases.**
Standard pointer events with `setPointerCapture` so the drag continues outside the canvas.

**Pinch-to-zoom via two-pointer tracking.**
Track two simultaneous pointers; on pointermove of either, compute distance change; treat the midpoint as the anchor and apply the zoom-to-cursor formula. For trackpad pinch gestures Chromium reports as wheel events with `ctrlKey`, fall back to that path.

**Bounds: clamp viewBox so its centre stays within the canvas and its dimensions stay within `[200, 2 * canvas.w]`.**
Rough bounds — generous enough that the presenter can over-zoom slightly without it locking up, tight enough that they can't fly off into space.

**Spring continues to drive interpolation.**
When manualCamera updates, the spring picks up the new target. So fast scroll-zoom feels smooth (spring catches up) without an explicit animation.

## Risks / Trade-offs

[**Wheel zoom on a trackpad with horizontal scroll can drift the pan accidentally**] → mitigation: treat `deltaX` as pan-x and `deltaY` (without ctrlKey) as pan-y; only `deltaY` with `ctrlKey` is zoom. Standard browser convention.

[**Drag-to-pan competing with future node-click affordances**] → mitigation: distinguish drag from click via a small move threshold (5px); below threshold = click, above = drag. Existing source-icon click affordance stays.

[**The reset-on-advance might surprise a presenter who manually framed something and wanted to keep it**] → accepted trade-off: the scripted cadence is the spine of the demo; persistent manual camera would compound complexity. If presenter wants to highlight an off-script region, they hover not advance.

[**Bounds can confuse if a manual zoom-out goes past the world view extent**] → bounds clamp generous enough to over-zoom by ~2x; if presenter hits the wall they'll feel the resistance and naturally come back.
