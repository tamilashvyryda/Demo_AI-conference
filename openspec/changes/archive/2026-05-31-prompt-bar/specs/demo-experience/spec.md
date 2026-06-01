## ADDED Requirements

### Requirement: No system-state label during user typing

The prompt-bar SHALL NOT render any system-state label (e.g. "Thinking…", "Processing…") during the typing animation. The typing animation represents the human user typing — surfacing system state would lie about who is acting.

#### Scenario: Typing in progress shows only the caret

- **WHEN** the prompt-bar is in the typing-animation phase of a beat
- **THEN** the only animated affordance is the input caret; no status text appears next to or below the prompt-input

### Requirement: Primary CTA lives in the prompt-bar

When a prompt-bar is visible AND the beat has a primary CTA, the CTA SHALL render at the right edge of the prompt-bar. No vignette SHALL render its primary advance affordance in the dock, the canvas, or as a floating overlay separate from the prompt-bar.

#### Scenario: CTA position is consistent across vignettes

- **WHEN** vignette A, B, C, D or E displays a beat with a typed prompt and an advance affordance
- **THEN** the affordance is a button INSIDE the prompt-bar, anchored to the right edge

#### Scenario: Dock no longer carries a primary CTA

- **WHEN** the dock renders content for a beat
- **THEN** the dock contains only header + content rows; no CTA button row is appended

#### Scenario: Vignette A no longer uses a floating CTA bar

- **WHEN** vignette A renders any beat
- **THEN** the previous `IngestCta` bottom-centre button SHALL NOT appear; vignette A advances via prompt-bar CTAs
