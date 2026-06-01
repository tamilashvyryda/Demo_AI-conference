## Context

The previous D-Automate narrative had 3 beats — opener / agent-running / outputs — and the agent's actions appeared only as a bullet-list in the dock. The user's review-2 feedback: "very broken — this hasn't improved much... needs brainstorming/grilling. Doesn't work at all in its current form." Specifically: beat 2 missing prompt + CTA; the graph shown in beat 2 made no sense; the agent's autonomous actions had no visible operations.

Per the grill: 4-beat structure, app-screenshot assets, more automation-forward prompt, integrate Tool nodes into the graph. This change implements that direction now that the D/E swap makes this vignette the finale.

## Goals / Non-Goals

**Goals:**

- Each of the 4 beats has either a prompt+CTA or terminal content; no silent beats.
- Tool nodes are the visible bridge between graph and external systems. Their reveal in beat 1 lands the integration story.
- Agentic actions in beat 3 visibly happen IN external systems via the app-screenshot assets — not as dock text.
- The audience leaves seeing the full chain: graph context → agent reasoning → external-app operation → committed week plan.

**Non-Goals:**

- Not generating photoreal app screenshots; stylised but plausible.
- Not implementing real integrations; the app cards are static.
- Not adding new node types or universe content (foundation already added Tools + ProcessSteps).
- Not implementing the D/E content swap (owned by `review-2-polish`).

## Decisions

**Tool reveal trigger.**

Two paths into vignette E:
1. **Cadence-driven** (presenter clicks E in sidebar from elsewhere): leg2-in to E triggers `toolsOpacityTarget = 1` per the foundation contract. Tools are visible the moment E's `world-opener` beat resolves.
2. **Intra-vignette CTA** (presenter advances within E from a beat where `toolsOpacityTarget` was 0): the CTA click on `world-opener` triggers the transition.

In practice the presenter typically enters via the cadence (sidebar click), so (1) is the common path. (2) is a safety net for capture-mode replay. Both paths converge — tools are visible by the time `read-context` resolves.

