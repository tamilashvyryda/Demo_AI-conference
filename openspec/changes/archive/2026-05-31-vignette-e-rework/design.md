## Context

After multiple rounds of feedback Michael landed on a clean direction for E: **drop the canvas overlay assets entirely** and visualise the agent's automation as a streaming sidebar of action cards alongside per-tool graph pulses. The earlier explorations (per-action PNG cards anchored to Tool nodes; a phone-frame mockup with composited screen content) were rejected as gimmicky and high-effort relative to the clarity they'd buy. This document captures the resolved decisions; the open questions block from the earlier draft is intentionally removed because every one is now answered.

## Resolved decisions (replaces the previous "open questions" block)

| # | Decision | Choice |
|---|---|---|
| Q1 | Beat 2 visible set | Full canonical world, revealed in one fade on beat-2 mount |
| Q2 | Per-action card count | 8 cards (5 calendar + 3 shopping) |
| Q3 | Render route | Sidebar cards built in SVG/CSS; only the 2 app icons are PNG (chromakeyed) |
| Q4 | Beat 1 mechanic | Intra-beat reveal on Connect CTA — single click triggers Tools fade-in then advances. Total beats: 3. |
| Q5 | Beat 1 camera framing | Scaffold-only viewBox; expands implicitly when Tools fade in (camera does not move during the reveal — Tools sit at canonical positions within the same viewBox) |
| Q6 | Beat 1 prompt copy | `e.prompts.connect` = "Connect to my kitchen apps." (new copy key; existing `e.prompt` is reused for cadence into E if needed but the beat-1 typing uses the explicit connect copy) |
| Q7 | Card title format | Title = generic action verb ("Calendar event added"); subtitle = specific detail ("Mon · Pasta with fennel sauce"). Reads as a notification. |
| Q8 | Stagger order in beat 3 | Narrative order: Mon → Tue meal → Tue preheat → Wed → Fri → lentils → fennel → celery (chronology-then-tool) |
| Q9 | Outputs beat | Removed. Collapsed into beat 3. |
| Q10 | Action card field shape | New `Beat.actionCards: Array<{toolId, iconKey, titleKey, subtitleKey}>` replacing the deleted `Beat.toolActionCards` |

## Design notes that don't need user sign-off

### Beat 2 visible-set fade-in mechanic

Beat 2 mounts directly from beat 1's end-state (scaffold + Tools + `uses` edges). On mount, the rest of the canonical world fades in:

