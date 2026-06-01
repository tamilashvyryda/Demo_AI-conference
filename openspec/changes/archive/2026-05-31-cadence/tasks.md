## 1. Two-leg transition controller

- [x] 1.1 Add a `transitionState: 'idle' | 'leg1-out' | 'leg2-in'` field to `use-scene-state.ts`
- [x] 1.2 Modify `jumpVignette(newId)`: on call, set transitionState to `leg1-out`, animate camera to world-view viewBox over 600ms, then on completion swap to `{vignetteId: newId, beatIndex: 0, transitionState: 'leg2-in'}`, animate camera from world-view to new opener viewBox over 600ms, then set transitionState back to `idle`
- [x] 1.3 Expose `worldViewCamera` from `loaders.ts` as a global computed value (full canvas + 60px focal padding)
- [x] 1.4 Ensure `Canvas.tsx` reads `transitionState` and renders the appropriate camera target

## 2. Node motion during cross-vignette transitions

- [x] 2.1 During the `leg2-in` phase, render the NEW vignette's frame at the world-view camera position (mid-point); nodes mount via `AnimatePresence` at this point so their fade-in is visible at-distance
- [x] 2.2 For nodes that exist in both outgoing and incoming vignettes (rare; e.g. recipe-bolognese in B's answer + C's process view), use their world position as the interpolation midpoint
- [x] 2.3 Verify intra-vignette beat transitions still interpolate node positions (regression check)

## 3. Mid-flow sidebar handling

- [x] 3.1 Confirm `jumpVignette` fires identically whether called from a natural end-of-vignette advance OR from a sidebar click mid-flow
- [x] 3.2 Verify keyboard `1`–`5` shortcuts (in dev/capture mode) trigger the two-leg transition

## 4. Chrome stays static

- [x] 4.1 Audit chrome components (Sidebar, TopBar, Dock) for any transition-tied animation or layout shift — confirm none exists
- [x] 4.2 Dock content swap on beat-change happens as a discrete React render (not a tween) — verify

## 5. Verify

- [x] 5.1 Run `npm run build`; confirm all lints + typecheck pass
- [x] 5.2 Screenshot through the cloudflared tunnel: A's final beat → click B → record mid-transition + final B state to verify visible world-view midpoint
- [x] 5.3 Same test for sidebar click during mid-flow (B beat 2 → click D)
- [x] 5.4 Confirm total transition feels ≤ 1.5s subjectively
