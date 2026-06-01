## MODIFIED Requirements

### Requirement: Vignette E (Automate) — 4-beat autonomous-action narrative

The vignette under letter `e` SHALL be the Automate vignette and the demo's finale. It SHALL comprise exactly **3 beats** in order: `world-opener`, `read-context`, `take-actions`. Down from 4 beats (the previous `outputs` beat is collapsed into `take-actions`; its dock content is replaced by the action-card stream that beat 3 already carries). The vignette opens on the ontology scaffold only (no Tools, no canonical world); the connect-CTA reveals the 4 Tool nodes; beat 2 reveals the full canonical world in one fade and visualises the agent reading context from 3 Tools; beat 3 streams 8 action cards into the side panel with synchronised Tool pulses.

#### Scenario: Beat structure

- **WHEN** vignette `e` is read
- **THEN** it has exactly 3 beats with ids `world-opener`, `read-context`, `take-actions` in that order; only `take-actions` carries `ctaKey: null` (the trailing `Continue` end-of-vignette CTA fires from the existing `nextVignetteFor` mechanism; in E this is the demo terminus)

#### Scenario: world-opener beat — scaffold-only opener

- **WHEN** the `world-opener` beat resolves
- **THEN** the visible-node set is identical to vignette A's `scaffold-opener` — exactly 7 nodes: `domain-process`, `proc-home-cooking`, the 4 ProcessSteps (`pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook`), and `class-recipe`; `visiblePredicates` is exactly `["isA", "hasStep", "uses"]`; no Tools, no recipes, no ingredients, no equipment, no sources, no dietary node are visible; the prompt frames a request about connecting external apps (copy key `e.prompts.connect` = "Connect to my kitchen apps."); CTA is "Connect" (`e.cta.connect`)

#### Scenario: world-opener — Tools (and their edges) are hidden until the CTA fires

- **WHEN** the `world-opener` beat is settled and BEFORE the CTA is clicked
- **THEN** the 4 Tool nodes (`tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget`) SHALL be at opacity 0 (hidden via the `toolsOpacityTarget` gate); the `uses` edges from ProcessSteps to those Tools SHALL NOT render at all (the renderer drops edges where either endpoint is a Tool when `toolsOpacityTarget === 0`) — so when the CTA fires, both the nodes AND their edges fade IN together via AnimatePresence rather than the edges popping in pre-drawn

#### Scenario: world-opener CTA click — intra-beat reveal then advance

- **WHEN** the user clicks the `e.cta.connect` CTA on the `world-opener` beat
- **THEN** the click handler SHALL flip a `toolsRevealed` state flag to `true`, causing the 4 Tool nodes + their `uses` edges to fade in to opacity 1 over ~600 ms at their canonical world positions; the handler SHALL ALSO advance to the `read-context` beat after a ~600 ms delay (matching the fade duration) so the audience sees the Tools appear before the beat transition. ONE click drives both the reveal AND the advance — there is NO intermediate `apps-connected` sub-beat.

#### Scenario: read-context beat — camera and visible set unchanged from beat 1

- **WHEN** the `read-context` beat resolves
- **THEN** `visibleNodes` is exactly the same 11-node scaffold + Tools set as beat 1's `world-opener`; `visiblePredicates` is `["isA", "hasStep", "uses"]`; the camera SHALL stay at beat-1's viewBox (`483 890 1118 770`) — NO pan, NO zoom; the only visual change vs beat 1's end state is the streaming sidebar fill + the per-pulse Tool glow + flow animations; CTA is "Plan" (`e.cta.plan`) and renders after the 3 context pulses complete

#### Scenario: read-context types its own prompt

- **WHEN** the `read-context` beat resolves
- **THEN** the prompt-bar SHALL type `e.prompts.plan` = "Help me plan my dinners this week." (typing animation); the previous beat's `e.prompts.connect` text is REPLACED, not appended; this prompt persists into beat 3 as completed (non-typing) text

#### Scenario: read-context mounts in an idle state

- **WHEN** the `read-context` beat mounts AND the `Plan` CTA has not been clicked yet
- **THEN** the sidebar SHALL be empty (no header card, no context cards, no Tool pulses); the prompt-bar SHALL render the typed `e.prompts.plan` text + the `Plan` CTA; the user must explicitly click `Plan` to start the gathering animation. The beat SHALL NOT auto-start any animation on mount. The scene-file's `pulseSequence` field for this beat is OMITTED — all pulses route through the sidebar's `onLineMount` callback so the gathering-flag gate is honoured.

