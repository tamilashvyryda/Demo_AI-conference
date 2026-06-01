## MODIFIED Requirements

### Requirement: Scene rhythm

Vignettes B, C, D and E SHALL open with the same rhythm: camera at the world view (per the `cadence` change), prompt-bar types in the user query character-by-character, and the primary CTA renders INSIDE the prompt-bar AT the right edge ON THE SAME BEAT as soon as the typing animation completes. The presenter SHALL NOT need to advance a beat to surface the CTA after typing finishes. Vignette A is the exception (its 9-beat two-phase structure has its own opener pattern).

#### Scenario: Typing and CTA reveal happen on the same beat

- **WHEN** the opener beat of vignette B, C, D or E becomes active
- **THEN** the prompt-bar types in the prompt over approximately 1500–2000 ms; the moment typing completes, the CTA renders at the right edge of the prompt-bar; no beat advance is required to surface the CTA

#### Scenario: Split-beat typing + CTA forbidden

- **WHEN** a vignette B/C/D/E scene file is inspected
- **THEN** there is no `world-opener` beat with a null `ctaKey` followed by a separate `after-typing` beat that carries the CTA; the typing beat MUST carry the `ctaKey`

#### Scenario: Vignette A retains its own opener pattern

- **WHEN** vignette A loads
- **THEN** A uses its 9-beat two-phase structure (per `vignette-a-two-phase`); the `world-opener` / `after-typing` collapse rule does NOT apply to A
