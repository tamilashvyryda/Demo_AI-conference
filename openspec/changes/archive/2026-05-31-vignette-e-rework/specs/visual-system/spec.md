## MODIFIED Requirements

### Requirement: App-screenshot assets exist + render at projection-readable size

E's `take-actions` beat SHALL render action visuals exclusively in the right-edge sidebar (the existing `StreamingContextPanel`). It SHALL NOT use canvas-anchored overlay assets (no per-action PNGs, no app-screenshot PNGs anchored to Tool nodes). The only asset PNGs E may reference are two small app-icon PNGs (`app-icon-calendar.png`, `app-icon-shopping.png`, ~32 px render size) embedded inside the sidebar cards.

#### Scenario: Only two PNG assets, both small icons

- **WHEN** `src/assets/generated/` is scanned for E-related assets after this change lands
- **THEN** exactly two files SHALL exist for E: `app-icon-calendar.png` and `app-icon-shopping.png`; no `calendar-app.png`, no `shopping-list-app.png`, no per-card calendar/shop PNGs from any prior iteration

#### Scenario: Icons are chromakeyed transparent

- **WHEN** an app-icon PNG is inspected
- **THEN** its outer background is transparent (alpha = 0 outside the icon glyph); the icon itself is a solid coloured rounded-square with a contrasting glyph; generated via `assetgen --transparent`

#### Scenario: Icon legibility at 32 px

- **WHEN** an app icon renders inside an `ActionCard` at its target size (~32 × 32)
- **THEN** the icon SHALL read as the intended app type (calendar / shopping) at audience distance; if a 32 px render is illegible the asset SHALL be regenerated, not rescaled larger

### Requirement: Pulse animation for context-reading visual

The renderer SHALL support a pulse animation on individual nodes. In vignette E this drives two distinct beats:

- Beat 2 (`read-context`): a beat-mount pulse sequence walks `tool-pantry` → `tool-calendar` → `tool-budget` (3 Tools only; `tool-shopping-list` is excluded as a write-only destination). Each pulse fires for ~600 ms with a ~400 ms stagger. A sidebar card streams in alongside each pulse (synchronised via the same scheduler).
- Beat 3 (`take-actions`): pulses fire per-action — each `actionCards` entry's `toolId` field drives a pulse on that Tool simultaneous with the card's sidebar entry. 5 calendar-card arrivals → 5 `tool-calendar` pulses; 3 shopping-card arrivals → 3 `tool-shopping-list` pulses.

#### Scenario: read-context tools pulse sequence

- **WHEN** the `read-context` beat resolves
- **THEN** `tool-pantry`, `tool-calendar`, `tool-budget` SHALL pulse in that order with ~400 ms stagger; `tool-shopping-list` SHALL NOT pulse in this beat

#### Scenario: take-actions per-card pulse

- **WHEN** each `actionCards` entry mounts in the sidebar
- **THEN** the Tool named in the entry's `toolId` field SHALL pulse for ~600 ms simultaneously with the card's appearance; the two animations SHALL share a single scheduler (no independent timers that could drift)

#### Scenario: Pantry-pulse also flashes the 3 named ingredients

- **WHEN** the `tool-pantry` pulse fires in `read-context`
- **THEN** alongside the Tool pulse, the 3 ingredient nodes `ing-lentils`, `ing-celery`, `ing-fennel` SHALL flash for ~600 ms (the same `node-pulse` animation); they are the structural elements the pantry-read narration names

#### Scenario: CSS class for pulse

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains `.node-pulse` keyframe + animation rules; the keyframe duration matches the per-beat pulse stagger so animations don't overlap their successors

## ADDED Requirements

### Requirement: Sidebar action-card visual treatment

Beat 3's action cards in the right-edge `StreamingContextPanel` SHALL share a consistent visual treatment: a small app icon (~32 px square, PNG from the bundled set) on the left, a bold title text (font-weight ≥ 600), and a muted subtitle text (font-weight 400, lower contrast) on a second row. Cards SHALL have a subtle background fill or border that distinguishes them from the bare panel; no drop-shadow inside the panel.

#### Scenario: Two-row card with icon

- **WHEN** an action card renders
- **THEN** it contains an `<img>` element referencing the bundled app-icon PNG (via static import), a bold `<span>` for the title, and a muted `<span>` for the subtitle; the layout is icon-on-left + two stacked text rows; no third row, no inline chip, no per-card shadow

#### Scenario: Calendar vs shopping cards visually distinguishable

- **WHEN** calendar-icon cards render alongside shopping-icon cards
- **THEN** the visual distinction MAY come from the icon itself (orange-accented calendar vs green-accented shopping) and/or from a subtle accent-colour treatment on the card border; the cards SHALL NOT use radically different shapes or layouts

### Requirement: Sidebar context-card visual treatment (beat 2)