#### Scenario: Plan CTA triggers the gathering animation

- **WHEN** the user clicks `e.cta.plan`
- **THEN** the click handler SHALL flip `contextGathering` to `true` (causing the sidebar to start streaming the 4 cards) AND schedule a beat advance after ~8200 ms (matches the actual delay schedule: gathering header at t=0, then `HEADER_PAUSE_MS + (i-1) * STAGGER_MS_LINES` for the 3 tool reads + a ~800 ms post-last-flow buffer). The CTA SHALL be hidden during the gathering animation; the audience cannot click anything while it runs.

#### Scenario: Pause after the gathering header is half the normal stagger

- **WHEN** the gathering-context cards stream into the sidebar
- **THEN** the pause between card 0 (the silent "Gathering context…" header) and card 1 (the first real tool read) SHALL be `HEADER_PAUSE_MS` = 1200 ms — half the `STAGGER_MS_LINES` value of 2400 ms used between subsequent tool reads. Header has no flow animation, so its tail-pause can be tighter without breaking the "each flow plays in full before the next" rule. Final schedule: line 0 at t=0, line 1 at t=1200, line 2 at t=3600, line 3 at t=6000.

#### Scenario: read-context sidebar starts with a "Gathering context…" header card

- **WHEN** `contextGathering` is true
- **THEN** the FIRST sidebar card SHALL be `e.read.gathering` = "Gathering context…" with NO accompanying graph animation (no Tool pulse, no edge flow). It functions as a narration header that primes the audience for the per-tool reads that follow.

#### Scenario: read-context pulse sequence — Pantry, Calendar, Budget only

- **WHEN** the `read-context` beat's pulse sequence runs
- **THEN** exactly 3 Tools pulse in order: `tool-pantry` → `tool-calendar` → `tool-budget`. `tool-shopping-list` SHALL NOT pulse in this beat (it is a write-only destination; reading from an empty shopping list has no narrative). After the silent "Gathering context…" card, each subsequent context card streams into the sidebar simultaneously with its tool pulse + edge-flow animation; per-card stagger is ~2400 ms so each ~1.2 s flow animation completes fully (with a ~700 ms pause after) before the next card + pulse begins. Total beat-2 read sequence ≈ 9.6 s (4 cards × 2400 ms).

#### Scenario: Tool pulse renders as a flow / glow animation, NOT a blink

- **WHEN** a Tool pulses (in beat 2 read or beat 3 write)
- **THEN** the Tool node SHALL apply a CSS `tool-reading` class that animates a soft outward glow via `drop-shadow` (no scale, no opacity blink); simultaneously the connected `uses` edges SHALL apply an edge-flow class that animates `stroke-dashoffset` "marching dashes" along the edge stroke — the visual reads as data flowing through the edges, not as the node disappearing-and-reappearing

#### Scenario: Edge flow direction reflects read vs write

- **WHEN** a Tool pulses in `read-context` (beat 2 — agent gathering context)
- **THEN** the connected edges SHALL apply class `edge-flowing-reverse` whose keyframe animates `stroke-dashoffset 0 → +32`; the visual reads as dashes flowing FROM the Tool toward the ProcessStep (data flowing OUT of the Tool)
- **WHEN** a Tool pulses in `take-actions` Phase 2 (beat 3 — agent writing actions)
- **THEN** the connected edges SHALL apply class `edge-flowing` whose keyframe animates `stroke-dashoffset 0 → -32`; the visual reads as dashes flowing FROM the ProcessStep toward the Tool (data flowing INTO the Tool)

#### Scenario: read-context per-pulse sidebar card + node highlight

- **WHEN** each pulse in the `read-context` sequence fires
- **THEN** simultaneously: (a) a sidebar card streams into the right-edge `StreamingContextPanel` carrying the agent's conversational narration for that tool, and (b) if the read names structural elements, those elements flash in the graph. Specifically:
  - Pantry pulse: sidebar card "Checking pantry… missing lentils, celery and fennel."; the 3 ingredient nodes `ing-lentils`, `ing-celery`, `ing-fennel` flash for ~600 ms.
  - Calendar pulse: sidebar card "Looking at calendar… dinners free all week."; no graph node highlight.
  - Budget pulse: sidebar card "Budget allows the full plan."; no graph node highlight.

