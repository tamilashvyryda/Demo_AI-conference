## ADDED Requirements

### Requirement: App-screenshot assets exist + render at projection-readable size

Two PNG assets SHALL exist at `src/assets/generated/` paths: `calendar-app.png` and `shopping-list-app.png`. Each is generated via the `assetgen` tool with the prompts documented in the change's design.md. When rendered via `ToolActionCard`, each asset MUST be legible at projection scale (i.e. readable on a 1080p projector at ~3m audience distance). The calendar-app asset MUST include the preheat event entry as one of the highlighted items so the audience reads "the calendar holds both meals and the preheat action".

#### Scenario: Asset files exist in repo

- **WHEN** the build runs
- **THEN** vite resolves `src/assets/generated/calendar-app.png`, `src/assets/generated/shopping-list-app.png`; the files exist in the repo

#### Scenario: ToolActionCard default size

- **WHEN** a `ToolActionCard` renders without an explicit scale prop
- **THEN** the rendered `<image>` is 420 × 280 SVG units; at projection scale this reads as a readable tablet/mobile-app card

#### Scenario: Asset prompts documented

- **WHEN** an operator wants to regenerate the assets via assetgen
- **THEN** the change's design.md contains the prompts; running `assetgen --transparent false` with each prompt produces a PNG suitable for use

### Requirement: Pulse animation for context-reading visual

The renderer SHALL support a pulse animation on individual nodes triggered by a per-beat `pulseSequence: [...]` field. The animation is a brief scale + opacity loop on the node's highlight ring; intended for the `read-context` beat's tool-traversal sequence.

#### Scenario: Beat declares pulseSequence

- **WHEN** a beat carries `pulseSequence: ['tool-pantry', 'tool-calendar', 'tool-budget', 'dietary-partner-vegetarian']`
- **THEN** each named node receives a brief pulse animation (~600ms each) in sequence with ~400ms stagger between starts; pulse is a scale on the node's highlight-ring + opacity flash; animation only fires on first beat-mount, not on every re-render

#### Scenario: CSS class for pulse

- **WHEN** `src/styles/app.css` is read
- **THEN** it contains `.node-pulse` keyframe + animation rules supporting the pulse visual; the keyframe is short and deterministic

### Requirement: Streaming side-panel for context data

The renderer SHALL support a per-beat `streamingContextLines: string[]` field. When present, the Canvas renders a side-panel on the right edge of the canvas displaying these lines one-by-one with a brief typing-in animation. Used by the `read-context` beat to show the data the agent collected from each tool.

#### Scenario: Beat declares streamingContextLines

- **WHEN** a beat carries `streamingContextLines: ['Pantry → 12 staples available', 'Calendar → 4 nights free', 'Budget → €60 remaining', 'Dietary → partner-vegetarian active']`
- **THEN** a panel renders on the canvas right edge (anchored to viewport, like ConnectorPanels were); lines stream in one per ~400ms; previously-shown lines remain visible; the panel exits on beat-out
