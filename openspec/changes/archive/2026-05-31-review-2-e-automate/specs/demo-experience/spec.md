## ADDED Requirements

### Requirement: Vignette E (Automate) — 4-beat autonomous-action narrative

After the D/E swap (owned by `review-2-polish`), the vignette under letter `e` SHALL be the Automate vignette and the demo's finale. It SHALL comprise exactly 4 beats: `world-opener`, `read-context`, `take-actions`, `outputs`. Tools become visible during this vignette; the agent reads context from them, performs autonomous actions, and outputs a deliverable.

#### Scenario: Beat structure

- **WHEN** vignette `e` is read
- **THEN** it has exactly 4 beats with ids `world-opener`, `read-context`, `take-actions`, `outputs` in that order

#### Scenario: world-opener beat — tool reveal

- **WHEN** the `world-opener` beat resolves AND the user enters via cadence (typical path)
- **THEN** `worldView: true`; the 4 Tool nodes become visible (opacity 1) as part of the leg2-in fade (per the foundation's tools-opacity-on-leg2-in-to-E rule); `uses` edges from ProcessSteps to Tools become visible alongside; prompt copy "Run my week — plan, shop, prep." (or equivalent automation-forward framing); CTA "Plan"

#### Scenario: world-opener fallback when entered via jumpBeat

- **WHEN** the user enters via `jumpBeat` (capture mode replay), bypassing cadence
- **THEN** Tools are visible by the time the beat is settled; the implementation MAY trigger an intra-beat fade if needed so the audience sees the Tools at full opacity

#### Scenario: read-context beat — visual traversal

- **WHEN** the `read-context` beat resolves
- **THEN** the agent's context-reading is visualised: Tools pulse sequentially (Pantry → Calendar → Budget → DietaryRule) with brief highlight rings (~600ms each); a streaming side-panel on the canvas right edge fills with the data points the agent collected; recipes that satisfy the criteria highlight in sequence (5 of 8 recipes get a green ring + checkmark); CTA "Plan"

#### Scenario: read-context does not mutate the graph

- **WHEN** the `read-context` beat is active
- **THEN** no new nodes are added; no edges are added; visible state changes are purely visual (pulses, side-panel fills, highlight rings); the graph structure is identical before and after

#### Scenario: take-actions beat — app-screenshot assets fly in

- **WHEN** the `take-actions` beat resolves
- **THEN** 2 `ToolActionCard` overlays fade in, anchored at canonical-position offsets from their respective Tool nodes: `calendar-app.png` near `tool-calendar` (shows week meal-plan AND the highlighted "Tue 18:42 — Preheat 200°C" entry; the preheat is just another calendar event); `shopping-list-app.png` near `tool-shopping-list` (shows 7 items added). Each card fades in over ~600ms with a slight stagger between cards

#### Scenario: take-actions arrow animation (optional)

- **WHEN** each app card flies in
- **THEN** an optional thin animated polyline from the relevant recipe node → through the Tool node → to the card may render briefly (~400ms) to land "graph context drove this action"; if not implemented, the spatial anchoring (card adjacent to Tool) carries the connection on its own

#### Scenario: outputs beat — week-plan dock

- **WHEN** the `outputs` beat resolves
- **THEN** the dock fills with the week plan, the shopping-list summary, the next-action chip; app cards from `take-actions` remain visible; CTA is null (end-of-vignette Continue, but this is the demo's finale so the Continue may have no destination)

#### Scenario: Week plan content — narrative coherence with D-Adapt

- **WHEN** the week plan content resolves (in both the calendar-app asset AND the dock copy)
- **THEN** all listed dinners are vegetarian (consistent with partner-vegetarian rule active since D-Adapt); Tuesday's entry is "Bolognese (lentils)" — explicitly showing the D-Adapt substitution as the actual choice the agent made; the preheat event sits inside Tuesday's calendar slot (no separate smart-oven Tool needed)

#### Scenario: Shopping list content — narrative coherence with D-Adapt

- **WHEN** the shopping list content resolves
- **THEN** it includes `lentils` as one of the 7 items, highlighted with a small annotation (e.g. "new") so the audience reads it as the agent's direct application of the substitution learned in D-Adapt; the other 6 items are real ingredients required by the planned recipes minus pantry staples (Fennel, Celery, Pasta, Aubergine, Tomato passata, Crème fraîche)

### Requirement: ToolActionCard component

The renderer SHALL include a `ToolActionCard` component analogous to `SourceCard` for the app-screenshot overlays. The component takes a tool id, an asset href, a position, and an optional scale; renders the PNG as an SVG `<image>` with a drop-shadow filter; animates entry / exit via framer-motion.

#### Scenario: ToolActionCard renders an image with drop-shadow

- **WHEN** a `ToolActionCard` mounts
- **THEN** it renders an `<image>` element inside a `<motion.g>`; entry: opacity 0 → 1 + scale 0.9 → 1; exit: opacity 1 → 0 + scale 1 → 0.85; duration ~600ms; transform-origin at the card's position; the `<image>` carries the `--source-card-shadow` filter (re-using the existing drop-shadow token)

#### Scenario: Three asset slots wired

- **WHEN** the `take-actions` beat renders
- **THEN** Canvas reads `beat.toolActionCards: Array<{ toolId, assetKey, scale? }>` and renders one `ToolActionCard` per entry; assetKey resolves to a static lookup (`calendar-app` → `calendarAppPng`; `shopping-list-app` → `shoppingListAppPng`)
