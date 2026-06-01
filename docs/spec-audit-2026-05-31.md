# Canonical spec audit — 2026-05-31

Findings from a consistency review of `openspec/specs/` (5 files, 2303 lines) after archiving 5 round-2 changes, plus a quick code-vs-spec drift check.

Findings are flagged, not fixed. Decide per-item which to amend.

---

## A. Stale node references — `class-dietary` was removed from universe

`class-dietary` does not exist in `src/data/universe.json` (verified — only `class-recipe` of type `Class`). Spec still references it in 6 places:

- **demo-experience §Vignette A opens on the pre-existing scaffold, not a blank canvas** — opener visible-set claim mentions "8 nodes ... `class-recipe`, `class-dietary`". Reality: 7 nodes (no `class-dietary`).
- **demo-experience §Opener visible edges are scaffold-only** — names "`pstep-plan → class-dietary`" as a visible scaffold edge. Reality: this edge does not exist.
- **domain-model §Ontology layer §Scenario: 2 Class nodes in universe** — says 2 Class nodes (`class-recipe`, `class-dietary`). Reality: 1 (only `class-recipe`).
- **domain-model §Ontology layer §Scenario: Scaffold edges wire HomeCooking to its steps to its tools** — says "`pstep-plan -[uses]-> tool-calendar | tool-budget | class-dietary` (3 edges)". Reality: 2 edges (no `class-dietary` endpoint).
- **domain-model §Ontology layer §Scenario: class-dietary anchors the dietary instance** — says `dietary-partner-vegetarian -[isA]-> class-dietary` exists. Reality: dietary has NO `isA` edge (verified — `dietary isA edges: []`).
- **layout-discipline §Phase 1 force-layout §Scenario: Class nodes participate in layout** — says "`class-recipe` and `class-dietary` are placed by the force pass". Reality: only `class-recipe`.

