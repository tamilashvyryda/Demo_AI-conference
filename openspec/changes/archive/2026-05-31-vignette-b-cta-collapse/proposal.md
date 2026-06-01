## Why

Vignette B's first prompt types in on the `world-opener` beat (which has `ctaKey: null`), and the Ask CTA only appears on the next beat (`after-typing`). Audience sees the typing finish, then nothing happens until the presenter clicks the (small, easy-to-miss) sidebar to advance to the after-typing beat — at which point the CTA appears in the prompt-bar.

The prompt-bar spec scenario "Advance after typing completes" reads as unambiguous: "WHEN the typing animation completes THEN the scene's primary CTA renders INSIDE the prompt-bar … and becomes the affordance for the presenter to advance." Same beat. The agent inherited the legacy two-beat structure from before the prompt-bar change and didn't collapse it.

This change collapses `world-opener` + `after-typing` into one beat for B, and audits C/D/E for the same pattern.

## What Changes

- **Vignette B**: merge `world-opener` and `after-typing` into one beat. That beat carries the prompt key (types in) AND the `ctaKey: b.cta.ask` (renders on typing-complete). Beat count drops from 3 to 2 (or stays at 2 if the merge yields opener + ask-clicked).
- **Vignette C**: same audit. Currently has `world-opener` (typing, ctaKey null) → `after-typing` (ctaKey: suggestChanges) → `process-laid` (ctaKey: showImpact) → `impact-asked` (typing, second prompt) → `impact-shown`. Merge world-opener + after-typing; merge impact-asked into the prior beat (the second prompt should be paired with the moment of typing too).
- **Vignettes D and E**: same pattern audit, fix if present (D has world-opener with no CTA; E has world-opener with no CTA).

## Capabilities

### Modified Capabilities

- `demo-experience`: the "Scene rhythm" requirement strengthens — typing + CTA reveal on the same beat. The existing "Advance after typing completes" scenario gets tightened with a positive-statement scenario forbidding the split-beat pattern.

## Impact

- `src/scenes/scene-b.json` — beat list shrinks by one.
- `src/scenes/scene-c.json` — same.
- `src/scenes/scene-d.json` — same.
- `src/scenes/scene-e.json` — same.
- `src/App.tsx` — `promptKeyFor` + `isTypingBeat` updated so the merged beat fires both the prompt typing AND surfaces the CTA on completion.
- `openspec/specs/demo-experience/spec.md` — tightened scenarios.

## Preserves (do not regress)

- Vignette title strings (B = "Reason", etc.) and prompts (the actual text doesn't change).
- Dock content + hero-row formatting on `ask-clicked` (and equivalents for C/D/E).
- Cadence inter-vignette transitions.
- pan-and-zoom + manualCamera reset on advance.
- vignette-c-process's optimisation moves on the `process-laid` beat.
- vignette-a-extract's 9-beat structure (A doesn't use the world-opener/after-typing split; this change is scoped to B/C/D/E).
