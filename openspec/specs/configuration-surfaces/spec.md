# configuration-surfaces Specification

## Purpose
TBD - created by archiving change cooking-demo-rebuild. Update Purpose after archive.
## Requirements
### Requirement: Four orthogonal configuration surfaces

The system SHALL expose exactly four configuration surfaces, each in its own file (or file group), each editable independently of the others by a different audience without touching renderer code:

| Surface | File(s) | Owner |
|---|---|---|
| Visual tokens | `src/styles/tokens.css` (and dark/light blocks within) | The designer |
| Visible strings | `src/content/copy.en.json` | The presenter / writer |
| Scene structure | `src/scenes/scene-*.json`, `src/scenes/world.json` | The engineer (or a layout tool) |
| Graph universe | `src/data/universe.json` | The engineer |

#### Scenario: Designer edits visuals without code
- **WHEN** the designer changes the accent colour, a node-type colour, the type ramp, the spacing scale, or the corner-radius / border-weight feel
- **THEN** the change requires editing only `src/styles/tokens.css`; no `.tsx`, `.ts` or `.json` file is touched

#### Scenario: Presenter edits strings without code
- **WHEN** the presenter or writer edits a narration cue, a prompt, a CTA label, or a dock answer line
- **THEN** the change requires editing only `src/content/copy.en.json`; no `.tsx`, `.ts` or other file is touched

#### Scenario: Engineer edits scene structure without graph data changes
- **WHEN** the engineer changes which nodes are visible in a beat, their positions, or which edges render
- **THEN** the change requires editing only `src/scenes/scene-*.json` or `src/scenes/world.json`; no renderer code is touched

#### Scenario: Engineer edits graph data without renderer code
- **WHEN** the engineer adds or removes a node or edge in the graph universe
- **THEN** the change requires editing only `src/data/universe.json`; no renderer code is touched

### Requirement: Tokens file is the single source of truth for visuals

All colour, font, spacing and motion values used by the renderer SHALL be declared as CSS custom properties in `src/styles/tokens.css`. The file SHALL contain both dark and light blocks, selected by `data-theme` on the root element.

#### Scenario: Dark block as default
- **WHEN** the document has no `data-theme` attribute or `data-theme="dark"`
- **THEN** the dark token values apply globally

#### Scenario: Light block via attribute
- **WHEN** the document has `data-theme="light"`
- **THEN** the light token values apply globally to chrome and canvas together

#### Scenario: Shared vocabulary
- **WHEN** the dark and light blocks are compared
- **THEN** they declare exactly the same set of custom property names; differences are only in values

### Requirement: Copy file is the single source of truth for visible strings

Every audience-visible string SHALL be keyed in `src/content/copy.en.json`. The renderer SHALL reference strings by key, not by literal.

#### Scenario: Key structure
- **WHEN** the copy file is inspected
- **THEN** strings are organised under top-level keys per surface (e.g. `vignettes`, `chrome`, `dock`, `nodes`); each key is dot-namespaced (e.g. `b.cta.ask`, `c.suggested.parallelise`)

#### Scenario: No string literals in renderer code
- **WHEN** any TSX file is parsed
- **THEN** no string literal appears as a JSX text child; all rendered strings come from the copy file via a typed `t(key)` lookup

### Requirement: Scenes are the single source of truth for layout

Every node position, every visible-node set, every visible-edge set, every highlight set and every camera viewBox SHALL come from a committed scene file. The renderer SHALL NOT inline positions or visibility sets in code.

#### Scenario: No inline positions
- **WHEN** any TSX file is parsed
- **THEN** no literal `{x, y}` coordinate pair appears in component code; positions are resolved through the scene loader

### Requirement: Universe is the single source of truth for graph data

Every node id, type, label and edge predicate SHALL come from `src/data/universe.json`. The renderer SHALL NOT inline graph data in code.

#### Scenario: No inline graph data
- **WHEN** any TSX file is parsed
- **THEN** no literal `{ id: "...", type: "...", label: "..." }` shape and no literal edge `{ from, to, predicate }` shape appears in component code; data is resolved through the universe loader

### Requirement: Four CI lint rules enforce single source of truth

The build SHALL run four lint scripts (or a single multi-rule lint script) that fail the build on any violation of the single-source-of-truth contract:

1. **String literal rule**: no string literals appear as JSX text children in TSX components.
2. **Hex literal rule**: no hex colour literal (`#[0-9a-fA-F]{3,8}`) appears outside `src/styles/tokens.css` (and its light/dark partial files).
3. **Position literal rule**: no `{ x: number, y: number }` literal shape appears in TSX component files.
4. **Graph data literal rule**: no `{ id: string, type: string }` node-shaped literal and no `{ from, to, predicate }` edge-shaped literal appears in TSX component files.

