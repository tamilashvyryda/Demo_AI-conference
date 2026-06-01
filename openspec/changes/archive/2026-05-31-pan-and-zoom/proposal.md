## Why

The canvas today is a scripted slide-show: the camera viewBox is set by the active beat's `computed.cameras` entry, and the presenter cannot deviate. If a question from the audience focuses on a node off the current camera frame, the presenter has no way to pan or zoom to it; they have to advance through beats to whatever scripted frame includes it (or jump back).

A live demo benefits from "show me that bit closer" being a one-gesture move, not a navigation puzzle. The graph canvas should support standard gesture-driven pan + zoom while keeping the scripted cadence intact — manual exploration is transient, and the next beat advance snaps the camera back onto the rails.

## What Changes

- Add wheel-to-zoom on the canvas (anchored on cursor position).
- Add click-and-drag to pan.
- Add pinch-to-zoom for touch / trackpad gestures.
- On any beat advance OR vignette switch, the camera resets to the scripted target. Manual pan/zoom state does NOT persist across beat changes.
- Camera state model: track `userViewBox` separately from `scriptedViewBox`; render whichever is most-recent. Beat advance clears `userViewBox`.

## Capabilities

### Modified Capabilities

- `layout-discipline`: the camera-control requirements gain scenarios for manual pan/zoom + the reset-on-advance rule.

## Impact

- `src/components/Canvas/Canvas.tsx` — add wheel + pointer (drag) + pinch event handlers on the SVG root; compute new viewBox from gestures; merge with the scripted camera.
- `src/state/use-scene-state.ts` — track manual camera state alongside `transitionState`; reset on `advance` / `retreat` / `jumpVignette` / `jumpBeat`.
- No spec-text changes to existing scenarios — only additions.
- No scene-file changes; manual camera state is runtime-only.
