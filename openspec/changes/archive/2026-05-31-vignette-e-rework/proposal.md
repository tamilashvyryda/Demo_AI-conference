## Why

Vignette E is the demo's finale; landing the **automate** claim is the whole point. The prior `review-2-e-automate` change shipped a 4-beat structure that the user has now rejected on three counts:

1. **Beat 1 reveals too much.** Originally opens on the full canonical world with Tools fading in via the cadence opacity gate. Directive: open with the SAME scaffold A opens on (7 ontology nodes), nothing else. Tools appear as the visible result of clicking a connect-apps CTA, not as a pre-existing state.
2. **Beat 2 was incoherent.** Originally `worldView: true` with a focal cluster on Tools + dietary. Directive: redesign. After this round we have a new design — the agent reads context from the connected tools, the FULL canonical world reveals all at once when entering this beat, individual nodes light up as their context is read, and a side-panel fills with conversational agent narration.
3. **Beat 3 assets were unusable.** The prior round generated dense screenshot-style PNGs that didn't read at projection scale. After a session of iterating on per-action PNG cards, then a phone-frame mockup, the user rejected both as "gimmicky" and "a lot of work to get right." Agreed direction: drop the canvas overlay entirely. Beat 3's automation visualisation is **a streaming action log in the existing right-edge side panel** (the same `StreamingContextPanel` beat 2 uses for context reads). Each action is a flat sidebar card with a small app icon, a generic-action title, and a specific-detail subtitle.

Plus a small structural change for tidiness: the previous beat 4 (`outputs`) was a redundant final beat carrying dock copy already implied by beat 3's action stream. **Collapse beat 4 into beat 3**; the next-action `preheat 200°C` reminder becomes one of beat 3's inline cards.

## What Changes

### Vignette E becomes 3 beats — `world-opener` → `read-context` → `take-actions`

Down from 4 beats. The collapsed `outputs` beat's content (week-plan summary, shopping summary, next-action chip) is no longer needed: the action cards in beat 3 carry the same information visibly. The existing `NextActionChip` component is removed.

### Beat 1 (`world-opener`) — scaffold-only opener, CTA reveals Tools then advances

- Visible set mirrors A's `scaffold-opener` exactly: 7 ontology nodes (`domain-process`, `proc-home-cooking`, the 4 ProcessSteps, `class-recipe`). Predicates `[isA, hasStep, uses]`. NO Tools, NO recipes, NO ingredients, NO dietary.
- Prompt copy: `e.prompts.connect` = "Connect to my kitchen apps."
- CTA: `e.cta.connect` = "Connect"
- Click handler does TWO things in one click (intra-beat reveal):
  - Triggers the 4 Tool nodes + their `uses` edges from ProcessSteps to Tools to fade in over ~600 ms
  - After the fade, advances to beat 2
- Beat count: 3 (no `apps-connected` sub-beat). The single click drives a multi-step micro-animation; the next beat is the next presenter advance.

### Beat 2 (`read-context`) — full-world reveal + Tools-centred zoom + diagnostic context cards

- On beat-2 mount (after the Connect-CTA click that ends beat 1), the full canonical world fades in around the scaffold + Tools in one ~800 ms simultaneous reveal. End state: every canonical node visible, dietary visible (E inherits the dietary-opacity gate from D), Tools at opacity 1.
- Camera animates to a Tools-centred zoom — lower-left cluster framing that includes the 4 Tools + the nearest relevant ingredient/ProcessStep neighbours. Recipes on the right side of the canvas may sit partially off-screen.
- 3 Tool pulses fire in order: `tool-pantry` → `tool-calendar` → `tool-budget`. **`tool-shopping-list` does NOT pulse in beat 2** — it's a write-only destination; reading from an empty shopping list has no narrative.
- Each pulse fires alongside a streaming-panel card carrying the agent's conversational narration:
  1. Pantry: "Checking pantry… missing lentils, celery and fennel." Simultaneously: `ing-lentils`, `ing-celery`, `ing-fennel` flash in the graph (the 3 missing ingredients the diagnostic names).
  2. Calendar: "Looking at calendar… dinners free all week." Tool pulse only; no graph highlight.
  3. Budget: "Budget allows the full plan." Tool pulse only; no graph highlight.
- Sidebar cards in beat 2 use a "dot-prefix only" treatment — small coloured dot on the left, conversational text, no icon. Visually distinguished from beat 3's icon-bearing action cards.
- CTA: `e.cta.plan` = "Plan" — appears after the 3 pulses complete, advances to beat 3.

### Beat 3 (`take-actions`) — sidebar refills with action cards, Tools pulse, camera zooms out