#### Scenario: Lint violation fails the build
- **WHEN** any of the four rules is violated in a committed source file
- **THEN** the lint script exits non-zero with a message identifying the file, line, and rule; CI marks the build as failed

#### Scenario: Lint runs in CI
- **WHEN** a pull request is opened or a commit is pushed
- **THEN** CI runs the lint as a required check

### Requirement: Live-preview via Vite HMR

The dev server SHALL support hot module replacement for all four configuration surfaces.

#### Scenario: Token edit hot-reloads
- **WHEN** the designer saves `src/styles/tokens.css` while the dev server runs
- **THEN** the browser updates without a refresh in under approximately 100ms

#### Scenario: Copy edit hot-reloads
- **WHEN** the writer saves `src/content/copy.en.json` while the dev server runs
- **THEN** the browser updates without a refresh

#### Scenario: Scene / universe edit hot-reloads
- **WHEN** any `src/scenes/*.json` or `src/data/universe.json` file is saved while the dev server runs
- **THEN** the browser re-renders the active scene without a refresh

### Requirement: Dev-mode tokens panel

In `?mode=dev`, the demo SHALL expose an in-browser tokens panel that lets a non-engineer experiment with colour and typography values without leaving the browser. Values from the panel SHALL be applied via a runtime `<style>` element; the panel SHALL offer a "copy CSS" affordance for the designer to paste into `tokens.css`.

#### Scenario: Panel available in dev only
- **WHEN** the demo runs in `?mode=dev`
- **THEN** a tokens panel is present and editable

#### Scenario: Panel absent in stage and capture
- **WHEN** the demo runs in `?mode=stage` or `?mode=capture`
- **THEN** the tokens panel is absent

### Requirement: German/English copy policy

Audience-visible strings SHALL be in English by default. German SHALL appear only on the following surfaces:

1. Source-asset attribution chips (e.g. "Tim Mälzer · Blog", "Cornelia Poletto · Magazin", "Tita Bernadette · YouTube") — these are credit labels for real-feeling German-/international-language sources.
2. Recipe NAMES (e.g. "Apfelkuchen nach Omas Art", "Spaghetti Bolognese", "Tomatensuppe") — these are proper nouns of the dishes themselves.

Every other UI string — dock content, narration cues, ontology labels, ingredient names, equipment names, dietary-rule names, prompt text, CTA labels, status chips — SHALL be in English.

#### Scenario: Ingredient names are English

- **WHEN** an ingredient node label renders on the canvas or in the dock
- **THEN** the label uses the English name (e.g. "fennel", "olive oil", "beef mince"), not the German equivalent (e.g. NOT "Fenchel", "Olivenöl", "Hackfleisch")

#### Scenario: Recipe names retain their German form

- **WHEN** a recipe node label or dock answer line renders
- **THEN** the recipe name appears as its committed German form (e.g. "Apfelkuchen nach Omas Art"); the surrounding hint / meta line is English

#### Scenario: Source attribution chips retain German

- **WHEN** a vignette-A source-card displays its attribution chip
- **THEN** the chip text retains its German form (chef name + medium); the chip is the only on-canvas surface that may carry German UI text

#### Scenario: Dock narration uses English

- **WHEN** dock content renders for any beat
- **THEN** header + body + hint rows are English; recipe names embedded in body rows stay German as proper nouns

### Requirement: Beat.positionOverrides — per-beat coord overrides survive layout regen

`Beat` SHALL support an optional `positionOverrides` field: `Record<string, {x: number; y: number; w?: number; h?: number}>`. The build script (`scripts/layout-scenes.mjs`) SHALL merge `beat.positionOverrides` into the regenerated `computed.beatPositions[beat.id]` BEFORE computing per-beat cameras and zoom-target viewBoxes. Author-edited values in `Beat.positionOverrides` SHALL survive an `npm run layout:scenes` run; values written directly into the `computed` block by hand SHALL NOT.

#### Scenario: Override merges into computed.beatPositions

