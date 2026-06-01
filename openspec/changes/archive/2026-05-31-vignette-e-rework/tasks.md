## 1. Assets

- [x] 1.1 Run `assetgen gen "<calendar prompt>" -o src/assets/generated/app-icon-calendar.png --transparent --quality high --size 1024x1024`. Prompt: "A single rounded-square app icon, ~25% radius corners. Filled with warm orange (#E67E22). Centered white glyph: a simplified flat calendar — a square outline with a thin horizontal divider near the top representing the title bar, and 2 small white dots representing dates in the body. No text, no numbers, no clutter. Modern flat design. ABSOLUTELY no app store chrome, no shadow, no background image."
- [x] 1.2 Run `assetgen gen "<shopping prompt>" -o src/assets/generated/app-icon-shopping.png --transparent --quality high --size 1024x1024`. Prompt: "A single rounded-square app icon, ~25% radius corners. Filled with fresh green (#16A34A). Centered white glyph: a simplified flat shopping-list silhouette — a clipboard outline with 3 short horizontal lines (list items) inside. No text, no numbers, no clutter. Modern flat design. ABSOLUTELY no app store chrome, no shadow, no background image."
- [x] 1.3 Visually verify both icons render cleanly at 32×32 in the sidebar (download + open at small size); regenerate if either fails the "reads as the right app at 32 px" sanity check.

## 2. Scene wiring (`src/scenes/scene-e.json`)

- [x] 2.1 Reduce beats from 4 to 3 — delete the `outputs` beat block; rename ids if needed
- [x] 2.2 `world-opener`: `visibleNodes` = the 7 scaffold ids; `visiblePredicates` = `["isA", "hasStep", "uses"]`; `worldView: true`; `ctaKey: "e.cta.connect"`; no `actionCards`; no `pulseSequence`; no `streamingContextLines`
- [x] 2.3 `read-context`: `visibleNodes: null` (full canonical via cadence rule), `worldView: true`, `focalCluster: [tool-pantry, tool-calendar, tool-shopping-list, tool-budget, ing-lentils, ing-fennel, ing-celery, pstep-plan, pstep-procure, pstep-prep]` (drives the Tools-centred zoom viewBox); `revealNonFocalOnMount: true` (new flag); `ctaKey: "e.cta.plan"`; `pulseSequence: ["tool-pantry", "tool-calendar", "tool-budget"]`; `streamingContextLines: ["e.read.pantry", "e.read.calendar", "e.read.budget"]`; per-card timing matches the pulse order (one card per pulse)
- [x] 2.4 `take-actions`: `visibleNodes: null`, `worldView: true`, `focalCluster` omitted (full world view), `ctaKey: "e.cta.done"`; `actionCards` = the 8-entry array per the proposal table (each entry `{toolId, iconKey, titleKey, subtitleKey}`); `pulseSequence` derived from `actionCards` toolId field at runtime (not duplicated in scene JSON)
- [x] 2.5 Verify `npm run layout:scenes` generates a `cameras.read-context` viewBox that frames the Tools-centred cluster + flags the 3 pulses correctly; spot-check viewBox values land sensibly
- [x] 2.6 Verify `lintSkip: true` is NOT needed on any E beat after the rework (the visible-set sizes should pass standard layout-lint)

## 3. Copy (`src/content/copy.en.json`)

- [x] 3.1 Add `e.prompts.connect` = "Connect to my kitchen apps."
- [x] 3.2 Keep `e.cta.connect`, `e.cta.plan`, `e.cta.done`. Verify all 3 are present.
- [x] 3.3 Add beat-2 read narration keys: `e.read.pantry` = "Checking pantry… missing lentils, celery and fennel.", `e.read.calendar` = "Looking at calendar… dinners free all week.", `e.read.budget` = "Budget allows the full plan."
- [x] 3.4 Add per-card title + subtitle keys for the 8 action cards. Suggested:
  - `e.actions.cal-mon.title` = "Calendar event added" / `.subtitle` = "Mon · Pasta with fennel sauce"
  - `e.actions.cal-tue.title` = "Calendar event added" / `.subtitle` = "Tue · Bolognese (lentils)"
  - `e.actions.cal-tue-preheat.title` = "Preheat reminder set" / `.subtitle` = "Tue 18:42 · 200°C"
  - `e.actions.cal-wed.title` = "Calendar event added" / `.subtitle` = "Wed · Caponata"
  - `e.actions.cal-fri.title` = "Calendar event added" / `.subtitle` = "Fri · Tomatensuppe"
  - `e.actions.shop-lentils.title` = "Added to shopping list" / `.subtitle` = "+ lentils"
  - `e.actions.shop-fennel.title` = "Added to shopping list" / `.subtitle` = "+ fennel"
  - `e.actions.shop-celery.title` = "Added to shopping list" / `.subtitle` = "+ celery"
- [x] 3.5 Remove obsolete keys: `e.nextAction`, `e.outputs.weekPlanHeader`, `e.outputs.shoppingHeader`, `e.outputs.monday|…|friday`, `e.outputs.shoppingItems`, `e.dockHeader`, `e.contextPanel.header` (if any are unused after rewiring)
- [x] 3.6 Grep verify: no remaining references to deleted keys in source

## 4. Runtime — types + state