Alternative considered: Tools always visible after foundation lands (no opacity gate). Rejected because the narrative of "Connect to my favourite apps" needs Tools to be ABSENT initially in earlier vignettes (the agent didn't have them until E asked for the connection).

**App-screenshot asset shape + placement.**

Each `ToolActionCard` renders as a near-fullscreen (or large-card) image overlay anchored at the canvas position of the corresponding Tool node. Implementation analogous to `SourceCard.tsx`:

```ts
<ToolActionCard
  toolId="tool-calendar"
  assetHref={calendarAppPng}
  position={frame.positions['tool-calendar']}
  scale={0.6}  // smaller than source-cards which are near-fullscreen
/>
```

Default card size: 420 × 280. Anchored such that the card's centre sits ~120px offset from the Tool node (so the Tool stays visible and the card sits beside it as an attached preview). 3 cards visible simultaneously in beat 3; they don't overlap because Tools are at separate canonical positions.

**Asset generation prompts (for assetgen).**

```
The two app cards share a coherent narrative thread: D-Adapt taught the
agent "swap beef for lentils in bolognese (partner-vegetarian)"; E-Automate
USES that knowledge — Tuesday's planned dinner is veggie bolognese, the
preheat is for the braise, the shopping list includes lentils. The visible
ingredient `lentils` on the shopping list is the audience's direct link
between the two vignettes.

calendar-app.png — A stylised week-view calendar app on a tablet-ish surface,
showing 4 dinner events (all vegetarian since the partner-vegetarian rule
applies) plus a highlighted preheat reminder embedded in Tuesday's slot:
  Monday — Pasta with fennel sauce
  Tuesday — Bolognese (lentils)   ← (highlighted; embedded sub-entry "18:42 Preheat 200°C")
  Wednesday — Caponata
  Friday — Tomatensuppe
The preheat entry reads as a calendar event, NOT a separate appliance UI.
The "(lentils)" annotation makes the substitution from D-Adapt visible at
projection scale. Modern flat design, light theme, no real-brand logos.
Subtle drop-shadow.

shopping-list-app.png — A stylised mobile-app shopping list, showing 7 items
each with a checkbox. Items are real ingredients required for the 4 planned
recipes (above) MINUS pantry staples. `lentils` is highlighted (e.g. with
a small "new" tag) since it's the substitute ingredient from D-Adapt:
  Fennel
  Celery
  Pasta
  Lentils   ← (highlighted "new" — the D-Adapt substitution)
  Aubergine
  Tomato passata
  Crème fraîche
Header reads "Added 7 items · Delivery Monday" (delivery has to land BEFORE the first cooking night — pasta-fennel on Monday evening and Bolognese on Tuesday both need the ingredients in the fridge). Modern flat design.

(No smart-oven-app.png — the preheat appears INSIDE the calendar app per the
Tool/Equipment resolution.)
```

The presenter or designer runs `assetgen` once with these prompts; PNGs land in `src/assets/generated/`. Import patterns follow `SourceCard`'s.

**Beat 2 (read-context) visual choreography.**

The agent traverses the graph reading context. Visual sequence (~3s, paced by presenter advance):

1. `tool-pantry` pulses (highlight ring scales 1.0 → 1.2 → 1.0 over 600ms). A streaming side-panel on the right edge shows "Pantry → 12 staples available".
2. `tool-calendar` pulses; side-panel adds "Calendar → 4 nights free, Tuesday 18:42 slot".
3. `tool-budget` pulses; side-panel adds "Budget → €60 remaining".
4. `dietary-partner-vegetarian` pulses (now visible since D-Adapt landed); side-panel adds "Dietary → partner-vegetarian active".
5. The 8 recipes evaluated against context; 5 highlight in sequence (visual: green ring + checkmark) as candidates for the week.

This beat does NOT mutate the graph. It demonstrates traversal.

Alternative considered: all pulses fire simultaneously. Rejected because the sequence reads as the agent THINKING through context, not parallel-magic.

**Beat 3 (take-actions) visual choreography.**

After CTA "Plan" click:

1. App-screenshot card 1 (`calendar-app.png`) flies in from the bottom-right anchored to `tool-calendar` (~600ms scale + opacity).
2. App-screenshot card 2 (`shopping-list-app.png`) flies in anchored to `tool-shopping-list` (~600ms, slight delay).
3. Brief arrow-from-graph-to-card animation: a thin line from the relevant recipe(s) → through the tool → to the action card (~400ms, fades).

The arrow animation reinforces "graph context drove the action". Implementation: animated polyline with stroke-dashoffset.

**Beat 4 (outputs) content.**

Dock fills with the week plan + shopping list summary. App-screenshot cards remain visible. CTA is null (end-of-vignette Continue). The 4-beat sequence ends here; presenter clicks Continue (or the demo ends since this is the finale).

Dock copy (carried over from previous D content):
- Week plan: Monday Pasta with fennel sauce; Tuesday Apfelkuchen; Wednesday Caponata; Thursday (no cook); Friday Tomatensuppe
- Shopping list summary: 7 items ordered
- Next action: oven preheats Tuesday 18:42

## Risks / Trade-offs

[**3 app-screenshot assets need generation before this vignette is presentable.**] → mitigation: assets are external (assetgen output, committed as PNGs to repo). Generation is a one-time setup. If they don't exist at first run, the renderer can fall back to a wireframe placeholder so the structure is testable without assets.

[**Beat 2's per-tool pulse sequence is presenter-paced — clicking too fast skips the choreography.**] → mitigation: each pulse is short (~600ms) and runs on intra-beat timer (not click-to-advance). Beat 2 has one CTA "Plan" — clicking it ends the beat. The pulse sequence runs continuously while beat 2 is active; if presenter clicks Plan immediately, sequence is cut short — acceptable since the audience saw at least some of it.

[**The arrow animation from graph → tool → app-card is fancy; may not implement well in framer-motion.**] → mitigation: spec it as a nice-to-have. If implementation is hard, drop the arrow and just have the card fly in from the tool's position. Audience still reads the connection because the card is anchored adjacent to the tool.

[**App-screenshot cards may distract from the graph view.**] → mitigation: the graph stays visible at low opacity (~0.4) when cards are present; cards dominate but the graph is still readable as backdrop. Cards exit at vignette end.

[**toolsOpacityTarget timing has two trigger paths (cadence vs intra-vignette).**] → mitigation: implementation uses a single state derived from `vignetteId === 'e' && (transitionState === 'idle' || transitionState === 'leg2-in')` OR an intra-vignette beat-advance trigger. Both paths converge cleanly.
