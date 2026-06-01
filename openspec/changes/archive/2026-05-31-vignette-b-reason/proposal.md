## Why

Vignette B today carries the "find what to cook with wilting fennel" scenario, but several details soften the narrative payoff:

- Title is "Ask" — generic. The audience-relevant point is that the graph **reasons** across substitution edges. Rename to "Reason".
- Query phrasing is "I have wilting fennel and pantry staples — what should I cook tonight?". The "pantry staples" qualifier dilutes the constraint. A real cook types something terser.
- The subgraph zoom currently shows a random assortment of nodes (intent.visibleNodes is the union of all visible across beats). It should focus on the relevant subgraph: fennel + celery + the three candidate recipes + the canSubstituteFor edge that produces the "one swap away" answer.
- The dock currently includes the literal phrase "one swap away" as a row label. That's narrator voice, not what the dock should display. The substitution should be visible from the edge highlight + the substitution note, not labelled in text.
- Dock font sizes are body-default; substitution lines don't stand out. Audience at row 30 can't read them at projection scale.

## What Changes

- Rename vignette B from "Ask" to "Reason" (label key `vignettes.b.title`).
- Replace query copy with "Help me use up the fennel before it goes bad."
- The dock answer rows enlarge: regular suggestions at `--text-lg` (20 px); substitution row at `--text-xl` (26 px), bold, accent colour.
- Drop the "one swap away" literal text from the dock. The substitution is conveyed by the highlighted `canSubstituteFor` edge in the subgraph + an inline note on the bolognese row ("fennel → celery in soffritto").
- Subgraph zoom targets the 5-node cluster: ing-fennel, ing-celery, recipe-pasta-fennel, recipe-bolognese, recipe-tomatensuppe. The canSubstituteFor edge between fennel and celery is highlighted.
- Bolognese (one swap away via celery → fennel in soffritto) replaces caponata as the swap punchline — researched as more culinarily plausible.

## Capabilities

### Modified Capabilities

- `demo-experience`: vignette B's requirement block updates — new title, new query, three named candidates with the bolognese-as-swap punchline.
- `visual-system`: dock font-sizing scenarios added for vignette B (and reusable for others).

## Impact

- `src/content/copy.en.json` — `vignettes.b.title` becomes "B — Reason"; `b.prompt` becomes the new query; `b.answers.*` rewritten for the 3 candidates with bolognese-as-swap; the literal "one swap away" key is removed; swap hint becomes the bolognese soffritto note.
- `src/scenes/scene-b.json` — `intent.visibleNodes` narrows to the 5-node cluster; the `ask-clicked` beat's `dockKeys` reorder so the bolognese row carries the substitution note and the larger font; `intent.highlights` includes the canSubstituteFor edge.
- `src/components/Chrome/Dock.tsx` — per-row size selector based on a `size` field in the dockKey entry, OR a CSS class derived from the key naming convention (e.g. `*Hero` keys get text-xl + accent colour).
- `src/styles/app.css` — new `.dock-row--hero` rule mapped to the larger font + accent colour treatment.
