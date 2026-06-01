## 1. Type system extensions

- [x] 1.1 In `src/types.ts`, extend `NodeType` with `Process | ProcessStep | Class | Tool | Substitution`
- [x] 1.2 Add interface `ProcessNode` (extends BaseNode with `type: 'Process'`)
- [x] 1.3 Add interface `ProcessStepNode` (extends BaseNode with `type: 'ProcessStep'`)
- [x] 1.4 Add interface `ClassNode` (extends BaseNode with `type: 'Class'`)
- [x] 1.5 Add interface `ToolNode` (extends BaseNode with `type: 'Tool'`; optional `meta.description: string`)
- [x] 1.6 Add interface `SubstitutionNode` (extends BaseNode with `type: 'Substitution'`); update `GraphNode` union
- [x] 1.7 Extend `EdgePredicate` with `isA | uses | hasSubstitution | from | to | reason`

## 2. Universe content updates

- [x] 2.1 Add nodes to `src/data/universe.json`:
  - `domain-process` (type: Process)
  - `proc-home-cooking` (type: Process)
  - `pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook` (type: ProcessStep, with display names)
  - `class-recipe`, `class-dietary` (type: Class)
  - `tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget` (type: Tool; meta.description per the visual-system spec; 4 Tools — no `tool-smart-oven` per the grill, preheat-scheduling rides on tool-calendar)
  - `dietary-partner-vegetarian` (type: DietaryRule)
  - `ing-mushrooms`, `ing-jackfruit` (type: Ingredient)
- [x] 2.2 Add edges to `src/data/universe.json`:
  - `proc-home-cooking -[hasStep]-> pstep-*` (4 edges)
  - `pstep-procure -[uses]-> tool-pantry | tool-shopping-list | tool-budget`
  - `pstep-plan -[uses]-> tool-calendar | tool-budget | class-dietary`
  - `pstep-prep -[uses]-> tool-calendar` (prep blocks scheduled in calendar; preheat is also a calendar event so no separate Tool node)
  - `pstep-cook -[uses]-> class-recipe`
  - `proc-home-cooking -[isA]-> domain-process`
  - `class-recipe -[isA]-> domain-process`
  - `<recipe-id> -[isA]-> class-recipe` for all 8 recipes
  - `dietary-partner-vegetarian -[isA]-> class-dietary`
- [x] 2.3 Remove from `src/data/universe.json`:
  - 4 dietary instances (`dietary-vegetarian`, `dietary-vegan`, `dietary-gluten-free`, `dietary-peanut-allergy`) + their edges
  - `source-dietary` + its edges
- [x] 2.4 Add copy keys for new nodes to `src/content/copy.en.json` under `nodes.process`, `nodes.processStep`, `nodes.class`, `nodes.tool` (display labels for each new node id). KEY DISPLAY LABEL CHOICES per user grill: `class-recipe` → "Recipe"; `class-dietary` → "Dietary"; `domain-process` → "Process"; `proc-home-cooking` → "Home Cooking"; ProcessSteps display as "Procure", "Plan", "Prep", "Cook"; Tools display as "Calendar", "Pantry", "Shopping list", "Budget" (4 Tools — `tool-smart-oven` dropped per grill).
- [x] 2.5 Remove copy keys for the 4 deleted dietary rules and the deleted source

## 3. Bbox table updates

- [x] 3.1 In `scripts/layout-world.mjs`, extend `BBOX` with entries for `Process` (200×56), `ProcessStep` (160×44), `Class` (140×40), `Tool` (140×56), `Substitution` (120×32)
- [x] 3.2 In `scripts/layout-scenes.mjs`, extend `NATURAL_BBOX` with the same 5 entries
- [x] 3.3 In `src/data/loaders.ts`, extend `CANONICAL_BBOX` with the same 5 entries
- [x] 3.4 Assert via a quick consistency check (in `scripts/layout-world.mjs`) that all 3 tables agree

## 4. Two-phase force-layout in `scripts/layout-world.mjs`

- [x] 4.1 Identify scaffold node set: `domain-process`, `proc-home-cooking`, 4 ProcessSteps, 2 Class nodes, 4 Tool nodes, `dietary-partner-vegetarian` (12 nodes)
- [x] 4.2 Identify scaffold edge set: edges where BOTH endpoints are in the scaffold set
- [x] 4.3 Phase 1: run d3-force on scaffold subgraph for ≥ 300 iterations with the existing force settings (link forces, charge, bbox collide, centre gravity). Settle.
- [x] 4.4 Phase 1 cleanup: for every scaffold node, set `fx = x`, `fy = y` (immobile)
- [x] 4.5 Phase 2: load all canonical nodes (scaffold pinned + instances). Load all canonical edges. Run d3-force for ≥ 800 iterations (existing settings).
- [x] 4.6 Phase 3 (existing): run source-centroid override, then post-pass bbox-overlap jitter resolver (caps at 200 iterations; exit non-zero if not converged)
- [x] 4.7 Verify determinism: run `node scripts/layout-world.mjs` twice and confirm `world.json` is byte-identical

## 5. Canonical-set / canonical-predicate updates in `src/data/loaders.ts`

- [x] 5.1 Extend `CANONICAL_NODE_TYPES` to include `'Process', 'ProcessStep', 'Class', 'Tool', 'Substitution'`
- [x] 5.2 Extend `CANONICAL_PREDICATES` to include `'isA', 'uses', 'hasSubstitution', 'from', 'to', 'reason'`
- [x] 5.3 Verify `cadenceWorldNodeIds` excludes dietary (already does; just sanity-check that `dietary-partner-vegetarian` is in `dietaryNodeIds`)
- [x] 5.4 Add `toolNodeIds` export (subset of canonical, all `Tool` nodes) for the renderer's Tool-opacity gate
- [x] 5.5 Extend `cadenceWorldVisibleEdges` + `canonicalWorldVisibleEdges` derivations to filter on the new `CANONICAL_PREDICATES` set