#### Scenario: read-context does not mutate the graph

- **WHEN** the `read-context` beat is active
- **THEN** no new nodes are added; no edges are added; the visible-set fade-in at beat mount is an opacity reveal of pre-existing universe nodes (not a write); pulses + flashes are visual only

#### Scenario: take-actions has TWO phases — Execute CTA splits them

- **WHEN** the `take-actions` beat first mounts (Phase 1)
- **THEN** the sidebar continues to show beat-2's 3 context lines (not cleared); the panel header still reads "Agent context"; the prompt-bar CTA is `e.cta.execute` = "Execute"; NO action cards render yet; the camera stays at beat-1's viewBox `483 890 1118 770` (NO pan, NO zoom across vignette E)

#### Scenario: Execute CTA flips into Phase 2 without advancing the beat

- **WHEN** the user clicks `e.cta.execute`
- **THEN** the handler SHALL flip `actionsExecuted` to true; the beat SHALL NOT advance (the beat list is unchanged); on the next render the sidebar header switches to `e.actionPanel.header` = "Agent actions"; the beat-2 context lines fade out; the 8 action cards begin streaming in one per 400 ms; each card pulses its parent Tool via the same flow + glow animation as beat 2

#### Scenario: take-actions Phase 2 — 8 cards stream into sidebar with Tool pulses

- **WHEN** `actionsExecuted` is true
- **THEN** exactly 8 action cards stream into the sidebar slot one per 400 ms (~3.2 s total) in narrative order; each card carries an app icon, a bold title, and a muted subtitle; as each card streams in, its parent Tool pulses (cards 1–5 pulse `tool-calendar`, cards 6–8 pulse `tool-shopping-list`)

#### Scenario: take-actions action card set

- **WHEN** the `take-actions` beat's `actionCards` are read
- **THEN** the array contains exactly 8 entries in this order:
  1. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-mon.title', subtitleKey: 'e.actions.cal-mon.subtitle'}` — "Calendar event added" / "Mon · Pasta with fennel sauce"
  2. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-tue.title', subtitleKey: 'e.actions.cal-tue.subtitle'}` — "Calendar event added" / "Tue · Bolognese (lentils)"
  3. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-tue-preheat.title', subtitleKey: 'e.actions.cal-tue-preheat.subtitle'}` — "Preheat reminder set" / "Tue 18:42 · 200°C"
  4. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-wed.title', subtitleKey: 'e.actions.cal-wed.subtitle'}` — "Calendar event added" / "Wed · Caponata"
  5. `{toolId: 'tool-calendar', iconKey: 'calendar', titleKey: 'e.actions.cal-fri.title', subtitleKey: 'e.actions.cal-fri.subtitle'}` — "Calendar event added" / "Fri · Tomatensuppe"
  6. `{toolId: 'tool-shopping-list', iconKey: 'shopping', titleKey: 'e.actions.shop-lentils.title', subtitleKey: 'e.actions.shop-lentils.subtitle'}` — "Added to shopping list" / "+ lentils"
  7. `{toolId: 'tool-shopping-list', iconKey: 'shopping', titleKey: 'e.actions.shop-fennel.title', subtitleKey: 'e.actions.shop-fennel.subtitle'}` — "Added to shopping list" / "+ fennel"
  8. `{toolId: 'tool-shopping-list', iconKey: 'shopping', titleKey: 'e.actions.shop-celery.title', subtitleKey: 'e.actions.shop-celery.subtitle'}` — "Added to shopping list" / "+ celery"

#### Scenario: take-actions CTA timing

- **WHEN** the `take-actions` beat is in Phase 2 mid-flight (cards still streaming)
- **THEN** no CTA SHALL render in the prompt bar (the Execute CTA is consumed, the Done CTA is not yet earned); the audience reads the action stream undistracted
- **WHEN** all 8 cards have landed
- **THEN** the prompt-bar MAY render `e.cta.done` (no-op handler — E is the terminal vignette) as a "demo finished" affordance

#### Scenario: take-actions sidebar auto-scroll

