## 1. Pasta-package asset regen

- [x] 1.1 Rewrite the `pasta-package` prompt block in `scripts/source-prompts.md`: explicit "rectangular cardboard box of dried pasta, three-quarter angle, brand label visible on front face"; ban "cylindrical", "tin", "can"
- [x] 1.2 Regenerate: `node scripts/generate-assets.mjs pasta-package`; budget up to 3 regen attempts; commit when the asset reads as a rectangular pasta package

## 2. Scene-A beat rewrite

- [x] 2.1 Rewrite `src/scenes/scene-a.json`: 9 beats total in order — `malzer-show`, `malzer-extract`, `grandma-show`, `grandma-extract`, `mixed-show`, `mixed-extract`, `labels-show`, `labels-extract`, `finalise`
- [x] 2.2 Each `*-show` beat carries: `sourceCard` (single source beats) OR `sourceCards` array (multi-source beats), `visibleNodes` = cumulative set ingested through the prior extract beat, `visiblePredicates: ["extractedFrom"]`, `ctaKey: "a.cta.extract"`
- [x] 2.3 Each `*-extract` beat carries: same `visibleNodes` as the show beat PLUS the new entities for this source/sources, no `sourceCard`/`sourceCards` (card has shrunk), the same `visiblePredicates`, `ctaKey: "a.cta.continue"` (or `"a.cta.finalise"` on the last extract before finalise)
- [x] 2.4 Drop the `ingest-dietary` beat and any reference to `source-dietary` from scene-a (universe keeps the node)
- [x] 2.5 Verify cumulative behaviour: by the finalise beat, every ingested node's extractedFrom edge is visible

## 3. App + PromptBar wiring

- [x] 3.1 Rewrite `promptKeyFor` in `src/App.tsx`: vignette A returns a prompt key ONLY on `*-show` beats; `*-extract` beats return null (the prompt stays at completed state from the prior beat — PromptBar handles this via its persisted typedChars when `typing=false`)
- [x] 3.2 Update `isTypingBeat` for vignette A: returns true only on `*-show` beats (typing fires); false on `*-extract` and `finalise` beats
- [x] 3.3 Add copy keys `a.cta.extract` ("Extract") and `a.cta.continue` ("Continue") to `copy.en.json` if not present
- [x] 3.4 Confirm PromptBar shows the prior beat's completed prompt during the extract beat (don't clear the input when no promptKey)

Implementation note (3.1, 3.4): rather than returning null on extract beats, `promptKeyFor` returns the SAME promptKey on the paired extract beat with `isTypingBeat=false`. PromptBar's effect sees the same promptKey with `typing=false` and immediately renders the full text — no clear, no re-animate. This preserves the prompt visibly through the extract beat without requiring PromptBar internal state changes.

## 4. Multi-card centroid placement

- [x] 4.1 In `scripts/layout-scenes.mjs`, replace the horizontal-lineup logic in the `sourceCards` branch: for each `sc` in `beat.sourceCards`, `perBeat[sc.sourceId] = world.positions[sc.sourceId]` (the extractedFrom-neighbour centroid)
- [x] 4.2 Compute camera per multi-source beat from the bounding box of the per-source positions + focal padding so all cards fit on screen
- [x] 4.3 Card scale stays as the existing 0.55 (≥4 cards) / 0.7 (2–3 cards) rule

## 5. Universe + copy

- [x] 5.1 Remove `recipe-*` / `ing-*` entries that were ONLY referenced via the dropped `ingest-dietary` beat — no such entries exist (dietary nodes are referenced from B/C/D/E too); confirm nothing else needs removing
- [x] 5.2 Audit `copy.en.json` for any `a.cta.*` keys that referenced the dietary beat; removed legacy keys (`showFirstSource`, `extractEntities`, `linkCrossReferences`, `nextSource`, `ingest`); replaced with `extract` / `continue`; dropped `a.prompts.dietary` and `a.prompts.finalise` (last extract uses `a.cta.finalise`)

## 6. Verify

- [x] 6.1 Run `node scripts/layout-scenes.mjs && node scripts/layout-lint.mjs && npx tsc --noEmit && npm run build` — all green
- [x] 6.2 Headless Playwright screenshots through the built dist, one per beat (9 frames); saved to `/tmp/agent-a-two-phase/*.png`
- [x] 6.3 Confirm visually: each show beat shows card(s) WITHOUT entities; each extract beat shows entities WITHOUT card(s); prompts pair with what's on screen; multi-card beats place cards at cluster centroids; chef chips centred under cards; drop-shadow visible; no dock; finalise shows cumulative edges
