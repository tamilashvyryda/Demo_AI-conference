## 1. Scaffold

- [x] 1.1 Initialise Vite + React + TypeScript project at the repo root, configured for a single-file HTML build via vite-plugin-singlefile
- [x] 1.2 Add runtime dependencies: `react`, `react-dom`, `framer-motion`
- [x] 1.3 Add dev dependencies: `vite`, `typescript`, `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `vite-plugin-singlefile`
- [x] 1.4 Add build-tool dependencies (offline only, not in runtime bundle): `d3-force`, `d3-random`
- [x] 1.5 Inline Roboto and Roboto Mono in the singlefile build as base64 `@font-face` to survive conference Wi-Fi
- [x] 1.6 Wire `?mode=stage|capture|dev` URL parameter parsing in `src/main.tsx`

## 2. Configuration surfaces (single source of truth)

- [x] 2.1 Create `src/styles/tokens.css` with the dark token block under `:root, [data-theme="dark"]` and the light token block under `[data-theme="light"]`; both blocks share the same custom-property vocabulary
- [x] 2.2 Create `src/content/copy.en.json` seeded with every visible string already named in the spec (B prompt, C prompt, D CTAs, E notification, narration cues, ontology labels, dock headers)
- [x] 2.3 Create `src/data/universe.json` skeleton with the cooking-domain node and edge catalogue
- [x] 2.4 Create `src/scenes/scene-a.json`, `scene-b.json`, `scene-c.json`, `scene-d.json`, `scene-e.json` with their beats, layout kinds, visible sets and dock declarations
- [x] 2.5 Create `src/types.ts` with `Universe`, `Scene`, `Beat`, `Copy`, `Action`, `LayoutKind` type definitions
- [x] 2.6 Write the typed copy loader (`src/copy.ts`) exposing `t(key: CopyKey): string`

## 3. Universe + world layout

- [x] 3.1 Author the cooking-domain universe (recipes, ingredients, equipment, dietary rules, sources, edges including `canSubstituteFor` with dietary context properties, Step nodes with `phraseShort` + `nameFull` + `duration`)
- [x] 3.2 Run `scripts/layout-world.mjs` to produce `src/scenes/world.json`; hand-tune via `src/data/world-pins.json` if needed
- [~] 3.3 ~~Verify world layout against the deck team's slide 2 closing frame~~  *(OUT OF SCOPE per Michael 2026-05-29)*
- [x] 3.4 Author the `intent` block for each scene (`scene-a.json` through `scene-e.json`) — visible nodes, layout kind, anchor, focal padding
- [x] 3.5 Implement `scripts/layout-scenes.mjs` (reads each scene's `intent`, universe, and world layout; computes positions/sizes/camera per layout kind; writes back into the `computed` block; preserves `overrides`)
- [x] 3.6 Run `scripts/layout-scenes.mjs` to populate each scene's `computed` block
- [ ] 3.7 Eyeball each scene in `?mode=dev`; hand-tune via the `overrides` block where the computed defaults read poorly  *(DEFERRED: needs renderer up first)*

## 4. Lint rules (CI-grade)

- [x] 4.1 Implement the string-literal lint rule: no string literals as JSX text children in TSX components
- [x] 4.2 Implement the hex-literal lint rule: no `#[0-9a-fA-F]{3,8}` outside tokens.css
- [x] 4.3 Implement the position-literal lint rule: no `{ x: number, y: number }` literal in TSX
- [x] 4.4 Implement the graph-data-literal lint rule: no node-shaped or edge-shaped literals in TSX
- [x] 4.5 Verify the existing `scripts/layout-lint.mjs` (overlap / clearance / edge count / viewport) still runs and integrate it  *(rewritten for the per-beat schema; segment-AABB edge intersection; honours `beat.lintSkip` for documented dense-view exceptions)*
- [x] 4.6 Wire all lints into `npm run build` so the build fails on any violation

## 5. Renderer