- **WHEN** the sidebar accumulates more action cards than fit in its viewport
- **THEN** the panel SHALL auto-scroll on each new card mount so the most recent card sits pinned at the bottom; older cards SHALL scroll off the top once the panel fills; final state SHALL show the most recent ~3-4 cards visible without manual scroll

#### Scenario: Preheat is an inline card, not a separate chip

- **WHEN** the `take-actions` beat's action stream resolves
- **THEN** the Tuesday 18:42 preheat reminder SHALL appear as card #3 in the action-card array (titleKey `e.actions.cal-tue-preheat.title`); the previously-spec'd standalone `NextActionChip` SHALL NOT render in any E beat; the `e.nextAction` copy key SHALL be removed

#### Scenario: Outputs beat is removed

- **WHEN** vignette E is read
- **THEN** there SHALL be no beat with id `outputs`; the previously-spec'd dock content (week-plan summary, shopping summary, next-action chip) SHALL be considered subsumed by the take-actions sidebar; the corresponding `e.outputs.*` copy keys SHALL be removed from `copy.en.json`

### Requirement: Scene rhythm

Cross-vignette cadence midpoints SHALL render the canonical world view for vignettes B, C, D. Vignette A and Vignette E SHALL be explicit exceptions: both SHALL open on the scaffold-only set (the 7 ontology nodes), NOT the full canonical world.

#### Scenario: A and E openers are scaffold-only

- **WHEN** the cadence leg2-in's destination is vignette `a` OR vignette `e`
- **THEN** the camera SHALL frame the scaffold-only viewBox; the visible-set SHALL be the 7-node ontology scaffold; the full canonical world SHALL NOT render at the destination's opener

#### Scenario: B/C/D openers unchanged

- **WHEN** the cadence leg2-in's destination is `b`, `c`, or `d`
- **THEN** the existing canonical-world-view behaviour SHALL apply unchanged (the canonical visible set paints at the opener camera, possibly subject to per-vignette focal-cluster dimming)

## ADDED Requirements

### Requirement: Vignette E camera stays locked across all 3 beats

The camera framing in vignette E SHALL be identical across all 3 beats — `world-opener`, `read-context`, `take-actions` all use the same viewBox (auto-computed by `layout-scenes.mjs` from the shared 11-node scaffold+Tools visible set, currently `483 890 1118 770`). No pan, no zoom, no camera spring during the vignette. All visual change is sidebar fill + node animations (glow, edge flow); the canvas viewport itself never moves.

#### Scenario: All three E beats share the same camera

- **WHEN** any of E's 3 beats resolve
- **THEN** `scene.computed.cameras[beat.id]` SHALL equal the same viewBox string — `world-opener`, `read-context`, `take-actions` all reference identical camera coords

#### Scenario: No zoomTargets for any E beat

- **WHEN** `scene-e.json`'s `computed.zoomTargets` is inspected after the rework
- **THEN** there SHALL be no entry for any E beat — no beat declares a `focalCluster` that would trigger zoom-target generation

#### Scenario: Beats 2 + 3 share beat 1's visible set

- **WHEN** the `read-context` or `take-actions` beat's `visibleNodes` is read
- **THEN** it SHALL be exactly the 11-node list `[domain-process, proc-home-cooking, pstep-procure, pstep-plan, pstep-prep, pstep-cook, class-recipe, tool-pantry, tool-calendar, tool-shopping-list, tool-budget]` — the same set beat 1 reveals. Recipes, ingredients, dietary SHALL NOT render in any E beat.

### Requirement: Beat 1 → Beat 2 transition is intra-beat reveal + advance, not a sub-beat

E's `world-opener` SHALL drive the Tool reveal as part of the CTA-click handler, NOT as a separate beat. The handler flips `toolsRevealed` (causing the fade) AND schedules an advance to `read-context` after ~600 ms (matching the fade duration). There SHALL be no `apps-connected` intermediate beat. This preserves the 3-beat total count.

#### Scenario: Single click drives both the reveal and the advance

- **WHEN** the user clicks `e.cta.connect`
- **THEN** the Tools fade in over ~600 ms AND the beat advance to `read-context` fires after the same ~600 ms delay; the audience does not need a second click to proceed

### Requirement: Per-action card narrative coherence with D-Adapt

