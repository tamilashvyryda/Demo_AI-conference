## MODIFIED Requirements

### Requirement: Vignette A — Ingest

Vignette A SHALL ingest the user's heterogeneous cooking sources via typed prompts in the shared prompt-bar surface. Each source ingestion SHALL play across TWO beats: a `<source>-show` beat (prompt types in, source-card appears, Extract CTA) followed by a `<source>-extract` beat (card fades, extracted entities lift off, Continue CTA). Sources SHALL be grouped per beat where the storyline supports it. The final beat SHALL zoom out to the full-graph world view with cumulative extractedFrom edges visible. The dietary guide source SHALL NOT appear in vignette A — dietary rules are introduced via vignette E.

#### Scenario: Nine beats in vignette A

- **WHEN** vignette A loads
- **THEN** it has exactly 9 beats in this order: `malzer-show`, `malzer-extract`, `grandma-show`, `grandma-extract`, `mixed-show`, `mixed-extract`, `labels-show`, `labels-extract`, `finalise`

#### Scenario: Show beat — prompt types in beside the source card

- **WHEN** a `<source>-show` beat becomes active
- **THEN** the prompt-bar types in the user query naming the source(s) being shown (e.g. "Read Tim Mälzer's fennel-pasta recipe from his blog." for `malzer-show`); the source-card(s) appear on the canvas simultaneously or moments later; on typing-complete, the Extract CTA renders at the right edge of the prompt-bar

#### Scenario: Extract beat — card fades, entities lift off

- **WHEN** the presenter clicks Extract on a `<source>-show` beat
- **THEN** the scene advances to the `<source>-extract` beat: source-card(s) shrink-and-fade; extracted entities (recipes, ingredients, equipment, steps) appear at their world-view positions; the source NODE remains visible at the cluster centroid where the card was; extractedFrom edges fan out from the new entities to the source; the prompt-bar still shows the completed prompt from the prior show beat (no new typing); a Continue CTA appears at the prompt-bar right edge

#### Scenario: Prompt describes what is on screen now

- **WHEN** a show beat's prompt types in
- **THEN** the prompt's text refers to the source(s) currently visible in that beat (NOT a forward-looking request about what will load on the next click)

#### Scenario: Multi-source show beat lays cards at cluster centroids

- **WHEN** a show beat carries multiple source-cards (`mixed-show` with 5 cards, `labels-show` with 3 cards)
- **THEN** each card's centre coordinates equal the world-view position of its source node (the extractedFrom-neighbour centroid computed by `scripts/layout-world.mjs`); cards do NOT line up in a single horizontal row at canvas mid-height; cards scale to fit (≤0.55 for ≥4 cards, ≤0.7 for 2–3 cards)

#### Scenario: Cumulative extractedFrom edges persist

- **WHEN** any extract beat or the finalise beat renders
- **THEN** every previously-extracted node's extractedFrom edge to its source is visible; earlier sources' edges do NOT fade out when later sources extract

#### Scenario: Source-card chef chip + drop-shadow preserved

- **WHEN** any source-card is visible
- **THEN** the chef attribution chip is centred horizontally under the image with a small inset; the image carries the `--source-card-shadow` drop-shadow filter; these visual treatments are unchanged from the prior round

#### Scenario: Dietary guide deferred to vignette E

- **WHEN** vignette A plays through all 9 beats
- **THEN** no source-dietary card is rendered; no dietary-rule node is added via extractedFrom in A; the dietary cluster is set up in vignette E via a user prompt that adds a dietary-rule node directly (no source-card)

#### Scenario: No dock for vignette A

- **WHEN** any vignette-A beat is active
- **THEN** the right-hand dock is hidden; advance affordance lives only in the prompt-bar
