# KG Demo

Interactive single-page demo for a knowledge-graph masterclass. Five vignettes (A → E) walk a presenter through ingest, reasoning, optimisation, adaptation, and automation against a cooking-domain graph. Renders to one self-contained `dist/index.html` (~35 MB; all CSS + JS + PNGs inlined).

Live build: <https://storage.googleapis.com/kg-demo-iejncpc3ot6feg>

## Running

```sh
npm install
npm run dev        # vite dev server on :5173
npm run build      # → dist/index.html (single-file, deployable as-is)
```

The `build` script does three things in order:
1. `layout:scenes` — regenerates each `scene-*.json`'s `computed` block (positions, cameras, zoom targets, node-zoom transitions) from the canonical `world.json` + per-beat intent.
2. `lint` — runs `lint:sources` (TSX style rules) + `lint:layout` (visual constraints across all 5 scenes / 19 beats).
3. `vite build` — bundles to `dist/index.html`.

### URL parameters

The build is one HTML file; runtime behaviour is configured via query string.

| Param | Values | Default | Effect |
|---|---|---|---|
| `mode` | `stage` / `dev` / `capture` | `stage` | `stage`: mouse + trackpad only, no keyboard, no devtools chrome. `dev`: adds the keyboard shortcuts in `docs/keyboard-shortcuts.md`. `capture`: same as dev, PLUS installs `window.__demo.{jump,jumpVignette}` and `window.__captureCurrentScene()` (PNG data-URL of the live SVG) for headless Playwright runs. CSS also hides the sidebar in capture mode for clean PNGs. |
| `icons` | `chrome` / `asset` | `chrome` | Picks the `ConnectorPanels` icon set: `chrome` uses inline SVG glyphs that re-colour via tokens; `asset` switches to bundled PNGs. Default for stage is `chrome`. |

Examples:

```
/                              # stage mode, chrome icons
/?mode=dev                     # stage + keyboard
/?mode=capture                 # capture-mode globals + sidebar hidden
/?mode=dev&icons=asset         # dev with PNG connector icons
```

## Customization surfaces

The demo's content + visuals live in five separate "source of truth" files. Each is enforced by lint rules so drift gets caught at `npm run build`.

| What | File | Lint |
|---|---|---|
| Visible strings (every word the audience reads) | `src/content/copy.en.json` | `lint:sources` |
| Graph nodes + edges (116 nodes, 221 edges) | `src/data/universe.json` | `lint:sources` |
| Per-vignette beat list + per-beat intent | `src/scenes/scene-{a,b,c,d,e}.json` (the hand-authored part — fields outside `computed`) | `lint:layout` |
| Canonical world positions (force-laid-out once, stable across vignettes) | `src/scenes/world.json` (generated) + `src/data/world-pins.json` (hand-pinned overrides) | `lint:layout` |
| Visual tokens (colours, spacing, typography, animation timings) | `src/styles/tokens.css` (121 tokens) | `lint:sources` blocks hex literals outside this file |
| Generated assets | `src/assets/generated/` | — |

### Editing copy (visible strings)

`src/content/copy.en.json` is the single source for every word on screen. Keys are dotted paths referenced from code via `t('e.cta.connect')` or from scene JSON via `"ctaKey": "e.cta.connect"`. Sub-trees by vignette: `a.*`, `b.*`, `c.*`, `d.*`, `e.*`; `nodes.*` for graph-node labels; `chrome.*` for the persistent shell.

Tone + voice rules live in the `writing-voice` skill (Claude users) — TL;DR: terse, no marketing puffery, no emoji.

### Editing the graph (universe)

`src/data/universe.json` is a flat `{nodes: [...], edges: [...]}`. Every node has an `id`, `type`, `labelKey` (points at copy). Every edge has `from`, `to`, `predicate`. Adding a recipe means appending the recipe node + its steps + its ingredients + the `extractedFrom` link to its source + the `isA` link to `class-recipe`. Lint catches dangling references.

Node types: `Source | DietaryRule | Substitution | Recipe | Ingredient | Equipment | Step | Calendar | Pantry | ShoppingList | Budget | Process | ProcessStep | Class | Tool`. The last 5 form the "ontology scaffold" that vignettes A + E open on.

### Editing per-vignette beats (scenes)

Each `src/scenes/scene-{a,b,c,d,e}.json` carries a `beats: [...]` array. A beat is one presenter advance. Common fields:

