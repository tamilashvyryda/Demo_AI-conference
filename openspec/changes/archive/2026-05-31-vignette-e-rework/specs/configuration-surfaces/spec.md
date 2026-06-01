## ADDED Requirements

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