Beat 2's context cards in the same panel SHALL use a distinct, simpler treatment: a small coloured dot prefix (~8 px diameter) on the left, conversational text in the agent's voice, NO icon, NO subtitle row. The dot colour matches the tool the card is reporting on (Pantry: muted blue, Calendar: muted blue, Budget: muted blue — uniform dot colour acceptable since the text names the tool). Distinct from beat-3 action cards by virtue of "dot vs icon" and "single text vs title+subtitle".

#### Scenario: Single-row card with dot prefix

- **WHEN** a beat-2 context card renders
- **THEN** it contains a small coloured dot element + a single text span; no icon, no second row; the visual differs clearly from beat-3 action cards so the audience reads "this is reading" vs "this is acting"

### Requirement: Sidebar auto-scroll on card arrival

The `StreamingContextPanel` SHALL auto-scroll its inner content on each new card mount so the most-recently-mounted card sits pinned at the bottom of the visible viewport. CSS `scroll-behavior: smooth` SHALL drive the animation. Older cards SHALL scroll off the top once the panel fills; no manual scrollbar is exposed.

#### Scenario: Latest card pinned at bottom

- **WHEN** a new card mounts in the panel after the panel content already fills the viewport
- **THEN** the panel SHALL smoothly scroll so the new card is fully visible at the bottom edge; the oldest card(s) scroll out of view at the top; the panel SHALL NOT render a visible scrollbar

#### Scenario: Final state shows recent cards only

- **WHEN** the take-actions beat completes (all 8 cards have mounted) and the panel viewport holds fewer than 8 cards
- **THEN** the visible state SHALL show the most recent ~3-4 cards (the exact count depends on viewport height); the older cards are scrolled out of view but remain in the DOM (no card is destroyed during the beat)

### Requirement: Tools opacity gate carve-out for E's beat-1 intra-beat reveal

The existing `toolsOpacityTarget` gate (which hides Tool nodes outside vignette E) SHALL be extended to support an intra-beat reveal: when vignette is `e` AND beat is `world-opener`, Tools render at opacity 0 by default, but flip to opacity 1 when `useSceneState.toolsRevealed` is `true`. The flag is reset to `false` on every beat-1 mount; the connect-CTA handler flips it to `true`.

#### Scenario: Tools hidden at beat-1 entry

- **WHEN** vignette E is freshly entered (cadence leg2-in or jumpBeat) AND beat is `world-opener` AND no CTA has been clicked yet
- **THEN** `toolsOpacityTarget === 0`; all 4 Tool nodes render at opacity 0

#### Scenario: Tools revealed by CTA click

- **WHEN** the user clicks `e.cta.connect` on the `world-opener` beat
- **THEN** `useSceneState.toolsRevealed` is set to `true`; on the next render `toolsOpacityTarget === 1`; the 4 Tools fade in over ~600 ms via the existing fade transition on the Tool node group

#### Scenario: Tools-revealed flag survives the advance

- **WHEN** the connect handler advances to `read-context` (~600 ms after the flag flip)
- **THEN** Tools remain at opacity 1 in `read-context` (per the existing gate: outside `world-opener` Tools are always opacity 1 in vignette E); the `toolsRevealed` flag is no longer load-bearing past beat 1 but it does no harm if it persists

### Requirement: revealNonFocalOnMount beat flag

A new optional boolean field `Beat.revealNonFocalOnMount` SHALL govern beat-2-style "fade everything in on mount" behaviour. When `true`, every visible canonical node NOT in `focalCluster` (and every edge with at least one such endpoint) SHALL fade IN from opacity 0 to opacity 1 over ~800 ms when the beat mounts. This is the inverse polarity of the existing `fadeNonFocalOnZoom` (which fades OUT during a zoom dive). The two flags SHALL NOT be set on the same beat simultaneously.

#### Scenario: Non-focal nodes fade in

- **WHEN** a beat carries `revealNonFocalOnMount: true` and `focalCluster: [...]`
- **THEN** on beat mount, every visible node not in the focal cluster opacity-animates 0→1 over ~800 ms; focal cluster nodes (which were already visible from the previous beat) remain at opacity 1 throughout

#### Scenario: Non-focal edges fade in

- **WHEN** `revealNonFocalOnMount: true`
- **THEN** every edge whose endpoints contain at least one non-focal visible node SHALL also opacity-animate 0→1 in lockstep with the node fade; edges between two focal-cluster nodes stay at opacity 1

#### Scenario: Mutually exclusive with fadeNonFocalOnZoom

- **WHEN** a beat declares both `revealNonFocalOnMount: true` AND `fadeNonFocalOnZoom: true`
- **THEN** behaviour is undefined; the configuration SHALL be considered a lint failure and SHOULD be caught by `npm run lint:layout` or similar
