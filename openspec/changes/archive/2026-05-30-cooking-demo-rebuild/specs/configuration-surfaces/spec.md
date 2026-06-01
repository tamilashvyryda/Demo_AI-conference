## ADDED Requirements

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
