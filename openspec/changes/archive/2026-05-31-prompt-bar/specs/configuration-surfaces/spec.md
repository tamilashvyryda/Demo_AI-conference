## ADDED Requirements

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