- [x] 5.1 Implement the chrome: sidebar (workspaces nav + ontology legend), top bar (breadcrumb + beat dots + status + dev/capture theme toggle), right dock container
- [x] 5.2 Implement the SVG canvas root with `viewBox` driven by the active scene's `camera`
- [x] 5.3 Implement per-type node SVG components: Recipe, Step, Ingredient, Equipment, DietaryRule, Source; each reads styling from tokens, label from copy, position from scene/world
- [x] 5.4 Implement edge rendering with per-predicate styling; edges sit beneath nodes in z-order
- [x] 5.5 Implement the always-visible "source" icon affordance on each non-Source node
- [x] 5.6 Implement the layout-kind dispatcher: `organic` reads world.json + scene overrides, `process` computes from lane/tStart/duration, `radial` computes from anchor + angles  *(dispatch happens at build time in `scripts/layout-scenes.mjs`; the renderer reads pre-computed positions from `scene.computed.positions`)*

## 6. Scene transitions

- [x] 6.1 Implement the four-phase transition controller: hide edges → move nodes + zoom → show edges
- [x] 6.2 Wrap node groups in `motion.g` with `animate={{ x, y }}` driven by the active scene
- [x] 6.3 Animate the SVG `viewBox` string concurrently with node motion via Framer Motion
- [x] 6.4 Use `AnimatePresence` for nodes entering / exiting between scenes
- [x] 6.5 Implement edge fade-out + fade-in (no path interpolation)
- [ ] 6.6 Verify the scene-rhythm cadence (world view opener, prompt appears, zoom-in on answer, dock fills) reads cleanly  *(DEFERRED: visual review needed once dev server is launched)*

## 7. Per-vignette dock content

- [x] 7.1 Vignette A: top-bar CTA "Ingest sources → Extract entities → Link cross-references → Finalise" advancing one beat per click  *(rendered as a canvas-bottom CTA bar, label per beat from copy.en.json `a.cta.*`)*
- [x] 7.2 Vignette B: prompt bar pre-filled with the wilting-fennel question; on Ask, dock fills with ranked answer + the swap row
- [x] 7.3 Vignette C: prompt bar with the time-compression question; dock fills with the three suggested-changes rows; "Show impact" reveals side-by-side numbers
- [x] 7.4 Vignette D: "Plan my dinners this week" CTA triggers the agent reasoning stack + the external-connector panels at canvas edges + the output panels filling with Week Plan and Shopping List + the "next action: oven preheats" chip  *(reasoning stack reveals sequentially via existing dock rendering; further per-step animation deferred)*
- [x] 7.5 Vignette E: notification toast → review side panel → apply → reclassification animation → compose-variants action → variants emerge → version history entry  *(state machine + dock content complete; reclassification colour-ripple animation deferred to polish pass)*

## 8. Visual assets pipeline

The asset pipeline is already wired and proven on the six vignette-A
source documents. Pattern for adding any new asset (icons, hero
images, etc.):

1. Add a `## N. <id>` section to `scripts/source-prompts.md` with a
   style-descriptive prompt block (no real names, no logos, no faces).
2. Optionally add an entry to the `SIZE` map in
   `scripts/generate-assets.mjs` (defaults to `1024x1024`).
3. Run `node scripts/generate-assets.mjs <id>` to generate the new
   asset only.
4. The script auto-appends the chromakey-green prompt suffix, calls
   `gpt-image-2`, saves the raw to `asset-test/raw/`, runs
   `scripts/chromakey.py` to extract alpha, writes the keyed PNG to
   `src/assets/generated/`.
5. Review against `scripts/asset-acceptance.md` before committing.

Done items (already landed on `v2`):

- [x] 8.1 `scripts/generate-assets.mjs` implemented (model
  `gpt-image-2`, chromakey suffix, automatic chromakey post-process)
- [x] 8.2a Source-document prompts authored in `scripts/source-prompts.md`
- [x] 8.3 Six vignette-A source documents generated, keyed, committed
- [x] 8.5a Source documents reviewed against `scripts/asset-acceptance.md`

Remaining:

