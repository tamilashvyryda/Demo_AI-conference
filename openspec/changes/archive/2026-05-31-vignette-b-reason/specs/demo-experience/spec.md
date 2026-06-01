## MODIFIED Requirements

### Requirement: Vignette B — Knowledge assistant

The system SHALL present a single typed prompt about a wilting ingredient, then on click produce a three-candidate answer that includes one direct match and one explicitly hero-styled "one swap" alternative computed via the canSubstituteFor edge between fennel and celery. The vignette title in audience-visible chrome SHALL be "B — Reason" (replacing the earlier "B — Ask").

#### Scenario: Title is "Reason"

- **WHEN** vignette B appears in the sidebar OR the top-bar breadcrumb
- **THEN** its label is "B — Reason"; the previous "B — Ask" label SHALL NOT appear

#### Scenario: Prompt entry

- **WHEN** the demo loads at vignette B's world-opener beat
- **THEN** the prompt bar types in "Help me use up the fennel before it goes bad." (no "pantry staples" qualifier)

#### Scenario: Answer composition

- **WHEN** the presenter clicks "Ask" (in the prompt-bar, per the `prompt-bar` change)
- **THEN** the camera zooms to a tight 5-node subgraph: ing-fennel, ing-celery, recipe-pasta-fennel, recipe-bolognese, recipe-tomatensuppe; the canSubstituteFor edge between fennel and celery renders highlighted; the right-hand dock fills with three candidate rows

#### Scenario: Three candidate recipes

- **WHEN** the answer dock renders
- **THEN** three rows are shown: (1) Pasta with fennel sauce (direct match), (2) Spaghetti Bolognese (one swap, hero row), (3) Tomatensuppe (creative garnish)

#### Scenario: Bolognese row is the hero

- **WHEN** the bolognese row renders
- **THEN** it uses `--text-xl` (26 px) bold + accent colour and carries an inline sub-note: "fennel → celery in soffritto"; the visual hierarchy makes it the dominant row

#### Scenario: Other rows are larger than body default

- **WHEN** the pasta-fennel + tomatensuppe rows render
- **THEN** they use `--text-lg` (20 px); larger than body default but smaller than the bolognese hero row

#### Scenario: No literal "one swap away" text

- **WHEN** the answer dock renders
- **THEN** no row carries the literal text "one swap away"; the substitution is conveyed visually (highlighted edge + inline soffritto note + accent styling on the hero row) and reinforced by narrator voice

## ADDED Requirements

### Requirement: Dock supports per-row hero styling

The Dock component SHALL render an answer row in a hero style (larger font + accent colour + tinted background) when the row's copy key carries the `*Hero` suffix convention OR when the row is explicitly marked hero in the scene's dockKeys configuration.

#### Scenario: Hero row rendering

- **WHEN** a dock row's copy key ends in `Hero` (e.g. `b.answers.bolognesePunchHero`)
- **THEN** the row renders with `--text-xl` font, bold weight, accent colour text, and accent-soft background tint
