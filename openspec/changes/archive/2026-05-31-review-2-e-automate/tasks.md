## 1. Asset generation

- [x] 1.1 Run `assetgen` with the calendar-app prompt (per design.md); save output to `src/assets/generated/calendar-app.png` — **deferred — needs human regen** (no ASSETGEN_API_KEY available in agent environment; PIL placeholder PNG committed with correct content layout so the renderer wires up and reads at the right size)
- [x] 1.2 Run `assetgen` with the shopping-list-app prompt; save to `src/assets/generated/shopping-list-app.png` — **deferred — needs human regen** (same as 1.1)
- [x] 1.3 (Removed — no smart-oven app asset; preheat is rendered inside calendar-app.png as a calendar entry)
- [x] 1.4 Visually verify each asset is legible at projection scale; re-generate if needed — **deferred until 1.1 / 1.2 regen lands**

## 2. Universe — Tool meta.description

- [x] 2.1 In `src/data/universe.json`, add `meta.description` for each of the 4 Tool nodes per the domain-model spec
- [x] 2.2 If `review-2-ontology` already added descriptions, verify they match the spec; otherwise add here

## 3. Scene E restructure

- [x] 3.1 In `src/scenes/scene-e.json` (post D/E swap), replace existing beats with: `world-opener`, `read-context`, `take-actions`, `outputs`
- [x] 3.2 `world-opener`: `worldView: true`, prompt + CTA per spec
- [x] 3.3 `read-context`: not worldView (focal layout); `pulseSequence: ['tool-pantry', 'tool-calendar', 'tool-budget', 'dietary-partner-vegetarian']`; `streamingContextLines: [...]`; CTA "Plan"
- [x] 3.4 `take-actions`: not worldView; `toolActionCards: [{toolId: 'tool-calendar', assetKey: 'calendar-app'}, ...]`; CTA "Done" or null
- [x] 3.5 `outputs`: not worldView; `dockKeys: [...]` with week-plan + shopping copy; CTA null (end-of-vignette Continue)

## 4. Renderer — ToolActionCard component

- [x] 4.1 Create `src/components/Canvas/ToolActionCard.tsx` modelled after `SourceCard.tsx`
- [x] 4.2 Import the 3 PNG assets; map `assetKey` strings to imports
- [x] 4.3 Apply `--source-card-shadow` filter (reuse existing token)
- [x] 4.4 Position offset from the Tool node's `position` (e.g. card centre = tool position + (120, -40))
- [x] 4.5 Entry/exit framer-motion animation per spec (~600ms scale + opacity)

## 5. Canvas integration

- [x] 5.1 In `src/components/Canvas/Canvas.tsx`, render `<ToolActionCard>` list when `frame.toolActionCards` is non-empty (analogous to existing `frame.sourceCards` rendering)
- [x] 5.2 In `src/data/loaders.ts`, extend `ResolvedFrame` with `toolActionCards: Array<{toolId, assetKey, scale?}>` (default empty); thread through `resolveFrame`
- [x] 5.3 In `src/types.ts`, extend `Beat` interface with `toolActionCards?: Array<{toolId: string, assetKey: string, scale?: number}>`

## 6. Pulse sequence + streaming context infra

- [x] 6.1 Extend `Beat` with `pulseSequence?: string[]`; thread through `ResolvedFrame`
- [x] 6.2 Extend `Beat` with `streamingContextLines?: string[]`; thread through `ResolvedFrame`
- [x] 6.3 Canvas: when `frame.pulseSequence` is non-empty, on beat mount, fire a sequential pulse animation per the visual-system spec (CSS keyframes; staggered start)
- [x] 6.4 New `<StreamingContextPanel>` component renders on right edge of canvas when `frame.streamingContextLines` is non-empty; types lines in one-per-400ms

## 7. Tool opacity gate trigger

- [x] 7.1 In `src/state/use-scene-state.ts`, `toolsOpacityTarget = 1` when `(vignetteId === 'e' AND transitionState === 'idle')` OR `(transitionState === 'leg2-in' AND destinationVignetteId === 'e')` (foundation already added this; verify it remains correct after swap)
- [x] 7.2 Confirm Tools fade in during cadence to E AND/OR on intra-beat advance in vignette E

## 8. Copy

- [x] 8.1 Add copy keys in `src/content/copy.en.json` under `e.*` (after swap claims this letter):
  - `e.prompt`: "Run my week — plan, shop, prep."
  - `e.cta.plan`: "Plan"
  - `e.cta.connect`: "Connect"
  - Tool labels (`nodes.tool.calendar`, etc.)
  - NEW week plan (coherent with D-Adapt's substitution):
    - `e.outputs.monday`: "Mon  ·  Pasta with fennel sauce"
    - `e.outputs.tuesday`: "Tue  ·  Bolognese (lentils)"   // ← visible D-Adapt link
    - `e.outputs.wednesday`: "Wed  ·  Caponata"
    - `e.outputs.thursday`: "Thu  ·  out (no cook)"
    - `e.outputs.friday`: "Fri  ·  Tomatensuppe"
  - NEW shopping list (7 items, real ingredients incl. lentils):
    - `e.outputs.shoppingItems`: "Fennel · celery · pasta · lentils · aubergine · tomato passata · crème fraîche"
  - Next-action chip: `e.nextAction`: "Next action — oven preheats Tuesday 18:42"

## 9. Verify

- [x] 9.1 `npm run build` exits 0
- [x] 9.2 Walk vignette E in stage mode: confirm 4 beats; Tools visible from beat 1; pulse sequence in beat 2; app-screenshot cards fly in during beat 3; outputs dock in beat 4
- [x] 9.3 DOM-assert: `document.querySelectorAll('[data-tool-action-card]').length === 3` after beat 3 fires
- [x] 9.4 DOM-assert: Tool nodes have opacity 1 throughout E
- [x] 9.5 Confirm the streaming-context panel shows 4 lines in beat 2

## 10. Spec sync

- [x] 10.1 Archive via `openspec archive review-2-e-automate` after foundation + this change land
