## Why

Per the review-2 grill, vignette E (after the D/E swap; previously D content) becomes the "Automate" vignette and the demo's finale. Its key audience promise: **the graph provides the LLM agent with context to perform autonomous tasks across external systems.** The previous D narrative did not land this point because (a) the external systems rendered as ConnectorPanels chrome with no graph membership ("here's a calendar icon but the agent doesn't reach it via the graph"); (b) beat 2 had no prompt or CTA; (c) the agent's actions appeared as dock bullet-list text rather than visible operations on external systems.

This change rebuilds the vignette as a 4-beat structure where the agent:
1. Connects to the user's apps (Tool nodes reveal, integrated into the graph);
2. Reads context from the graph (highlighting nodes as it goes);
3. Takes autonomous actions in external apps (app-screenshot assets fly in showing the operations performed);
4. Outputs the deliverable (week plan + summary of actions taken).

The Tool nodes (defined and pre-placed by `review-2-ontology`, hidden until this vignette) are the visible bridge between graph and external systems. App-screenshot assets (generated PNG images styled like real app UIs) anchor to Tool nodes and show the side-effects.

## What Changes

### Vignette content under letter `e` (post D/E swap, owned by `review-2-polish`)

Four beats; one prompt; one CTA per advancing beat:

**Beat 1 — `world-opener`** (the "Connect to my favourite apps" beat):
- Camera starts at world view (full canonical world, dietary visible after D-Adapt landed; Tools STILL HIDDEN at opacity 0).
- Prompt: "Connect to my kitchen apps." (or "Run my week — plan, shop, prep." per the grill answer)
- CTA: "Connect"
- On click → the 4 Tool nodes fade in at canonical positions; `uses` edges from ProcessSteps fade in alongside; brief celebratory animation (~600ms) marks the Tools as "now visible".
- Visible: full canonical world + Tools (after click).

**Beat 2 — `read-context`**:
- Mutation: visual-only. The agent traverses the graph reading context. Implementation:
  - Tools sequentially pulse as the agent "reads" them (Pantry pulses → ShoppingList pulses → Calendar pulses → Budget pulses).
  - For each tool pulse, the `uses` edge from the ProcessStep also pulses + a streaming side-card on the right shows the data the agent collected from that tool (e.g. "Pantry → 4 nights free, 12 staples available"; "Calendar → Tuesday 18:42 free for 90 min").
  - Recipes that match the criteria highlight in sequence.
- Prompt: none (carries from opener)
- CTA: "Plan"
- The graph is NOT mutated — this is a read-only beat. Visual emphasis is on traversal.

**Beat 3 — `take-actions`**:
- Mutation: 2 app-screenshot assets fly in, anchored to their respective Tool nodes:
  - Calendar app card appears near `tool-calendar`, showing the scheduled meal-plan entries AND a highlighted "Tue 18:42 — Preheat 200°C" sub-entry (the preheat is just another calendar event, per the resolution of the Tool/Equipment overlap — no separate smart-oven Tool)
  - Shopping list card appears near `tool-shopping-list`, showing items added
- Each card has a brief animation (~600ms scale + opacity from 0.9 → 1) and reads at projection scale.
- Prompt: none (carries)
- CTA: "Done" (or null with end-of-vignette Continue) — TBD via implementation; spec allows either

**Beat 4 — `outputs`**:
- Dock panel fills with the week plan + shopping list (per existing scene-d content but moved here under the new mapping).
- App-screenshot cards remain visible.
- CTA: null (end-of-vignette Continue).

### App-screenshot assets

Two new PNG assets generated via the `assetgen` tool (per the user's earlier instruction — "Generated app-screenshot assets (like A's source cards)"):

- `calendar-app.png`: A stylised calendar app UI showing meal entries (Mon: Pasta with fennel sauce; Tue: Apfelkuchen; Wed: Caponata; Fri: Tomatensuppe) PLUS a highlighted preheat-event sub-entry on Tuesday at 18:42. The preheat is just another calendar event (no separate smart-oven Tool exists per the resolution).
- `shopping-list-app.png`: A stylised shopping list UI showing 7 items added (Fennel, onions, garlic, pasta, butter, sugar, apples).

Assets sit in `src/assets/generated/`; imported in a new `ToolActionCard` component analogous to `SourceCard`.

### Tool reveal mechanics

Per `review-2-ontology`: `useSceneState` exposes `toolsOpacityTarget`. This vignette's `world-opener` beat advance transitions `toolsOpacityTarget` to 1 (the click is the trigger). Tools fade in via existing motion.g wrappers. `uses` edges fade in alongside.

### No new node types

This change uses Tool + ProcessStep + Class types defined by `review-2-ontology`. No universe instance additions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `demo-experience` — vignette E narrative (4 beats with tool reveal + agentic actions).
- `visual-system` — adds `ToolActionCard` component for app-screenshot assets.

## Impact

- `src/assets/generated/calendar-app.png`, `shopping-list-app.png` — new PNG assets, generated via assetgen.
- `src/components/Canvas/ToolActionCard.tsx` — new component analogous to `SourceCard.tsx`.
- `src/scenes/scene-e.json` — REWRITTEN by this change to hold the Automate content (4 beats per the spec). Whatever was previously in scene-e.json (the old Adapt content) is overwritten; D-Adapt's new narrative is written into scene-d.json by that branch. No "swap" step is involved.
- `src/content/copy.en.json` — copy keys for prompts, CTAs, narration of the 4 beats; remove or migrate obsolete keys.
- `src/state/use-scene-state.ts` — `toolsOpacityTarget` transition triggered by the world-opener → read-context beat advance (not by cadence; this is intra-vignette).
- `src/components/Canvas/Canvas.tsx` — render the `ToolActionCard` layer when beat carries `toolActionCards: [...]`.
- `openspec/specs/demo-experience/spec.md` — modified per the change.
- `openspec/specs/visual-system/spec.md` — modified per the change.

## Preserves

- **Tool nodes hidden in A/B/C/D**: this vignette is the ONLY place Tools become visible. The cadence into this vignette triggers the reveal (per `review-2-ontology`'s spec, the leg2-in to `e` is the cadence transition). The intra-vignette click on `world-opener`'s CTA can ALSO trigger the reveal if the user enters via a non-cadence path (jumpBeat in capture mode); implementation should handle both.
- **App-screenshot assets render in the same layer pattern as source-cards**: above the graph in z-order, with a drop-shadow filter.
- **Canonical world layout** (per `review-2-ontology` two-phase): Tool positions are baked into world.json; this vignette reveals them but doesn't move them.
