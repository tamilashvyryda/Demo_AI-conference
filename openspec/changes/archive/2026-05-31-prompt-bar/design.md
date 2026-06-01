## Context

The prompt-bar shipped in `cooking-demo-rebuild` was modelled on a generic assistant input — typing animation, "Thinking…" label, send button. That model assumes the system is responding to the user's input. The masterclass demo flips this: the typing animation IS the user's input (the presenter, in narrator role, voicing the user). Showing "Thinking…" while the user types is the wrong indication.

CTA placement varies today: the dock has a fallback CTA (used by vignettes B/C/D/E when no prompt-bar CTA fires), the prompt-bar carries its own CTA when typing completes, and vignette A has a separate `IngestCta` floating button because A doesn't currently use the prompt-bar at all. The audience sees three different "click here next" affordances depending on the vignette. With vignette-a-extract bringing A into the prompt-bar flow, the inconsistency becomes visible.

Copy/language mixing crept in across many edits — some German source-attribution chips, some German recipe names, some German ingredient labels, some English UI. No single rule. The grill-me round locked: keep German only in source-asset attribution chips + recipe names; English everywhere else.

## Goals / Non-Goals

**Goals:**

- One consistent CTA position across every vignette (right edge of prompt-bar).
- No system-state lie during human typing (no "Thinking…").
- English UI + dock content; German only where culturally load-bearing (asset chips + recipe names).
- Reversible: each change is one small edit; can be re-tuned per-vignette if needed.

**Non-Goals:**

- Not changing the typing animation's pacing or character-by-character rendering.
- Not changing the prompt-bar width or position (that's the cadence change's territory now? — no, the cadence change is about camera; the prompt-bar already spans the full canvas width per the earlier amendment).
- Not introducing voice / TTS / actual LLM streaming.
- Not changing scene structure or beat counts; only how the CTA renders.

## Decisions

**Drop the "Thinking…" label outright; keep only the typing caret.**
The caret carries the "input in progress" affordance well enough; no need for a status word. Alternatives considered: replace with "Typing…" (better but still chrome noise), replace with a small avatar (over-design). Empty is cleanest.

**The CTA is rendered by `PromptBar.tsx`, always, when `ctaLabel` is non-null and typing is complete.**
The dock loses its CTA prop. The `IngestCta` component is deleted. App.tsx no longer passes `ctaLabel` to `Dock`. This concentrates the "click here next" affordance into one place per beat.

**Source attribution chips + recipe names are the only German-allowed surfaces.**
Implementation: a copy-key suffix convention — keys ending in `.de` are preserved as-is; everything else gets translated. Simpler: just edit copy.en.json by hand (the file isn't huge). Recipe names stay German because they ARE German proper nouns ("Apfelkuchen nach Omas Art" is a name, not a description).

**No copy-key renames.**
The string values change but the keys stay. Renderers don't have to change. Reduces blast radius.

## Risks / Trade-offs

[**Removing the dock's CTA fallback breaks any beat that wasn't migrated to prompt-bar CTAs**] → mitigation: there are exactly 5 scenes; audit each one's beat list during apply. The cadence + vignette-a-extract changes ensure every beat that needs an advance affordance has a prompt-bar CTA.

[**Translating recipe descriptions to English may lose cultural texture in the dock**] → mitigation: the rule is recipe NAMES stay German. Descriptions / hints / metadata in English. "Pasta with fennel sauce" stays as the dock hint EN, "Spaghetti Bolognese" stays as the recipe NAME.

[**Empty space where 'Thinking…' was looks weird at first glance**] → trivial; the prompt-bar already has the typing caret blinking which carries the affordance.
