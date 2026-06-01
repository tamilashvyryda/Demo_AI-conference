## Why

The prompt-bar currently has three small but cumulative defects that make it read as a system surface, not as the user's voice:

1. A "Thinking…" status label renders during the typing animation — but the typing animation represents the **human user typing**, not a system thought. Showing "Thinking…" while the human types is incoherent.
2. The primary CTA (Ask / Suggest / Plan / Apply) sometimes lives in the dock, sometimes in the prompt-bar, sometimes as a separate floating button (vignette A's IngestCta). The presenter clicks in different places per vignette, audience sees no consistent affordance.
3. UI copy and node labels mix German and English at random. The audience-facing rule should be: source asset images + their attribution chips + recipe names can stay German; everything else is English.

This change fixes all three.

## What Changes

- Remove the "Thinking…" status text during the typing animation in `PromptBar.tsx`. Optionally replace with nothing (preferred), or with a quiet caret-only state.
- The primary CTA per beat SHALL render INSIDE the prompt-bar at its right edge whenever a prompt-bar is visible. The dock's CTA fallback and vignette A's separate `IngestCta` component are removed.
- Audit `copy.en.json` + all scene titles and beat dock keys. Translate every German string EXCEPT: source-asset attribution chip labels (e.g. "Tim Mälzer · Blog", "Cornelia Poletto · Magazin") and recipe NAMES (Apfelkuchen nach Omas Art, Spaghetti Bolognese, Tomatensuppe).

## Capabilities

### Modified Capabilities

- `configuration-surfaces`: the copy file's German/English policy becomes a spec'd requirement (was implicit).
- `demo-experience`: the "CTA in prompt-bar" + "no typing-thinking-label" rules become spec scenarios.

## Impact

- `src/components/Canvas/PromptBar.tsx` — drop the `prompt-status` mono "Thinking…" element; keep only caret animation while typing.
- `src/App.tsx` — remove the `IngestCta` component + delete the dock-CTA fallback branch.
- `src/components/Chrome/Dock.tsx` — drop the `ctaLabel` prop + bottom CTA row.
- `src/content/copy.en.json` — translate every German string under top-level keys other than `a.chefs.*` + `nodes.recipe.*`.
- `src/scenes/scene-*.json` titles — translate to English (vignette titles like "A — Ingest" already English; just sanity-check).
- `openspec/specs/configuration-surfaces/spec.md` + `openspec/specs/demo-experience/spec.md` — new scenarios added.