- **WHEN** a `Beat` carries `positionOverrides.{nodeId} = {x: X, y: Y}` and the layout script runs
- **THEN** `scene.computed.beatPositions[beat.id][nodeId]` SHALL contain `{x: X, y: Y, w: <NATURAL_BBOX[nodeType].w>, h: <NATURAL_BBOX[nodeType].h>}` (w/h auto-resolved from the node's type)

#### Scenario: Per-beat camera framing reflects the override

- **WHEN** an organic-scene beat has `visibleNodes` AND `positionOverrides` for one of those nodes
- **THEN** `scene.computed.cameras[beat.id]` SHALL frame the merged (canonical + overridden) positions, NOT the canonical positions alone

#### Scenario: Zoom-target framing reflects the override

- **WHEN** a beat carries `focalCluster` AND `positionOverrides` for a node in that cluster
- **THEN** `scene.computed.zoomTargets[beat.id]` SHALL frame the merged positions of the focal cluster (the overridden node sits at its overridden coords for viewBox sizing)

#### Scenario: Sibling beats are not affected

- **WHEN** beat X carries `positionOverrides.{nodeId}` and beat Y does not
- **THEN** beat Y's rendered position for `nodeId` SHALL remain the canonical / `scene.overrides`-merged position; only beat X sees the override

### Requirement: Beat.fadeNonFocalOnZoom — opt-in fade of non-focal nodes/edges

`Beat` SHALL support an optional boolean `fadeNonFocalOnZoom`. When `true` AND the beat carries `focalCluster`, the runtime SHALL animate every visible node NOT in the focal cluster — and every edge with at least one such endpoint — from full opacity to 0 in lockstep with the same `progressT` signal that drives `nodeZoomTransitions`. By the time `progressT` reaches 1 (~1.9 s after beat mount), only the focal cluster (and its connecting edges) SHALL remain painted.

#### Scenario: Default value is false

- **WHEN** a `Beat` does not declare `fadeNonFocalOnZoom`
- **THEN** the runtime SHALL treat it as `false`; non-focal visible nodes/edges SHALL render with the existing `is-dimmed` class but at full opacity

#### Scenario: Flag does nothing without a focal cluster

- **WHEN** a beat carries `fadeNonFocalOnZoom: true` but no `focalCluster`
- **THEN** the runtime SHALL not apply the fade — there are no "non-focal" nodes to fade against

### Requirement: Beat.actionCards — sidebar action card config shape

A beat MAY declare `actionCards: Array<ActionCardEntry>` where `ActionCardEntry` SHALL conform to the shape `{ toolId: string, iconKey: 'calendar' | 'shopping', titleKey: string, subtitleKey: string }`. The `toolId` MUST reference a Tool node visible in the same beat (drives the pulse-on-arrival animation); `iconKey` selects which bundled app-icon PNG to render (the registry currently has exactly two: `calendar`, `shopping`); `titleKey` and `subtitleKey` are copy keys resolved against `copy.en.json` at render time. The scene file is the SINGLE source of truth for which actions render in which beat; the renderer SHALL NOT hard-code the per-action list.

#### Scenario: Scene declares the action list

- **WHEN** `src/scenes/scene-e.json`'s `take-actions` beat is read
- **THEN** the beat carries an `actionCards` array of exactly 8 entries; the renderer iterates the array in order, mounting one card every 400 ms; the order in the JSON is the visible order in the sidebar

#### Scenario: iconKey resolution is centralised

- **WHEN** the renderer resolves an `iconKey` to its asset
- **THEN** the lookup happens via a single static import map in `src/components/Canvas/StreamingContextPanel.tsx`: `{ calendar: calendarIconPng, shopping: shoppingIconPng }`; adding a new iconKey requires extending the map AND adding the corresponding bundled PNG

#### Scenario: toolId references a visible Tool

- **WHEN** the build's scene-validation lint runs
- **THEN** every `actionCards[*].toolId` is verified to reference a Tool node id present in the beat's resolved visible-node set; orphan toolIds fail the lint

#### Scenario: titleKey + subtitleKey are present in copy

- **WHEN** the build's copy-lint runs
- **THEN** every `actionCards[*].titleKey` and `subtitleKey` resolves to a non-empty string in `copy.en.json`; missing keys fail the lint

#### Scenario: Tool pulse derives from toolId

- **WHEN** an action card mounts in the sidebar
- **THEN** the renderer dispatches a pulse on `actionCard.toolId` simultaneously; the scene JSON does NOT need to duplicate the pulse list in a separate `pulseSequence` field for the take-actions beat

### Requirement: Beat.actionCards replaces Beat.toolActionCards

The previously-spec'd `Beat.toolActionCards` field SHALL be removed from `src/types.ts` and from any scene JSON. Its rendering counterpart (`ToolActionCard.tsx` component, the canvas-anchored overlay layer) SHALL also be deleted. The new `Beat.actionCards` field — wired to the right-edge sidebar — replaces it entirely.

#### Scenario: Field removed from types

- **WHEN** `src/types.ts` is inspected after this change lands
- **THEN** `Beat.toolActionCards` is NOT defined; `Beat.actionCards` IS defined with the shape above

#### Scenario: Component file deleted

- **WHEN** `src/components/Canvas/` is listed after this change lands
- **THEN** `ToolActionCard.tsx` does NOT exist; the previously-spec'd canvas-anchored overlay layer has no live consumers

#### Scenario: Scene JSON migration

- **WHEN** `src/scenes/scene-e.json` is read after this change lands
- **THEN** no beat carries a `toolActionCards` field; the `take-actions` beat carries `actionCards` per the shape above

