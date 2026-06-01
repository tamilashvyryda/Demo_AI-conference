# CLAUDE.md

Pointers for Claude Code sessions. The README has the full story; this is just an index.

## What this repo is

A spec-driven single-page demo of a cooking knowledge-graph, 5 vignettes (A → E). Renders to one self-contained `dist/index.html`. Live: <https://storage.googleapis.com/kg-demo-iejncpc3ot6feg>.

## Where to find what

### Configuration surfaces (the customisation knobs)

| What you want to change | File |
|---|---|
| Any word on screen | `src/content/copy.en.json` |
| Graph nodes / edges | `src/data/universe.json` |
| Vignette beat list / per-beat intent | `src/scenes/scene-{a,b,c,d,e}.json` (HAND-AUTHORED — only edit fields outside the `computed` block) |
| Canonical world positions | `src/data/world-pins.json` (then re-run `npm run layout:world`); `src/scenes/world.json` is generated |
| Colours / spacing / typography / motion | `src/styles/tokens.css` (lint blocks hex literals elsewhere) |
| Bundled PNG/JPG assets | `src/assets/generated/` |

Per-beat fields most commonly tweaked (all on `Beat` in `src/types.ts`): `visibleNodes`, `visiblePredicates`, `focalCluster`, `positionOverrides`, `fadeNonFocalOnZoom`, `revealNonFocalOnMount`, `streamingContextLines`, `actionCards`, `dockKeys`, `ctaKey`, `lintSkip`.

### Code

| What | File |
|---|---|
| Per-vignette CTA handlers + prompt routing | `src/App.tsx` (`promptKeyFor`, `isTypingBeat`, `onCta` switch) |
| Cadence state machine + opacity gates | `src/state/use-scene-state.ts` (`toolsOpacityTarget`, `dietaryOpacityTarget`, `transitionState`, `toolsRevealed`, `contextGathering`, `actionsExecuted`) |
| Per-beat resolved render state | `src/data/loaders.ts` (`resolveFrame`) |
| SVG renderer + camera spring + per-node interpolation | `src/components/Canvas/Canvas.tsx` |
| Node rendering | `src/components/Canvas/nodes/Nodes.tsx` (`NodeView` + `renderShape`) |
| Edge rendering | `src/components/Canvas/Edges.tsx` |
| Streaming sidebar (E beats 2 + 3) | `src/components/Canvas/StreamingContextPanel.tsx` |
| Chrome shell | `src/components/Chrome/{Sidebar,TopBar,Dock}.tsx` |

### Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Vite dev server (`:5173`) |
| `npm run build` | `layout:scenes` → `lint` → `vite build` → `dist/index.html` |
| `npm run layout:world` | Force-laytout `world.json`. Run only when universe shape changes. Reads pins from `world-pins.json`. |
| `npm run layout:scenes` | Regenerate every scene's `computed` block (positions, cameras, zoom targets, nodeZoomTransitions). Runs automatically via `build`. |
| `npm run lint` | `lint:sources` (TSX/CSS rules) + `lint:layout` (visual constraints). |
| `scripts/gen-e-app-icons.sh` | Regenerate the 2 E app icons via `assetgen`. Source `.env` for `ASSETGEN_API_KEY` or `OPENAI_API_KEY`. |

### Specs

| Where | What |
|---|---|
| `openspec/specs/` | Canonical specs (5 capabilities: `configuration-surfaces`, `demo-experience`, `domain-model`, `layout-discipline`, `visual-system`) |
| `openspec/changes/` | Active change proposals (currently empty — last batch archived) |
| `openspec/changes/archive/` | 19 archived changes documenting every meaningful evolution |
| `docs/spec-audit-2026-05-31.md` | Last consistency audit — known stale references in canonical spec (mostly cosmetic naming drift, no behavioural drift) |

To propose a behaviour change: write a new change directory in `openspec/changes/<slug>/` with `proposal.md`, `design.md`, `tasks.md`, `specs/<capability>/spec.md`. Validate with `openspec validate <slug> --strict`. After implementation: `openspec archive <slug> --yes` consolidates into canonical.

### Deploy

```sh
npm run build
gcloud storage cp dist/index.html gs://kg-demo-iejncpc3ot6feg/index.html \
  --cache-control="no-cache, no-store, must-revalidate"
```

## Operating rules in this repo

- **`computed` blocks in scene-*.json are generated.** Hand-edits get wiped on the next `npm run build`. Use `positionOverrides` / `cameras` / hand-pin via `world-pins.json` to make changes that survive.
- **Tokens, not hex literals.** `lint:sources` rejects hex literals outside `tokens.css`. Add a token if needed.
- **Single source of truth.** Don't duplicate strings into TSX (use `t(key)`); don't duplicate positions into TSX (read from `frame.positions`); don't duplicate node ids into multiple scenes (universe is the source).
- **Spec discipline.** New behaviour gets an OpenSpec change first, then implementation, then archive. The 4 lint rules + the spec workflow catch most drift before it ships.
- **Vignette E is the finale.** No "Continue to F" CTA exists; the demo ends on E's last action card.

## Conventions

- Filenames: kebab-case (`scene-e.json`, `streaming-context-panel.tsx`).
- Component files: PascalCase exported (`StreamingContextPanel`).
- Beat ids: kebab-case (`world-opener`, `read-context`, `take-actions`).
- Copy keys: dotted camelCase (`e.actions.calMon.title`).
- TypeScript: no `any` except at JSON boundaries.
- Comments: only when the WHY isn't obvious from the code.

## When in doubt

- Read `README.md` for the human-facing tour.
- Read the relevant canonical spec under `openspec/specs/` for the contract.
- Read the latest archived change under `openspec/changes/archive/` matching the area you're touching for the WHY behind recent decisions.
