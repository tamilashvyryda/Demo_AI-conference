## Context

Vignette B today is wired to land the "one swap away" punchline — but the punchline gets buried under generic UI. The dock renders all answer rows at the same size, so the substitution doesn't visually win. The text literally says "one swap away" as if that's a system label, when it's narrator voice. The subgraph shows too many nodes because `intent.visibleNodes` was authored as the union across all of B's beats, and the renderer doesn't narrow it per beat.

The substitution that B is supposed to highlight: a user has wilting fennel; the graph finds recipes that use fennel directly (pasta-fennel) AND recipes where fennel cleanly substitutes for one ingredient (bolognese — fennel can stand in for celery in the soffritto, a documented Northern Italian variant). That's the "one swap" the graph computes; the audience watches the canSubstituteFor edge produce the answer.

Caponata was previously a swap candidate but was researched as a weaker swap (celery in caponata is load-bearing for crunch; fennel changes the dish character). Dropping caponata from the answer set and promoting bolognese-via-soffritto is the right move.

## Goals / Non-Goals

**Goals:**

- Title and query both reflect that the graph is **reasoning** — not just looking up.
- The substitution punchline is visually dominant in the dock (large + accent colour) and is also reinforced by the highlighted `canSubstituteFor` edge on the subgraph.
- Subgraph framing tight enough that audience can trace the substitution edge with their eye.
- No literal "one swap away" text — let the visual + the inline soffritto note do the explaining.

**Non-Goals:**

- Not adding new ingredients to bolognese or pasta-fennel for this scenario (universe already has the canSubstituteFor edge between fennel and celery; bolognese already uses celery).
- Not adding more candidate recipes (3 is the agreed count).
- Not changing the typed-prompt mechanism (cadence + prompt-bar changes handle that).
- Not addressing the broader copy purge — that's the `prompt-bar` change.

## Decisions

**Title: "B — Reason".**
Pairs with A's "Ingest", C's "Optimise", D's "Automate", E's TBD-rename. The audience reads each vignette as a verb the graph performs.

**Query: "Help me use up the fennel before it goes bad."**
Picked from the grill round. Reads as a real cook's casual concern. Drops the "pantry staples" qualifier that diluted the original.

**Three candidates, bolognese as the swap hero.**
- Pasta-with-fennel-sauce — direct match (fennel as hero ingredient).
- Spaghetti Bolognese — one swap away (fennel for celery in the soffritto). HERO ROW.
- Tomatensuppe — creative garnish (shaved fennel on top). Filler / third option.

**Dock visual hierarchy: regular candidates `text-lg`; hero row `text-xl` bold + accent.**
The hero row gets a left-edge accent stripe (already used by `.dock-row`) but stronger — full background tint instead of border-only. CSS class `.dock-row--hero`.

**Drop the "one swap away" literal text.**
The substitution is conveyed by:
- The highlighted canSubstituteFor edge on the subgraph (existing `--edge-substitute` token; orange accent).
- An inline note on the bolognese row: "fennel → celery in soffritto" (sub-text under the recipe name).
The narrator (presenter speaking) does the actual "watch this — the graph reasons one swap away" framing.

**Subgraph zoom narrows to 5 nodes.**
intent.visibleNodes: ing-fennel, ing-celery, recipe-pasta-fennel, recipe-bolognese, recipe-tomatensuppe. Camera frames this 5-node bounding box with focal padding 100. The world-opener beat (cadence change) shows the full world; ask-clicked zooms to this tight cluster.

**`intent.highlights` includes both endpoints of the substitution edge.**
ing-fennel + ing-celery glow; the edge between them renders thicker / brighter. Audience tracks the path.

## Risks / Trade-offs

[**Tomatensuppe as 'fennel garnish' is a stretch — could read as filler**] → accepted: dropping it leaves only 2 candidates, which feels thin in a dock. Two is sharper but the third candidate makes the dock feel like a real answer surface. If dress rehearsal reads it as filler, drop in a follow-up change.

[**Larger font for the hero row may need vertical room the dock doesn't have**] → mitigation: dock is already 360px wide; one hero row + two regular rows + 3 hint sub-rows fits comfortably at the new sizes.

[**Removing 'one swap away' literal text might confuse audience members not following the narration**] → mitigation: the inline soffritto note ("fennel → celery in soffritto") + the highlighted edge carry the visual explanation even without narration.

[**The canSubstituteFor edge in the current scene is between ing-fennel and ing-celery directly — but the relevant graph traversal is fennel → celery → bolognese (multi-hop)**] → the highlighted-path rendering needs to either highlight both the substitution edge AND the celery-uses-by-bolognese edge OR just highlight the substitution edge (simpler). Pick simpler in apply.
