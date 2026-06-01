## Context

The legacy scene file for vignette B (from before the prompt-bar change) had three beats: `world-opener` (typing, no CTA), `after-typing` (CTA, dock empty), `ask-clicked` (dock fills with answers, no CTA). The prompt-bar change consolidated CTA placement into the prompt-bar but didn't ask the per-vignette agents to collapse the typing+CTA split. The vignette-b-reason agent inherited the three-beat structure and shipped it.

Result: typing completes → nothing happens until the presenter clicks (sidebar? keyboard? not obvious). The spec said "CTA renders when typing completes" — meaning same beat — but the implementation needs the presenter to advance a beat first.

Same pattern in C (world-opener typing → after-typing CTA), D (same), E (same).

## Goals / Non-Goals

**Goals:**

- Typing completes AND CTA appears, on the same beat, in vignettes B/C/D/E.
- Beat count per vignette drops by one where the split currently exists.
- No regression to dock content, optimisation moves, dual time labels, or cadence.

**Non-Goals:**

- Not changing vignette A (its 9-beat show+extract structure is its own animal; A's CTAs are already prompt-bar-anchored).
- Not changing prompt text or CTA labels.
- Not changing cadence (the inter-vignette transition cadence still applies; the world-view is the first beat's framing).

## Decisions

**Merge `world-opener` + `after-typing` into a single beat named `opener` (or keep `world-opener`) that carries both the promptKey AND the ctaKey.**

PromptBar already shows the CTA only when typing completes — so when the merged beat is active, the user sees: world view → typing → CTA appears. One beat, one frame, one continuous experience.

For vignette C, also merge `impact-asked` into `process-laid` if possible — the second prompt typing should pair with the optimisation moves having played, with the second CTA (`Show impact`, renamed to whatever C's prompt2 is) appearing on typing complete.

Actually for C this is trickier: `process-laid` already has its own CTA (`suggestChanges`). Adding the second prompt typing into the same beat would conflict.

Cleaner split for C: keep `process-laid` (no typing, just shows the three moves with `showImpact` CTA) → merge `impact-asked` + `impact-shown` into one beat (`impact`) where the second prompt types in AND the dual time labels appear on typing-complete.

So C goes from 5 beats (`world-opener`, `after-typing`, `process-laid`, `impact-asked`, `impact-shown`) to 3 beats (`opener`, `process-laid`, `impact`). Big reduction in click count.

Wait — that's too aggressive. The `process-laid` beat is the one where the audience reads the three optimisation moves. It needs to be its own beat. The `impact-asked` typing should happen ON that beat OR on a fresh beat after `process-laid`. If we want one beat per "moment", we want: `opener` (typing + CTA reveal), `process-laid` (moves play, second prompt types in, CTA reveals), `impact` (dual labels appear on CTA click).

Hmm. The "moves play + second prompt types" combo would happen in one beat. That's fine — they're concurrent.

For vignettes D and E: D currently has `world-opener` (typing) → `after-typing` (CTA) → `agent-running` → `outputs`. Merge first two. E similar: `world-opener` (typing) → `after-typing` (CTA) → `reclassified` → ... Merge first two.

**PromptBar already handles the typing+CTA pattern correctly.**

PromptBar: `done && ctaLabel && <button class="prompt-cta">{ctaLabel}</button>`. So it renders the CTA when typing completes AND the beat has a non-null ctaLabel. The only change needed is at the beat-data level: ensure the typing beat has the ctaKey set.

**No changes to App.tsx promptKeyFor / isTypingBeat necessary** if the merged beat keeps the same beatId (`world-opener` or `opener`). PromptKeyFor already returns the prompt for world-opener/typing/after-typing in B/C/D/E — that logic stays.

**Cadence interaction.**

The cadence two-leg transition (current → world view → new vignette opener) lands the new vignette at its opener beat. If `opener` now carries both typing AND CTA, the audience sees: typing → CTA reveal → click → next beat. Cleaner than the old: typing → wait → click sidebar → CTA reveal → click → next beat.

## Risks / Trade-offs

[**Beat count reduction means presenter has fewer "pause moments"**] → acceptable; the typing animation IS the pause moment.

[**Process-laid currently has both the optimisation animation + showImpact CTA**] → that's fine in the merged C structure; no change to process-laid is required, just the wrapper opener beat changes.

[**vignette-a-two-phase's 9-beat structure doesn't have a world-opener pattern**] → A is exempt from this change. A's `*-show` beats already carry both typing and CTA per the vignette-a-two-phase spec.

[**E currently has `after-typing` named `review` after my prior rename**] → audit + fix.
