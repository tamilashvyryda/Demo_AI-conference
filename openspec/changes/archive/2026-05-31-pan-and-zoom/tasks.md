## 1. Manual camera state

- [x] 1.1 Add `manualCamera: ViewBox | null` to `use-scene-state.ts` state
- [x] 1.2 Add setter actions `panBy(dx, dy)` and `zoomAt(factor, cx, cy)` that mutate manualCamera
- [x] 1.3 Clear manualCamera in `advance` / `retreat` / `jumpVignette` / `jumpBeat`
- [x] 1.4 Resolve the effective camera in `Canvas.tsx` as `manualCamera ?? camera` and feed to the spring

## 2. Wheel zoom

- [x] 2.1 Attach a `wheel` event listener on the canvas SVG root in `Canvas.tsx`
- [x] 2.2 Compute zoom factor from `deltaY` (clamped to a sensible range); on `ctrlKey + wheel` (trackpad pinch) use the same factor
- [x] 2.3 Compute cursor canvas-space point; apply the zoom-to-cursor formula; call `zoomAt`

## 3. Drag pan

- [x] 3.1 Attach `pointerdown` / `pointermove` / `pointerup` handlers on the SVG root with `setPointerCapture` on down
- [x] 3.2 Implement a 5px move-threshold; below = no pan (allow click-through to per-node affordances); above = call `panBy(dx, dy)` with each delta

## 4. Pinch zoom

- [x] 4.1 Track active pointers in a `Map<pointerId, position>`; on two simultaneous pointers, compute distance + midpoint on each move
- [x] 4.2 Compute zoom factor from distance delta; apply via `zoomAt` with midpoint as anchor

## 5. Bounds

- [x] 5.1 In `panBy` / `zoomAt`, clamp the resulting viewBox to: centre in `[0, canvas.w] × [0, canvas.h]`, width in `[200, 2 * canvas.w]`, height proportional

## 6. Verify

- [x] 6.1 Manual test through the cloudflared tunnel: wheel zoom + drag pan + reset-on-advance
- [x] 6.2 Capture screenshot of mid-pan and post-advance states to confirm the reset
- [x] 6.3 Verify the source-icon click affordance still fires (drag threshold doesn't eat clicks)
