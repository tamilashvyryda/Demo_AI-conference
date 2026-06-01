## Why

The vignette-a-extract round shipped a 1-beat-per-source ingest flow that has three load-bearing defects:

1. **Sequencing collapse**: source-card and extracted entities appear in the same beat. Audience sees the entities before they see the card "produce" them — kills the cause-and-effect of extraction.
2. **Prompt-card pairing reads backwards**: the agent's model was "type request → click → next beat fulfils it", so the Mälzer card shows while the prompt types "Add Oma's apple cake recipe". Audience reads "user is asking about the next thing while looking at the previous thing".
3. **Multi-source beats lay cards out in a horizontal row**: the layout script literally spreads cards in a single row at canvas mid-height, instead of each card sitting at its target cluster centroid.

Plus storyline + asset issues:
- Dietary guide ingested in A despite the partner-vegetarian premise only landing in vignette E. Audience has no anchor for why dietary rules exist at this point in the demo.
- The generated pasta-package asset looks like a tin can — gpt-image-2 misread the prompt or the prompt was insufficient.

This change rebuilds A's beat structure as two-phase per source (show + extract), aligns prompts with what's on screen NOW, places multi-source cards at each card's natural cluster centroid, drops the dietary beat entirely (deferred to vignette E's redesign), and regenerates the pasta-package asset.

## What Changes

- **9-beat structure** (was 7):
  - Beat 0 `malzer-show`: prompt-bar types "Read Tim Mälzer's fennel-pasta recipe from his blog." + Mälzer source-card appears + Extract CTA.
  - Beat 1 `malzer-extract`: source-card fades out + extracted entities appear with extractedFrom edges to the (now persistent) source node + Continue CTA.
  - Beat 2 `grandma-show` / Beat 3 `grandma-extract`: same pattern, Oma's handwritten card.
  - Beat 4 `mixed-show` / Beat 5 `mixed-extract`: 5 source-cards positioned at their target cluster centroids (cookbook, magazine, sisig-youtube, stifado-cookbook, chickpea-blog).
  - Beat 6 `labels-show` / Beat 7 `labels-extract`: 3 ingredient-label cards at their target ingredient-cluster positions (tinned → tomatensuppe cluster, pasta-package → pasta ingredient, olive-oil → olive-oil ingredient).
  - Beat 8 `finalise`: zoom-out to world view; cumulative extractedFrom edges visible.
- **Dietary guide source dropped from vignette A.** The dietary-guide asset stays in `src/assets/generated/` but A no longer references it. Dietary rules + the dietary-guide source NODE stay in the universe for vignette E to use later.
- **Prompts describe what's on screen NOW** (paired with the card visible in this beat, not the next).
- **Pasta-package asset regenerated** with a sharper prompt that excludes "cylindrical / tin / can" descriptors and emphasises rectangular cardboard packaging.
- **Multi-card placement** uses each card's target cluster centroid (computed in `layout-scenes.mjs` from the source's extractedFrom-neighbour positions), not a horizontal lineup.
- **Cumulative extractedFrom edges** preserved (this was correct in the prior round; do not regress).

## Capabilities

### Modified Capabilities

- `demo-experience`: vignette A's Requirement block is rewritten — two-phase beats, prompt-card pairing model, dietary-guide deferred to E.
- `visual-system`: multi-card placement scenario added (per-card cluster centroid, not lineup).

## Impact

- `src/scenes/scene-a.json` — rewrite from 7 beats to 9; per-beat sourceCard / sourceCards / visibleNodes / promptKey.
- `src/App.tsx` — rewrite `promptKeyFor` for vignette A (prompt-N keyed to beat-N-show, not shifted by one); `isTypingBeat` updated to fire on every `*-show` beat.
- `src/content/copy.en.json` — re-key prompts (existing 5 strings stay but mapped to show-beats; finalise prompt may go away or remain for the finalise beat).
- `scripts/layout-scenes.mjs` — `sourceCardPositionsMulti` for multi-card beats: each card's position = the source's world-view centroid (from `world.positions[sourceId]`, which is already computed correctly by `layout-world.mjs`'s centroid override).
- `scripts/source-prompts.md` — rewrite `pasta-package` prompt to exclude cylindrical/tin descriptors.
- `src/assets/generated/pasta-package.png` — regenerate (~$0.08 gpt-image-2 call).
- `openspec/specs/demo-experience/spec.md` — updated vignette A scenarios.
- `openspec/specs/visual-system/spec.md` — new multi-card centroid scenario.

## Preserves (do not regress)

- Cumulative extractedFrom edges across all ingest beats — every node ingested through the current beat keeps its edge to its source.
- Source-card chef chip centred under the image.
- Source-card drop-shadow from `--source-card-shadow` token.
- No dock for vignette A.
- Prompt-bar drives every advance (no IngestCta, no dock CTA).
- All 6 existing source assets (handwritten regen, blog regen, magazine, cookbook, tinned, dietary-guide — even though dietary-guide is unused in this round, the asset file stays for E).
- All 3 new recipes (sisig, stifado, chickpea-curry) and the per-recipe completeness pass.