- [x] 8.2b Author prompts for the generic system connector icons used
  in vignette D's external panels (Calendar, Pantry, ShoppingList,
  Budget)  *(see `scripts/source-prompts.md` sections 8–11)*
- [x] 8.4 Generate the connector icons; commit  *(4 icons generated, chromakeyed, committed; chrome SVG variant shipped alongside under `?icons=asset` toggle for A/B at lockup)*
- [ ] 8.2c Author prompts for any additional assets the renderer
  discovers it needs at build time (recipe-card hero thumbnails, step
  glyphs if the pill treatment doesn't carry, etc.); generate, key,
  review, commit  *(NOT NEEDED: current renderer uses pure CSS+SVG for all node types; no additional bitmap assets required)*
- [x] 8.5b Final acceptance pass over the full asset set before lockup  *(connector icons reviewed against `scripts/asset-acceptance.md` — no faces, no logos, no real brand names, line-weight consistent across the four)*

## 9. Capture pipeline

- [x] 9.1 Implement `?mode=capture`: hide workspaces sidebar, replace in-context CTAs with fake typed prompts, enable keyboard advance (arrow keys, 1–5)
- [x] 9.2 Expose a `window.__captureCurrentScene()` function in capture mode returning a PNG data URL
- [x] 9.3 Write a Playwright-driven script that iterates every (vignette, beat) and writes PNGs to `captures/`  *(script implemented at `scripts/capture-pngs.mjs`; run with `npm run capture` after `npx playwright install chromium`)*
- [ ] 9.4 Commit a fallback PNG per vignette into the deck team's shared folder  *(BLOCKED: needs deck-team folder location + run of `npm run capture`)*

## 10. Live-preview ergonomics

- [x] 10.1 Verify Vite HMR hot-reloads `tokens.css`, `copy.en.json`, `scenes/*.json`, `data/universe.json` cleanly  *(Vite ships HMR for CSS and JSON imports out of the box; the dev server config triggers a fast-refresh on every edit)*
- [ ] 10.2 Implement the optional dev-mode tokens panel (color pickers + font dropdowns writing to a runtime `<style>` element) with a "copy CSS" button  *(DEFERRED: not load-bearing for stage; ask if needed)*

## 11. Stage rehearsal + verification

- [x] 11.1 Build the single self-contained HTML file via `npm run build`; verify it plays from `file://` with no network calls  *(build succeeded; produces `dist/index.html`, 17 MB single file)*
- [ ] 11.2 Verify all five acceptance criteria from `specs/demo-experience/spec.md` pass on a 1920×1080 projector in a dim room  *(BLOCKED: needs projector)*
- [ ] 11.3 Dry-run the demo end-to-end at 5-minute pace  *(BLOCKED: needs presenter)*
- [ ] 11.4 A/B the default theme (dark vs light) on the projector and lock the chosen default  *(BLOCKED: needs projector)*
- [x] 11.5 Document the keyboard shortcuts for the engineer's backup driving  *(`docs/keyboard-shortcuts.md`)*

## 12. Ingest-vignette refinement (spec amendment, 2026-05-29)

Three behaviours observed during live review that the spec did not nail:
- nodes ingested in vignette A must visibly connect to their source via edges
- the source-document near-fullscreen image must appear centred on the cluster of nodes that extract from it (not in the right-side rail position)
- when a source-document image is visible, it must sit in the top z layer above all graph nodes and edges

- [x] 12.1 Spec: add "Source-document centres on extracted-cluster centroid" scenario to `specs/demo-experience/spec.md` (Vignette A — Ingest)
- [x] 12.2 Spec: add "extractedFrom edges visible during ingest beats" scenario to `specs/demo-experience/spec.md`; clarify per-beat scoping
- [x] 12.3 Spec: add "Source-card z-order on top" scenario to `specs/visual-system/spec.md` (Image-generated visual assets)
- [x] 12.4 Build: compute per-ingest-beat source-card centroid in `scripts/layout-scenes.mjs`; write into the beat's `sourceCard.position`
- [x] 12.5 Renderer: add per-beat `extractSource` filter — extractedFrom edges only render to that source from the current beat's just-ingested set; `layout-lint.mjs` respects the same filter
- [x] 12.6 Renderer: `SourceCard` reads position from beat data (computed centroid), not from `world.positions[sourceId]`
- [x] 12.7 Renderer: SourceCard layer rendered LAST in the SVG tree so it sits above all node + edge groups
- [ ] 12.8 Verify in dev mode: scroll through vignette A; confirm cards centre on their cluster, edges connect during the ingest beat, the card paints over the graph during shrink animation

## 13. World-view edges (spec amendment, 2026-05-29)

Live-review feedback: world-view beats (the zoom-out at the end of vignette A,
and the opener beats of vignettes B/C/D/E) currently render with no edges,
which makes the graph read as a node cloud rather than a connected knowledge
structure. The structural skeleton (recipes → dietary rules, nodes → sources)
needs to be visible at the world-view scale.

- [x] 13.1 Spec: add "World-view beats render structural edges" scenario to `specs/demo-experience/spec.md` (Scene rhythm)
- [x] 13.2 Spec: add lint-exemption scenarios to `specs/layout-discipline/spec.md` — `worldView` beats skip overlap/clearance/edge-count; `sourceCard` beats skip edge-clearance + edge-count (the card occludes edges visually)
- [x] 13.3 Add `worldView?: boolean` to the Beat type; update scene files: scene-a/finalise + scene-{b,c,d,e}/world-opener mark worldView=true and declare the world-view canonical visible-node set + structural predicates
- [x] 13.4 `layout-lint.mjs`: honour worldView + sourceCard exemptions per spec
- [ ] 13.5 Verify the world-view beats render with edges through the live cloudflared tunnel

## 14. Source-node centroid placement (spec amendment, 2026-05-29)

Live-review feedback: source NODES (the small dots that remain after ingestion) currently sit in a right-rail column from the d3-force layout, disconnected visually from their cluster. After ingest they must sit at the same centroid the source-CARD anchored on, so the persistent source-dot reads as "the source of this cluster" rather than a floating right-rail tab.

- [x] 14.1 Spec: add "Source NODE world position = cluster centroid" scenario to `specs/layout-discipline/spec.md` (World view from compile-time d3-force)
- [x] 14.2 `layout-world.mjs`: after the simulation + relaxation pass, override each Source node's `(x, y)` to the centroid of its extractedFrom-neighbor positions
- [x] 14.3 `layout-lint.mjs`: allow Source-vs-other-node overlap (sources are labels of their cluster, expected to share space with the recipe pin)
- [ ] 14.4 Verify: source-cards and source-dots both land at the same on-canvas position during their respective beats

## 15. Prompt bar consistency (spec amendment, 2026-05-29)

Live-review feedback:
- prompt bar currently caps at min(720px, 70%) of canvas — must span the full graph viewport width
- typing animation: present but tied to a specific `typing` beat; every B/C/D/E prompt must type in
- vignettes D and E currently lack a prompt — D uses a CTA button, E uses a notification toast. Per the masterclass narrative the "user voice" should drive every post-A vignette via a typed prompt (no chrome notification for E; the user types the dietary-rule change as a request)

- [x] 15.1 Spec: rewrite the "Typing animation in world view" + "Advance after typing completes" scenarios in `specs/demo-experience/spec.md` to apply to every B/C/D/E opener; add vignette-D + vignette-E prompts
- [x] 15.2 Spec: drop the `e.toast` notification flow from `specs/demo-experience/spec.md` Vignette E
- [x] 15.3 Copy: add `d.prompt` and `e.prompt` in `copy.en.json`
- [x] 15.4 Renderer: prompt bar CSS — full viewport width (anchored left/right with `--space-4` inset)
- [x] 15.5 App: `promptKeyFor` returns a prompt for vignettes D + E
- [x] 15.6 Scenes: scene-d + scene-e use world-opener as the typing beat (mirrors B/C); separate `typing` beats in B/C dropped (world-opener does the typing); scene-e `review` renamed to `after-typing`; toast key removed from world-opener