Recommendation: amend with an OpenSpec change that REMOVES the class-dietary references from these 6 scenarios (the underlying decision — drop class-dietary — was made earlier in the session per Michael's "drop class-dietary entirely. I've edited the pins" directive).

---

## B. Stale beat reference — A's first beat is `scaffold-opener`, not `world-opener`

`src/scenes/scene-a.json` beat list starts with `scaffold-opener`. Spec references the WRONG name in 4 places (all under "Vignette A opens on the pre-existing scaffold..."):

- "Opener visible set is the scaffold" → WHEN `world-opener` beat resolves
- "Opener visible edges are scaffold-only" → WHEN `world-opener` resolves
- "Opener shows edge labels" → WHEN `world-opener` resolves
- "Edge labels fade out on beat-out from the opener" → WHEN A advances from `world-opener`...

The just-archived `vignette-tightening` correctly uses `scaffold-opener`. So the canonical spec has two names for A's first beat — the old (`world-opener`) and the new (`scaffold-opener`). Code uses `scaffold-opener`.

Also: **demo-experience §Worldview overlay** mentions "vignettes B/C/D/E's `world-opener`" — but vignette A's opener is `scaffold-opener`, which the spec's running rule (worldview render path) doesn't cover. The actual behaviour is: A's `scaffold-opener` IS a worldView=true beat (verified in `scene-a.json`), so it travels the worldView render path even though its name differs.

Recommendation: rename `world-opener` → `scaffold-opener` in those 4 scenarios, OR amend the "Vignette A opens on the pre-existing scaffold" requirement to explicitly state the beat id.

---

## C. Stale beat reference — `labels-extract` was removed

**demo-experience §Vignette A opens on the pre-existing scaffold §Scenario: Per-source ingest beats attach recipes via isA** names `labels-extract` as one of the `*-extract` beats. Reality: there is no `labels-extract` beat. A's beats are `scaffold-opener`, then 3 `(show, extract)` pairs (malzer / grandma / mixed) + `finalise`.

The `a.prompts.labels` copy key is also gone (the vignette-tightening change archived a requirement that REMOVES it; that requirement was implemented). But the OLDER scaffold requirement still names `labels-extract` in its Scenario.

Recommendation: drop `labels-extract` from that scenario's list.

---

## D. Stale node reference — `recipe-tomatensuppe` in B's 5-node subgraph

**demo-experience §Vignette B's `ask-clicked` beat** (or similar — search for "tight 5-node subgraph") lists "ing-fennel, ing-celery, recipe-pasta-fennel, recipe-bolognese, recipe-tomatensuppe". Reality: B's intent.visibleNodes + beat-2 visibleNodes are `recipe-caponata`, not `recipe-tomatensuppe` (verified in `src/scenes/scene-b.json`). This was changed by `review-2-polish` (task 3.1 — "replace recipe-tomatensuppe with recipe-caponata"). The earlier requirement that named tomatensuppe was never updated when polish landed.

Recommendation: change `recipe-tomatensuppe` → `recipe-caponata` in that scenario.

---

## E. Connector vs Tool — vocabulary drift + legacy types co-exist

The universe contains BOTH legacy `Calendar / Pantry / ShoppingList / Budget` nodes (one of each) AND the new `Tool` nodes (`tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget`). The Connector types render as `ConnectorPanels` chrome (separate render path); the Tools participate in the canonical world. This dual existence isn't called out in the spec.

The layout-discipline scenario "Legacy Connector type still excluded" hedges with "if any remain" — but they DO remain. This isn't a bug per se (the dual usage is intentional — old types feed the chrome panels, new types are graph members), but the spec language obscures it.

Recommendation: explicitly document the coexistence in domain-model, OR drop the legacy types from universe if the chrome panels can read positions another way.

---

## F. Coverage gap — beats with `lintSkip: true` not specified

Several beats carry `lintSkip: true` (B's `ask-clicked`, D's `classified` and `substituted`) — verified in scene JSON. The flag exists in the layout-lint script (`scripts/layout-lint.mjs`) and exempts those beats from visibility checks. No requirement documents what `lintSkip` does or when it's appropriate.

Recommendation: ADD a configuration-surfaces requirement covering `Beat.lintSkip`.

---

## G. Coverage gap — `Beat.toastKey`, `Beat.connectors` (intent-level), `Beat.hideNodes`

Searching for these field names returns hits in code (`src/types.ts`, `loaders.ts`) but no requirement names them. They're functioning but uncovered.

`Beat.hideNodes` in particular is load-bearing for C's `world-opener` (hides all source nodes during the bolognese zoom-in). Spec doesn't mention it.

---

## H. Code-vs-spec — items implemented but not flagged in any spec

Spotted while doing the audit; not yet in any canonical requirement (would need a follow-up change to capture):

1. **`a.cta.scaffoldOpener` copy is "Start ingesting"** (verified). The vignette-tightening requirement says only "the existing 'Start ingesting'"; the literal CTA text isn't pinned.
2. **B's `b.dockHeader` / `b.answers.*.{title,action}` structure** — the cards now have title + action rows. demo-experience covers WHAT renders (3 candidate cards), not the dock-key layout. Drift risk if the dock component refactors.
3. **`scripts/layout-scenes.mjs` deterministic ordering** — the script's no-overlap resolver pins all scaffold nodes for stability. The layout-discipline spec covers "byte-determinism" abstractly but not the specific resolver shape.

---

## I. Suggested next step

A single follow-up change (working title: `spec-cleanup-2026-05-31`) would:
- REMOVE class-dietary references (6 scenarios, 2 specs)
- RENAME `world-opener` → `scaffold-opener` in A's spec section
- REMOVE `labels-extract` from the cumulative-ingest scenario
- REPLACE `recipe-tomatensuppe` → `recipe-caponata` in B's subgraph
- ADD lintSkip + hideNodes + toastKey requirements (configuration-surfaces)
- Document the Connector/Tool coexistence (domain-model)

That's a pure documentation change; no code touches needed. Validate with `openspec validate spec-cleanup-2026-05-31 --strict` then archive.