- recipes attach via `isA` edges to `class-recipe` (those `isA` edges fade in alongside the recipe nodes)
- ingredients, equipment, sources, dietary all fade in at their canonical positions
- `governedBy` edges from `dietary-partner-vegetarian` to the 5 already-fitting recipes appear (D-Adapt's contribution stays visible)
- The fade is one simultaneous AnimatePresence with ~800 ms duration, NOT a sequence — Michael's directive: "we go back to the entire world graph"

The fade uses `fadeNonFocalOnZoom` inverted: instead of fading FROM full opacity TO 0 with progressT, beat-2 mount fades FROM 0 TO 1. Implementation: a new `Beat.revealNonFocalOnMount: boolean` flag, OR reuse the existing `beatT` signal with the opposite polarity for non-focal nodes when the flag is true.

### Camera transitions

- Beat 1 viewBox: matches A's `scaffold-opener` framing (the 7-node ontology cluster). Tools fade in at canonical positions which may sit partially outside this viewBox; the audience reads them as "appearing in the periphery" — acceptable because beat 2's camera immediately re-frames.
- Beat 2 viewBox: Tools-centred zoom. Specific bbox to be computed from `[tool-pantry, tool-calendar, tool-shopping-list, tool-budget, ing-lentils, ing-fennel, ing-celery, pstep-plan, pstep-procure, pstep-prep]` with `padding = 80`. The layout script computes this automatically once the beat's `focalCluster` lists these nodes.
- Beat 3 viewBox: full canonical world view (`worldViewCamera` — covers full canvas + 60 px padding). Transition from beat 2's tight framing to full world is the standard camera spring (~1300 ms duration).

### Per-tool pulse mechanism

The existing `pulseSequence` + `node-pulse` CSS class already handles single-shot pulses (per `PulseTrigger` in Canvas.tsx). The mechanism stays. New requirement: pulses must fire **in sync with sidebar card arrivals**, not as a beat-mount sequence. Implementation options:
- (a) Drive both from the same beat-mount setTimeout chain — sidebar card appears at t=N×400 ms, pulse fires at the same time.
- (b) Sidebar component emits a "card arrived" event; pulse handler subscribes.

Option (a) is simpler — the staggering data is the same array of action cards; one loop schedules both DOM updates. No event bus needed.

### Sidebar auto-scroll

Standard pattern: ref the panel's inner `<div>`, on each new card mount call `ref.current.scrollTop = ref.current.scrollHeight`. Smooth-scroll behaviour via CSS `scroll-behavior: smooth`. No virtualisation needed (we cap at 8 cards in beat 3, 3 in beat 2).

### Tools opacity gate during beat 1

The existing gate (`vignetteId === 'e' && beat.id !== 'world-opener'`) hides Tools throughout E's `world-opener`. The intra-beat CTA-driven reveal needs a state flag. Add `toolsRevealed: boolean` to `useSceneState`; reset to `false` on every beat-1 mount, flipped to `true` by the connect-CTA click handler before the advance fires. Gate becomes:

```ts
const toolsOpacityTarget =
  vignetteId === 'e' &&
  (beat.id !== 'world-opener' || toolsRevealed) ? 1 : 0;
```

### What stays from the prior round

- The 4 Tool nodes' canonical world positions in `world.json` (and in scene-e.json's `computed.positions`)
- The cadence rule for E: leg2-in arrives at E's `world-opener` static camera, which equals the scaffold viewBox per the new `cameras.world-opener` rule (auto-set by layout-scenes.mjs when zoomTargets and cameras agree)
- The `dietary-partner-vegetarian` reveal contract — already triggered by leg2-in INTO D; persists through E

### Why we drop NextActionChip

The chip ("oven preheats Tuesday 18:42") was the prior beat 4's "demo finale" moment. With beat 3 now ending with `Done` after 8 cards including the preheat card, the chip is duplicative. Removing it simplifies App.tsx + drops one component. The preheat moment lives in the card stream.

### Risk — Tools-centred camera + recipes off-screen

Beat 2's Tools-centred zoom means recipe nodes on the right of the canvas (x > ~1500) sit outside the viewBox or at the edge. The audience reads "Looking at calendar… dinners free all week" without seeing the dinners. Mitigation:
- The action cards in beat 3 name the recipes explicitly (Mon · Pasta…, Tue · Bolognese…), and beat 3's camera zooms out to show everything.
- If user wants to see the recipes during beat 2 reads, we can widen the beat-2 viewBox to include them (cost: smaller Tool nodes on screen). Defer the decision to first-walk feedback.

## Risks / trade-offs

- **Beat 3 ends without the chip.** The "preheat Tuesday 18:42" moment that was visually distinct in the prior design is now buried in card #3 of the action stream. If it doesn't land, we can re-introduce a chip variant.
- **Per-tool pulse + sidebar card sync.** Drift between the two animations would be noticeable. Drive both from one setTimeout chain; don't let the pulse and card render compete on independent timers.
- **`tool-pantry` is 25 px from `ing-fennel` bbox** (69 px centre-to-centre). When the Pantry node pulses + the fennel ingredient flashes, they may visually conflict. Deferred per user direction; revisit after first walk.
- **8 cards in 3.2 s is fast.** Audience may not read each subtitle. Stagger is medium per resolved Q8; revisit if the walkthrough feels rushed.
- **No NextActionChip means the demo terminates on `Done` CTA + the sidebar card stack.** No final visual moment after `Done` click. If we want one, add an end-of-vignette card that summarises ("Week ready. ✓ 5 dinners · ✓ 3 items · ✓ 1 preheat") as a 9th card, OR repurpose the prompt-bar's `Continue` end-of-vignette CTA to take the audience back to the world view.