- [x] 4.1 `src/types.ts`: ADD `Beat.actionCards?: Array<{toolId: string; iconKey: 'calendar' | 'shopping'; titleKey: string; subtitleKey: string}>`. REMOVE `Beat.toolActionCards`. ADD `Beat.revealNonFocalOnMount?: boolean`.
- [x] 4.2 `src/data/loaders.ts` `ResolvedFrame`: drop the `toolActionCards` field, add `actionCards`, add `revealNonFocalOnMount` boolean
- [x] 4.3 `src/state/use-scene-state.ts`: add `toolsRevealed: boolean` state, reset on beat change, flipped to true by a new `revealTools` callback returned alongside `advance`. `toolsOpacityTarget` gate reads `vignetteId === 'e' && (beat.id !== 'world-opener' || toolsRevealed) ? 1 : 0`.
- [x] 4.4 `src/App.tsx`: detect when vignette === 'e' AND beat === 'world-opener'; CTA `onCta` becomes `() => { sceneState.revealTools(); window.setTimeout(sceneState.advance, 600); }` (the 600 ms matches the Tools fade-in duration). Remove the `NextActionChip` render.
- [x] 4.5 `src/App.tsx` `promptKeyFor`: for E `world-opener` return `e.prompts.connect`; for `read-context` and `take-actions` return null (no prompt typing — beat 2 + 3 have their own visual mechanic)
- [x] 4.6 `src/App.tsx` `isTypingBeat`: include E `world-opener` (types the connect prompt)

## 5. Runtime — sidebar component

- [x] 5.1 `src/components/Canvas/StreamingContextPanel.tsx`: extend to accept TWO content types — `lines: string[]` (existing, dot-prefix render) AND `actionCards: Array<{iconKey, title, subtitle}>` (new). The render path branches on which is present (only one per beat).
- [x] 5.2 Implement dot-prefix render for `lines`: small coloured circle + text in a sans-serif row. One card per line. Color matches the tool the line is "about" (pantry/calendar/budget) via a per-line color prop or a tool-id map.
- [x] 5.3 Implement icon-bearing render for `actionCards`: `<img>` element for the icon (referencing the bundled PNG via a static map), bold title, muted subtitle in a smaller font. Card has a subtle border or background; matches the existing source-card visual idiom.
- [x] 5.4 Implement auto-scroll-to-bottom: panel inner `<div>` uses `scroll-behavior: smooth`; on each new card mount, scroll the panel so the latest card is at the bottom. Hide overflow content (no manual scrollbar).
- [x] 5.5 Stagger card mounts: a `useEffect` runs on beat-mount that walks `actionCards` (or `lines`) and `setTimeout`s each card's mount at `i * 400` ms. Same `setTimeout` chain also dispatches the per-card pulse via a `pulse(toolId)` callback prop.
- [x] 5.6 Beat-mount cleanup: clear in-flight timers when the beat changes (avoid late pulses firing on the next beat)
- [x] 5.7 Static asset import map for icons:
  ```ts
  import calendarIcon from '../../assets/generated/app-icon-calendar.png';
  import shoppingIcon from '../../assets/generated/app-icon-shopping.png';
  const ICON_MAP = { calendar: calendarIcon, shopping: shoppingIcon };
  ```

## 6. Runtime — Canvas integration

- [x] 6.1 `src/components/Canvas/Canvas.tsx`: drop the existing `ToolActionCard` render block (lines 482-496 in current Canvas.tsx). Add a render block for `actionCards` that delegates to `StreamingContextPanel` (the panel becomes the single source of truth for both beat 2's lines and beat 3's cards)
- [x] 6.2 Implement the `revealNonFocalOnMount` mechanic: when `beat.revealNonFocalOnMount === true` and `focalClusterIds !== null`, non-focal visible nodes opacity-fade FROM 0 TO 1 via beatT (inverse polarity of `fadeNonFocalOnZoom`). Both flags should not be set simultaneously on the same beat.
- [x] 6.3 Wire the per-card pulse: pulse handler reuses the existing `node-pulse` CSS class via direct DOM query (same pattern as `PulseTrigger`)
- [x] 6.4 Delete `src/components/Canvas/ToolActionCard.tsx`
- [x] 6.5 Delete the `NextActionChip` component definition in App.tsx

## 7. Verify

- [x] 7.1 `npm run build` exits 0
- [x] 7.2 Walk vignette E in stage mode end-to-end:
  - Beat 1: 7 scaffold nodes only; connect prompt types in; click Connect; 4 Tools fade in (~600 ms); beat advances to beat 2
  - Beat 2: full canonical world fades in (~800 ms); camera pans to Tools-centred zoom; 3 Tools pulse Pantry→Calendar→Budget with synchronised sidebar cards; ing-lentils/fennel/celery flash during the pantry pulse; CTA Plan appears at end
  - Beat 3: camera zooms out to full world view; sidebar clears beat-2 cards; 8 action cards stream in (400 ms stagger); each card pulses its parent Tool; sidebar auto-scrolls; CTA Done appears after card 8
- [x] 7.3 DOM-assert: at beat 1 entry, no `[data-node-type="Tool"]` nodes at opacity > 0; after Connect, 4 Tools at opacity 1
- [x] 7.4 DOM-assert: at beat 3 settled, 8 sidebar cards in DOM
- [x] 7.5 Confirm no console errors; no missing copy keys; no lingering NextActionChip

## 8. Spec sync + archive

- [x] 8.1 `openspec validate vignette-e-rework --strict` exits clean
- [x] 8.2 After implementation + user sign-off: `openspec archive vignette-e-rework`
- [x] 8.3 Confirm canonical specs (`openspec/specs/demo-experience/spec.md`, `openspec/specs/visual-system/spec.md`, `openspec/specs/configuration-surfaces/spec.md`) reflect the modified requirements post-archive