- Beat 2's 3 context-read cards clear out (fade) as beat 3 mounts. Same `StreamingContextPanel` slot is reused.
- Camera animates from beat-2's Tools-centred zoom OUT to the full canonical world view, finishing the transition over ~600 ms. The audience now sees every recipe + the Tools simultaneously.
- 8 action cards stream into the sidebar one per 400 ms (~3.2 s total). Each card carries: a small app icon (calendar OR shopping), a bold generic-action title, and a muted specific-detail subtitle. Card order matches narrative chronology (Mon → Fri meals, then shopping items).
- As each card streams in, its parent Tool pulses for ~600 ms:
  - Cards 1–5: `tool-calendar` pulses (5 pulses)
  - Cards 6–8: `tool-shopping-list` pulses (3 pulses — first time this Tool is touched)
- Sidebar auto-scrolls so the most recent card is always pinned at the bottom; older cards scroll off the top once the panel fills. Final state: only the most recent 3–4 cards visible without scrolling.
- The "Tuesday 18:42 · Preheat 200°C" reminder is one of the 8 action cards (calendar icon, distinct title). The previous standalone `NextActionChip` and `e.nextAction` copy key are removed.
- CTA: `e.cta.done` = "Done" — renders AFTER the last card lands. Advances to end-of-vignette (no further vignette; demo terminates).

### Action card content (the 8 cards)

| # | Tool pulse           | Icon         | Title                     | Subtitle                            |
|---|----------------------|--------------|---------------------------|-------------------------------------|
| 1 | tool-calendar        | calendar     | Calendar event added      | Mon · Pasta with fennel sauce       |
| 2 | tool-calendar        | calendar     | Calendar event added      | Tue · Bolognese (lentils)           |
| 3 | tool-calendar        | calendar     | Preheat reminder set      | Tue 18:42 · 200°C                   |
| 4 | tool-calendar        | calendar     | Calendar event added      | Wed · Caponata                      |
| 5 | tool-calendar        | calendar     | Calendar event added      | Fri · Tomatensuppe                  |
| 6 | tool-shopping-list   | shopping     | Added to shopping list    | + lentils                           |
| 7 | tool-shopping-list   | shopping     | Added to shopping list    | + fennel                            |
| 8 | tool-shopping-list   | shopping     | Added to shopping list    | + celery                            |

### Assets

2 PNG app-icon assets via `assetgen --transparent` (chromakeyed):

- `src/assets/generated/app-icon-calendar.png` — rounded-square calendar glyph, warm orange accent (#E67E22)
- `src/assets/generated/app-icon-shopping.png` — rounded-square shopping-cart-or-list glyph, fresh green accent (#16A34A)

Each ≈ 256 × 256, rendered at ~32 px in the cards. Far easier consistency target than the previous 8 dense cards (only the icon needs to look "calendar-ish" and "shopping-ish"; everything else is SVG/CSS).

### Sidebar UI — same component, new content types

The existing `StreamingContextPanel` (right-edge canvas panel, used by beat 2 for plain text lines) is extended to support TWO card types: the dot-prefix `ContextCard` (beat 2) and the icon-bearing `ActionCard` (beat 3). Beat content flows through the same panel slot. Auto-scroll behaviour added (sticks to the most recent card).

### Removed

- `Beat.toolActionCards` field — no longer needed; the action cards are driven from a per-beat `actionCards` payload that lists the 8 cards in order.
- `ToolActionCard` component — replaced by the new `ActionCard` (sidebar item) component.
- `NextActionChip` component + `e.nextAction` copy key — preheat is now an inline card.
- The previous `e.outputs.*` copy keys for the deleted beat-4 dock (week plan / shopping summary) — content moves into the action cards.

## Impact

- **Affected specs:** `demo-experience` (E's 3-beat semantics fully redrafted), `visual-system` (sidebar action-card style + per-tool pulse semantics + chromakeyed app icons), `configuration-surfaces` (new `Beat.actionCards` shape; `Beat.toolActionCards` removed).
- **Affected code:** `src/scenes/scene-e.json` (3 beats, new fields), `src/content/copy.en.json` (e.prompts.connect + per-card title/subtitle strings + remove obsolete keys), `src/components/Canvas/StreamingContextPanel.tsx` (extend to two card types + auto-scroll), `src/components/Canvas/Canvas.tsx` (remove ToolActionCard render path, wire actionCards to the panel), `src/components/Canvas/ToolActionCard.tsx` (deleted), `src/App.tsx` (drop the NextActionChip render), `src/data/loaders.ts` + `src/types.ts` (Beat field swap), `src/state/use-scene-state.ts` (Tools opacity gate respects the beat-1 intra-beat reveal — needs a `toolsRevealed` state flag flipped by the connect-CTA handler).
- **Non-goals:** new node types (no graph-growth in E — that's vignette A's domain). New asset pipeline. Re-laying out the world.
