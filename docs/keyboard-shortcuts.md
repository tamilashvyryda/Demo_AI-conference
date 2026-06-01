# Stage keyboard shortcuts

For the backup driver — when the presenter clicks the wrong thing, or freezes.

Active in `?mode=dev` AND `?mode=capture`.  In default `?mode=stage` only mouse / trackpad navigation is wired (intentional: no accidental key advances during stage).

## Beat navigation
- `→` or `Space` — advance one beat
- `←` — back one beat

## Vignette jumps
- `1` — vignette A (Ingest — sources → graph)
- `2` — vignette B (Reason — wilting-fennel substitution)
- `3` — vignette C (Optimise — bolognese time compression)
- `4` — vignette D (Adapt — partner-vegetarian substitution)
- `5` — vignette E (Automate — connect apps + autonomous week plan)

Each vignette jump resets to its first beat.

## Capture mode helpers
- `window.__demo.jump(vignetteId, beatIndex)` — jump to any (vignette, beat)
- `window.__captureCurrentScene()` — returns a PNG data URL of the current frame

Both are present only in `?mode=capture` (and `?mode=dev`).

## Recovery
- If a transition wedges, jumping to any beat via `1`-`5` or click on the sidebar reseeds the state machine cleanly.
- The browser-side state lives entirely in React; refresh restores the cold open.
