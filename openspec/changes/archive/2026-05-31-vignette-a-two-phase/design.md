## Context

The grill round-2 surfaced that the vignette-a-extract spec dropped a load-bearing constraint silently: the cooking-demo-rebuild spec had separate `show-X` and `ingest-X` sub-beats per source, and the renderer choreographed "card visible alone → on click, card shrinks + entities lift off". That cause-and-effect mattered. The vignette-a-extract spec collapsed this into 1 beat per source, hoping the renderer would interleave card + entities; the agent picked the simplest interpretation (render both at once), which kills the punchline.

The prompt-card pairing is a separate model ambiguity: the agent's `promptKeyFor` shifted prompts forward by one (prompt N typed on beat N-1 to describe what beat N reveals). User wants prompt N typed on beat N to describe what beat N currently shows. Different mental model.

Multi-card placement was specced as "support multiple source-cards per beat" — under-specified. The agent shipped a horizontal-row layout. User wants each card at its target cluster centroid, so when the cards shrink-and-fade in the extract sub-beat, each card naturally hands off to its cluster's position.

Dietary in A was a storyline decision made hastily during the previous grill. The partner-vegetarian premise only arrives in vignette E. Loading the dietary guide in A creates a node-set the audience has no narrative anchor for at this point. Dropping it from A simplifies E's design too (E becomes the moment dietary rules enter the graph via user prompt).

Pasta-package asset misgen: gpt-image-2 read "cylindrical" from the prompt and produced a tin can. The prompt needs explicit "rectangular cardboard box" framing.

## Goals / Non-Goals

**Goals:**

- Sequence: source-card visible THEN (on click) entities lift off. Two beats per source: show, then extract.
- Prompt-card pairing: prompt describes what's on screen NOW.
- Multi-card placement: each card at its target cluster centroid.
- Storyline integrity: A introduces only what's load-bearing for A; dietary rules deferred to E.
- Asset alignment: pasta-package reads as a pasta package.
- No regressions to the working parts of A (cumulative edges, chef chips, drop-shadow, no dock, prompt-bar advance).

**Non-Goals:**

- Not changing the universe content (no new recipes, no new ingredients — the prior round's expansion stays).
- Not adding new source nodes beyond what already exists.
- Not redesigning vignette E in this change (that's a separate later change after C ships cleanly).
- Not regenerating any other assets (only pasta-package).
- Not changing the cadence inter-vignette transition.

## Decisions

**Two beats per source: `<source>-show` and `<source>-extract`.**

- `<source>-show`: prompt types in, source-card appears at its target position, CTA labelled "Extract" appears when typing completes.
- `<source>-extract`: prompt + card fade out, entities lift off, source NODE remains at cluster centroid, extractedFrom edges fan out, CTA labelled "Continue" or "Next".

Single-source beats: card position = source's world position (computed at world-layout time as the extractedFrom-neighbour centroid).

Multi-source beats: each card position = its own source's world position. Cards scale down (current logic: 0.55 for ≥4 cards) so they don't overlap their cluster bounds. Cluster centres are spread across the canvas via the d3-force layout, so the cards land in different regions of the canvas — visually reads as "many sources, each in its corner".

**Prompt-card pairing: prompt-N typed on beat-N-show.**

- Beat 0 `malzer-show`: prompt "Read Tim Mälzer's fennel-pasta recipe from his blog." + Mälzer card.
- Beat 1 `malzer-extract`: no new prompt (the prompt from beat 0 stays at the top in completed state) + extracted entities.
- Beat 2 `grandma-show`: prompt clears, types "Add Oma's apple cake recipe — it's on a card in the tin." + Oma's card.
- Etc.

The `<source>-extract` beats keep showing the completed prompt from the prior show beat. PromptBar's `typing` flag is false for extract beats; the prompt stays at full-text state.

**Multi-card position = each source's world-view position.**

Replace the horizontal-lineup logic in `sourceCardPositionsMulti` with: for each source id in `beat.sourceCards`, position = `world.positions[sourceId]`. Cards scale to fit (existing 0.55 / 0.7 logic). The cards will land in their natural cluster locations — top-left for Apfelkuchen (well, that's grandma not mixed; mixed sources land in their own quadrants).

For ingest-mixed beat:
- source-cookbook → bolognese cluster centroid (centre-ish)
- source-magazine → caponata cluster centroid (bottom-right)
- source-sisig-youtube → sisig cluster centroid (probably bottom-left, depending on world.json)
- source-stifado-cookbook → stifado cluster centroid
- source-chickpea-blog → chickpea-curry cluster centroid

For ingest-labels beat:
- source-tinned → tomatensuppe cluster centroid
- source-pasta-package → ing-pasta position (which is between recipes using pasta — pasta-fennel + bolognese; the centroid is probably mid-canvas)
- source-olive-oil-bottle → ing-olive-oil position

Cards scale to 0.5 for 5-card beats, 0.7 for 3-card beats. Tight cluster spacing may need further tuning at apply time.

**Dietary guide source dropped from A.**

Remove the dietary beat from scene-a entirely (no `ingest-dietary` beat in the new 9-beat structure). Keep `source-dietary` node + dietary-rule nodes + governedBy edges in the universe — they're load-bearing for vignettes B/C/D/E in different ways and for E's eventual redesign. The dietary-guide PNG asset stays in `src/assets/generated/` (committed; just unused in vignette A).

**Pasta-package asset regen.**

Rewrite `scripts/source-prompts.md` pasta-package section: explicit "rectangular cardboard box of dried pasta, photographed at three-quarter angle, brand label visible on the front face". Banned descriptors: cylindrical, tin, can. ~$0.08 regen cost.

## Risks / Trade-offs

[**9 beats in A vs the prior 7 means more clicks for the presenter**] → at 5-min demo pace, A gets ~60 seconds; 9 clicks averages ~7s per click which is fine. The added clicks are the show→extract transitions which carry the narrative weight.

[**Cluster centroids for ingredient-label sources (pasta-package, olive-oil-bottle) may be inside a recipe cluster, causing card overlap**] → mitigation: the cards scale down (0.7 for 3 cards) and the labels beat positions cards on existing ingredient nodes which sit at the edges of recipe clusters by d3-force convention. If visible overlap occurs, hand-tune via scene overrides.

[**Pasta-package regen may still misgen**] → mitigation: budget up to 3 regens; if all fail, fall back to the current generic asset (which still works as "a labelled package").

[**Removing the dietary beat means vignette E has to do the dietary intro from scratch**] → accepted; E's design captures this (sketch already at `docs/vignette-e-sketch.md`).