## 6. Renderer: new node-type shapes + edge labels

- [x] 6.1 In `src/components/Canvas/nodes/Nodes.tsx`, add render branches for `Process`, `ProcessStep`, `Class`, `Tool`, `Substitution` per the visual-system spec
- [x] 6.2 Add `data-node-type` attribute on the node group so CSS can target by type
- [x] 6.3 Add CSS rules in `src/styles/app.css` for `.type-Process`, `.type-ProcessStep`, `.type-Class`, `.type-Tool`, `.type-Substitution` per visual-system spec
- [x] 6.4 Add token `--accent-4-soft` in `src/styles/tokens.css` (both dark + light) for Tool node hover states
- [x] 6.5 In `src/components/Canvas/Edges.tsx`, accept an `showLabels: boolean` prop; when true, render a `<text>` + `<rect>` label element at each edge midpoint
- [x] 6.6 Add a `predicateLabel(predicate: EdgePredicate): string` map per the demo-experience spec
- [x] 6.7 CSS class `.edge-label` in `src/styles/app.css` (mono font, projection-readable size, fill `text-primary`, with sibling `.edge-label-bg` for the rect)
- [x] 6.8 Wire edge-label opacity fade via `AnimatePresence` on the label-group when `showLabels` transitions false → true / true → false

## 7. Tool opacity gate (mirrors dietary)

- [x] 7.1 In `src/state/use-scene-state.ts`, expose `toolsOpacityTarget: 0 | 1` analogous to `dietaryOpacityTarget`. Default 0; transitions to 1 during leg2-in to vignette `e` (the Automate finale after the D/E swap owned by `review-2-polish`)
- [x] 7.2 In `src/components/Canvas/Canvas.tsx`, wrap Tool node groups in `motion.g` with `animate={{ opacity: toolsOpacityTarget }}` and `pointer-events` gated similarly to dietary
- [x] 7.3 For visible `uses`-edges where one endpoint is a Tool, also gate opacity on `toolsOpacityTarget` so orphan edges don't render

## 8. Scene-A opener restructure  (DEFERRED to review-2-polish per polish's task 2)

- [ ] 8.1 In `src/scenes/scene-a.json`, replace the existing `world-opener` beat (or add as `scaffold-opener` if needed):
  - `id: 'scaffold-opener'`
  - `worldView: true`
  - `visibleNodes`: explicit list of 8 scaffold nodes (domain-process, proc-home-cooking, 4 pstep-*, 2 class-*)
  - `visiblePredicates`: explicit list of `['isA', 'hasStep', 'uses']`
  - `showEdgeLabels: true`
  - `ctaKey`: 'a.cta.scaffoldOpener' (new copy key — "Start ingesting" or similar)
- [ ] 8.2 Add copy key `a.cta.scaffoldOpener` and a `a.narration.scaffoldOpener` for the recursive-process voice-over
- [ ] 8.3 Verify the opener camera frames the scaffold cluster (compute via `cameraFor(scaffoldNodeIds, ...)` in `layout-scenes.mjs`)
- [ ] 8.4 Per-source extract beats (`*-extract`) unchanged for now — the cumulative reveal still works since canonical positions are stable; `review-2-polish` may revise them further

## 9. Beat schema additions

- [x] 9.1 In `src/types.ts`, extend the `Beat` interface with optional `showEdgeLabels?: boolean`
- [x] 9.2 `loaders.ts` `ResolvedFrame` carries `showEdgeLabels: boolean` (defaulting to false); thread through `resolveFrame`
- [x] 9.3 Canvas reads `frame.showEdgeLabels` and passes to `<Edges>` component

## 10. Verify

- [x] 10.1 `node scripts/layout-world.mjs` exits 0; reports phase 1 + phase 2 iterations + resolver passes (218 passes — under 300 cap)
- [x] 10.2 `node scripts/layout-scenes.mjs` exits 0
- [x] 10.3 `node scripts/layout-lint.mjs` exits 0 (world.json bbox overlap check + per-scene checks)
- [x] 10.4 `npm run build` exits 0 (tsc + lints + vite)
- [ ] 10.5 Walk the demo in stage mode; confirm vignette A opens on the scaffold (not blank) with edge labels visible — DEFERRED (requires scene-A restructure, owned by review-2-polish)
- [ ] 10.6 Click through to A's second beat; confirm edge labels fade out — DEFERRED (depends on 10.5)
- [ ] 10.7 Confirm scaffold nodes render with distinct visual treatments (Process / ProcessStep / Class / Tool / Substitution differentiable at a glance) — needs visual verification on tunnel
- [ ] 10.8 Confirm Tools render at opacity 0 in A/B/C/D (DOM-assert via dev tools: query `[data-node-type="Tool"]` and verify computed opacity) — needs visual verification on tunnel
- [ ] 10.9 Confirm `dietary-partner-vegetarian` exists in DOM at opacity 0 in vignettes A/B/C/D — needs visual verification on tunnel

## 11. Spec sync

- [ ] 11.1 After implementation + downstream changes land, archive via `openspec archive review-2-ontology` — pending 3 branches landing
- [ ] 11.2 Canonical specs (`openspec/specs/domain-model/spec.md`, `layout-discipline/spec.md`, `demo-experience/spec.md`, `visual-system/spec.md`) updated by the archive — pending archive