- `id` — kebab-case, unique within the scene
- `ctaKey` — copy key for the prompt-bar CTA (null = end-of-vignette Continue, or no CTA)
- `visibleNodes` — explicit node-id list, OR `null` to inherit the scene's intent default
- `visiblePredicates` — edge predicates to render (filtered against visible-node set)
- `worldView: true` — render at canonical world positions (vs the scene's local layout)
- `focalCluster: [...]` — non-cluster nodes get an `is-dimmed` class; the camera's `zoomTarget` frames just this cluster
- `positionOverrides: {id: {x,y}}` — per-beat coord overrides that survive `npm run layout:scenes`
- `fadeNonFocalOnZoom: true` — non-focal nodes/edges opacity-fade to 0 as `zoomT` animates 0→1 (used by B's world-opener to dissolve cadence-world bg)
- `revealNonFocalOnMount: true` — inverse: non-focal nodes/edges fade IN on beat mount (E's read-context if it ever uses it again)
- `pulseSequence: [id, ...]` — Tool ids that pulse sequentially on beat-mount (legacy; E's beat 2 now drives pulses from the sidebar instead)
- `streamingContextLines: [copy.key, ...]` — fills the right-edge `StreamingContextPanel` with dot-prefix lines
- `actionCards: [{toolId, iconKey, titleKey, subtitleKey}, ...]` — fills the panel with icon-bearing notification-style cards; each card pulses its parent Tool as it mounts
- `dockKeys: [copy.key, ...]` — fills the bottom-right Dock with the listed copy
- `lintSkip: true` — exempt this beat from layout-lint (use sparingly)

The `computed` block at the bottom of each scene file is REGENERATED by `npm run layout:scenes` on every build — don't hand-edit it.

### Editing the world layout

`src/scenes/world.json` is force-laid-out by `scripts/layout-world.mjs` (run via `npm run layout:world`). It's not auto-regenerated by `npm run build` — re-run manually only when the universe changes shape.

To pin specific nodes, edit `src/data/world-pins.json` and re-run `layout:world`. Pinned nodes stay fixed; the layout algorithm settles the rest around them. The scaffold (`proc-home-cooking`, the 4 ProcessSteps, `class-recipe`, etc.) and `ing-fennel` / `ing-celery` / `tool-budget` are currently pinned.

### Editing visual tokens

`src/styles/tokens.css` carries 121 CSS custom properties for colours, spacing, typography, radii, shadows, motion durations. `lint:sources` rejects hex literals anywhere else in CSS so the token file is the single source.

Light + dark themes both defined here (data-theme switch on `<html>`).

### Editing assets

`src/assets/generated/` holds PNG/JPG assets bundled into the build. The cooking-source cards (cookbook page, blog post, etc.) live here; so do the two app icons (`app-icon-calendar.png`, `app-icon-shopping.png`) used in E's action cards.

Source-card assets are generated via the `assetgen` CLI (OpenAI gpt-image). Helper scripts: `scripts/gen-e-app-icons.sh` (E's two icons) — pattern can be copied for new assets.

## Spec workflow

The demo is spec-driven via [OpenSpec](https://github.com/spec-kit/openspec). Canonical specs live in `openspec/specs/`. In-flight changes go in `openspec/changes/`; archived changes in `openspec/changes/archive/`.

```sh
openspec list                                    # active changes
openspec validate <change-id> --strict           # validate a change
openspec archive <change-id> --yes               # merge a change into canonical
```

Workflow: write a change proposal/design/tasks/specs → implement → archive. Each archived change updates the canonical specs.

## Project structure

```
src/
  components/      Chrome (Sidebar, TopBar, Dock) + Canvas (Nodes, Edges, PromptBar, ...)
  state/           useSceneState — cadence state machine + opacity gates
  data/            universe.json + loaders.ts (resolveFrame derives per-beat render state)
  scenes/          Per-vignette beat definitions + computed layout
  content/         copy.en.json
  assets/generated/ PNG assets
  styles/          tokens.css + app.css
  types.ts         Beat, Scene, GraphNode, ResolvedFrame, ...
  App.tsx          Wires Sidebar/Canvas/PromptBar/Dock + per-vignette CTA handlers
scripts/
  layout-world.mjs    Generates src/scenes/world.json
  layout-scenes.mjs   Generates each scene's computed block
  layout-lint.mjs     Visual constraints across scenes
  source-lints.mjs    TSX + CSS code-style rules
  capture-pngs.mjs    Headless render to PNG for each beat
docs/
  spec.md                   Pointer to OpenSpec
  keyboard-shortcuts.md     Dev + capture mode shortcuts
  spec-audit-2026-05-31.md  Findings from the last canonical-spec consistency audit
  handoff-2026-05-31.md     End-of-session handoff doc
openspec/
  config.yaml               Schema version
  specs/                    Canonical specs (5 capabilities, ~2550 lines)
  changes/archive/          19 archived changes documenting how we got here
```

## Deploying

```sh
npm run build
gcloud storage cp dist/index.html gs://kg-demo-iejncpc3ot6feg/index.html \
  --cache-control="no-cache, no-store, must-revalidate"
```

Single-file build, no service worker, no API calls — drop the file anywhere static.