The 8 action cards in `take-actions` SHALL carry the D-Adapt → E-Automate narrative bridge explicitly. Card 2 SHALL name "Tue · Bolognese (lentils)" (or equivalent text referencing the substitution); card 6 SHALL name "+ lentils" — these two together carry the link visibly.

#### Scenario: Bolognese-lentils card present

- **WHEN** the action-card array is read
- **THEN** there SHALL be at least one calendar-icon card whose subtitle text contains both "Bolognese" and "lentils"

#### Scenario: Lentils shopping card present

- **WHEN** the action-card array is read
- **THEN** there SHALL be at least one shopping-icon card whose subtitle text contains "lentils"

### Requirement: Tool node labels carry the "API" suffix

The 4 Tool nodes' visible labels SHALL read `"<App name> API"` — `Calendar API`, `Pantry API`, `Shopping list API`, `Budget API`. The suffix makes the integration semantics explicit at audience distance: the cooking-process scaffold reaches OUT through APIs, not generic apps. Labels resolve from `copy.en.json` keys `nodes.tool.{calendar,pantry,shoppingList,budget}`.

#### Scenario: Tool label values

- **WHEN** `copy.en.json` is read
- **THEN** `nodes.tool.calendar` = "Calendar API"; `nodes.tool.pantry` = "Pantry API"; `nodes.tool.shoppingList` = "Shopping list API"; `nodes.tool.budget` = "Budget API"

### Requirement: tool-budget canonical position nudged below the cluster

`tool-budget`'s canonical y-coordinate SHALL be `1219` (was `1174` — nudged down 45 px, which is 80% of the 56 px Tool height). The change separates `tool-budget` from the `tool-pantry`/`tool-shopping-list` cluster so the 4-Tool group reads as a 2 × 2 arrangement instead of a horizontal row. Both `src/scenes/world.json` and `src/data/world-pins.json` carry the new position so a future `npm run layout:world` re-run preserves the nudge.

#### Scenario: tool-budget canonical position

- **WHEN** `src/scenes/world.json` is read
- **THEN** `positions["tool-budget"]` is `{x: 857, y: 1219}`

#### Scenario: tool-budget pin preserves the nudge

- **WHEN** `src/data/world-pins.json` is read
- **THEN** it includes an entry `"tool-budget": {x: 857, y: 1219, pinned: true}`

### Requirement: Vignette E sidebar slot replaces the previous overlay-card layer

The right-edge `StreamingContextPanel` SHALL be the SINGLE rendering slot for beat-2 context cards AND beat-3 action cards. Beat-2 cards (dot-prefix style) clear out as beat-3 mounts; beat-3 cards (icon style) stream into the same slot. There SHALL be no canvas-anchored `ToolActionCard` overlay layer; the previously-spec'd 2 dense screenshot PNGs (`calendar-app.png`, `shopping-list-app.png`) SHALL be deleted from `src/assets/generated/`.

#### Scenario: Sidebar carries both beat-2 and beat-3 visuals

- **WHEN** vignette E is walked
- **THEN** beat 2 renders 3 dot-prefix context cards in the right panel; beat 3 clears them and renders 8 icon-bearing action cards in the same panel; no other on-canvas overlay component carries action visuals

#### Scenario: Old screenshot assets deleted

- **WHEN** `src/assets/generated/` is inspected after this change lands
- **THEN** there SHALL be no files named `calendar-app.png` or `shopping-list-app.png`; the only E-related asset PNGs SHALL be `app-icon-calendar.png` and `app-icon-shopping.png`

## REMOVED Requirements

### Requirement: Vignette E — Dynamic update with variant composition

**Reason:** Stale pre-D/E-swap content. This requirement described the "partner-turned-vegetarian" reclassification + variant composition narrative that — after `review-2-polish` swapped the letters — moved to vignette D ("Adapt"). It was never removed from the canonical spec when the swap landed; it now contradicts the post-swap "Vignette E (Automate)" requirement above. The D-Adapt requirements landed by `review-2-d-adapt` carry the actual vegetarian-reclassification + Substitution-reification semantics.

**Migration:** No code migration needed — the content this requirement described is fully covered by the existing canonical requirement "Vignette D (Adapt) — 3-beat reified-substitution mutation". Removing the stale E requirement just deletes the contradiction.
