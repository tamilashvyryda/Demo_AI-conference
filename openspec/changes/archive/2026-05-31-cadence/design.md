## Context

The current state-machine in `use-scene-state.ts` has three actions: `advance` (next beat), `retreat` (previous beat), `jumpVignette` (set vignette id + beat 0). `jumpVignette` is synchronous — the new vignette's first beat replaces the current frame immediately, the camera spring kicks in from wherever, and nodes that exist in both the old and new beat (rare across vignettes since each has its own subgraph) interpolate; nodes that are new fade in, nodes that exit fade out. No world-view intermediary.

The result on a vignette switch is a "jump cut + spring catch-up" — the camera grabs at whatever the new scene's camera is, and depending on how far it travels can either look snappy or look like a teleport. Either way it breaks the audience's spatial mental model.

The intra-vignette beat transitions don't have this problem because consecutive beats within a vignette share most of their visible-node set and have related camera viewBoxes (small zoom adjustments, pans within the same region).

## Goals / Non-Goals

**Goals:**

- Inter-vignette transitions visibly route through the world view; the audience sees the camera pull back to see the whole graph before diving into the new vignette's subgraph.
- The motion is one continuous gesture, not two clicks worth of waiting.
- Total transition time stays ≤ 1.5s so the demo's 5-minute pace doesn't suffer.
- Node positions interpolate during camera motion when the new beat changes them (not just camera).
- Sidebar mid-flow clicks (not just natural end-of-vignette) play the same transition.

**Non-Goals:**

- Not changing intra-vignette beat transitions (those are working).
- Not adding manual "pause at world view" — the world view appears IN-flight for ~300ms, not as a settled state.
- Not changing vignette A's beat structure — vignette-a-extract handles A's prompt-driven flow separately; this change just adds the world-view bridge to A↔B and to whatever A's exit camera is.
- Not changing the sidebar's appearance or behaviour beyond what makes the click trigger the new cadence.

## Decisions

**Implement the two-leg transition as a sequence of two camera spring targets with a shared mid-point.**
When `jumpVignette(newId)` fires:
1. Compute the world-view camera (the canvas full bounds with focal padding 60).
2. Animate the camera spring from current viewBox → world-view viewBox over ~600ms.
3. Swap the frame state (new vignette, beat 0) — this mounts new nodes (they appear at their new positions) AND unmounts old nodes (they fade via `AnimatePresence`).
4. Animate the camera spring from world-view viewBox → new opener viewBox over ~600ms.

Total ~1.2s. The mid-frame state swap happens at world-view zoom level so the AnimatePresence node fades are visible at-distance rather than during a tight close-up.

Alternative considered: cross-fade the entire canvas between old and new vignette at world view, with camera staying world-pinned during the fade. Rejected: cross-fade hides the structural connection between vignettes that the audience is supposed to perceive.

**Node motion during transitions uses Framer Motion's existing layoutId pattern + position spring.**
Nodes that exist in both the outgoing and incoming beat (rare across vignettes but common within) interpolate via the existing `motion.g animate={{x, y}}` mechanism. The change is that within-cross-vignette transitions, the position animation runs CONCURRENTLY with the camera motion, not sequentially.

**The chrome (sidebar, top bar, dock) does NOT animate during the canvas transition.**
Only the SVG canvas (viewBox + nodes + edges) moves. The chrome stays static — it represents the app frame, not the content. Alternative considered: subtle dock-content cross-fade when the dock content changes — rejected as over-design; the dock content swap is fine as a discrete change.

**Sidebar clicks during a beat are treated identically to natural advance.**
No special handling for "mid-flow" vs "end-of-vignette" clicks. Both fire `jumpVignette(newId)` → two-leg transition. Side-effect: a sidebar click during a process-view beat plays a longer initial zoom-out (because the process view's camera is tightly framed). That's fine — the audience sees "pull back from the process, reorient to the world, dive into the new place".

## Risks / Trade-offs

[**1.2s per vignette switch could feel slow at 5-min pace if presenter clicks fast**] → mitigation: the 600+600ms split is tuned; if dress rehearsal feels slow, drop to 400+400. The audience-impact of the cadence outweighs ~half a second.

[**The mid-transition AnimatePresence node swap might flash if the world-view beat doesn't have a stable position for nodes appearing in both vignettes**] → mitigation: very few nodes appear in both vignettes' active beats (each vignette has its own subgraph). For the rare case (e.g. recipe-bolognese appearing in both B's answer set and C's process view), use the world position as the bridge.

[**Mid-flow sidebar click might leave a half-typed prompt on screen**] → mitigation: the prompt-bar component unmounts as part of the frame swap; its typedChars state resets. Audience sees the new vignette's prompt start typing fresh.

[**Implementation effort: the spring camera + node-position animations need to coordinate during the world-view midpoint**] → mitigation: existing Framer Motion spring on the viewBox already handles partway-cancel-and-redirect. The "switch state at midpoint" can use a `setTimeout(600)` between the two spring targets, or a more elegant `onAnimationComplete` callback on the first leg.
