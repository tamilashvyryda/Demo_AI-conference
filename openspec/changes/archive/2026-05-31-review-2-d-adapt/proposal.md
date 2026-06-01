## Why

Per the review-2 grill, vignette D (after the D/E swap; previously E content) becomes the "Adapt" vignette. Its key audience promise: **LLM agents can mutate the knowledge base in targeted ways — something RAG cannot do.** The previous E narrative did not land this point because (a) the dietary nodes that appeared during E didn't make sense (e.g. bolognese was implausibly marked vegetarian via a `governedBy` edge); (b) many recipes weren't involved in the scene; (c) beats 3 and 4 lacked prompts and CTAs; (d) the mutation itself was rendered as opacity toggles on pre-existing nodes rather than as visibly-NEW graph content.

This change rebuilds the vignette as a 3-beat structure where the agent:
1. Receives the user's new dietary rule;
2. Classifies existing recipes against it (writing `governedBy` edges);
3. Composes substitutions for the non-conforming recipes (writing new `Substitution` nodes + their explicit edges to recipe + from-ingredient + to-ingredient + dietary rule).

The reified `Substitution` nodes (defined by `review-2-ontology`) carry context — same `from` ingredient (e.g. beef) could have different `to` substitutes in different recipes. The graph LITERALLY GROWS during this vignette: 1 dietary instance becomes visible, then 3 Substitution nodes + 2 new ingredients + supporting edges materialise.

## What Changes

### Vignette content under letter `d` (post D/E swap, owned by `review-2-polish`)

Three beats; two prompts; one mutation-per-beat:

**Beat 1 — `world-opener`** (replaces today's vignette E opener):
- Camera frames the canonical world (recipes + scaffold from `review-2-ontology`).
- Prompt: "My partner went vegetarian. Which recipes already fit?"
- CTA: "Classify"
- Visible: full canonical world minus Tools (per the existing Tool-hide rule). `dietary-partner-vegetarian` is HIDDEN (opacity 0).

**Beat 2 — `classified`**:
- Mutation: `dietary-partner-vegetarian` fades in (opacity 0 → 1 over the beat-enter transition). `governedBy` edges fire from it to the 5 vegetarian-from-the-start recipes (pasta-fennel, caponata, apfelkuchen, tomatensuppe, chickpea-curry). The 3 meat recipes (bolognese, stifado, sisig) remain un-edged and visually pulse to draw attention.
- Camera: zoomTarget frames the dietary rule + the 8 recipes.
- Prompt: "Adapt the others so we can keep them in rotation."
- CTA: "Substitute"
- Visible additions vs beat 1: `dietary-partner-vegetarian` (+1 node visible); 5 `governedBy` edges (+5 edges).

**Beat 3 — `substituted`**:
- Mutation: 3 Substitution nodes (`sub-bolognese-meat`, `sub-stifado-meat`, `sub-sisig-meat`) materialise anchored to their respective recipes. Each carries 4 outbound edges: `from` → original meat ingredient, `to` → substitute, `reason` → dietary-partner-vegetarian, `hasSubstitution` ← from the owning recipe. New ingredients `ing-mushrooms` and `ing-jackfruit` fade in. New `canSubstituteFor` edges (mushrooms → beef-shank; jackfruit → pork-belly). The `governedBy` edge set extends to all 8 recipes (3 new `governedBy` edges via the substitutions).
- Camera: zoomTarget tightens to frame bolognese + its substitution as the hero, with stifado + sisig substitutions visible in periphery.
- Prompt: none (carries over from beat 2 as completed text, no new typing).
- CTA: null (end-of-vignette).
- Dock: optional summary copy ("3 swaps composed. All recipes governed by partner-vegetarian.")

### Universe instances added (in this change, not foundation)

- 3 Substitution instances: `sub-bolognese-meat`, `sub-stifado-meat`, `sub-sisig-meat`
- For each Substitution: 4 edges (`hasSubstitution` from recipe, `from`, `to`, `reason`)
- 2 new `canSubstituteFor` edges: `ing-mushrooms canSubstituteFor ing-beef-shank`; `ing-jackfruit canSubstituteFor ing-pork-belly`
- 8 `governedBy` edges from `dietary-partner-vegetarian` to all 8 recipes (5 directly, 3 via substitutions — but the edge IS from the rule to the recipe; the substitution is the BRIDGE narratively, not graph-structurally)

### Pre-condition: foundation must have landed

This change is built on `review-2-ontology` (the foundation). All ontology types, world layout including pre-placed Substitution-ready positions, Tool-hide gates, and `dietary-partner-vegetarian` exist before this change applies.

### Substitution rendering

The Substitution node renders per the visual-system delta in `review-2-ontology` (rounded chip, 120×32, accent-1, with a swap arrow). The 4 outbound edges render with their predicate-specific stroke (`from` / `to` use the `--edge-default` style; `reason` uses a dashed style to signal "explanatory link"; `hasSubstitution` uses a thick `--accent-1` to signal "this is the swap-attachment").

### Per-beat visible edge handling

The world-view canonical edge filter applies to this vignette per the existing `world-view-canonical` rule. New edge types (`from`, `to`, `reason`, `hasSubstitution`) are in `CANONICAL_PREDICATES` (per foundation), so they render automatically when their endpoints are visible.

### No new visual treatments

This change ADDS instances, not new visual treatments. The Substitution + Ingredient visuals are defined by foundation + the existing visual system.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `demo-experience` — vignette D narrative (3 beats with reified-substitution mutation).
- `domain-model` — adds the 3 Substitution instances + 2 new substitution edges to the universe.

## Impact

- `src/data/universe.json` — adds 3 Substitution instances + edges; adds 2 `canSubstituteFor` edges.
- `src/scenes/scene-d.json` — REWRITTEN by this change to hold the Adapt content (3 beats per the spec). Whatever was previously in scene-d.json (the old Automate content) is overwritten; the migration of that content to scene-e.json is owned by `review-2-e-automate`. No "swap" step is involved.
- `src/scenes/world.json` — regenerated; positions for the 3 new Substitution instances. The two-phase layout (foundation) places them naturally near their recipes; one extra force-layout iteration may be needed to settle.
- `src/content/copy.en.json` — copy keys for prompts, CTAs, narration of the 3 beats.
- `scripts/layout-scenes.mjs` — handle Substitution node positioning per beat (canonical position from world.json; no per-scene override).
- `openspec/specs/demo-experience/spec.md` — modified per the change.
- `openspec/specs/domain-model/spec.md` — modified per the change (Substitution instance shapes).

## Preserves

- **Reified Substitution contract** (per `review-2-ontology`): each Substitution has exactly 4 outbound edges to `from` / `to` / `reason` + the inbound `hasSubstitution` from the recipe. ALL 4 edges render visibly (per the user's explicit grill answer).
- **Dietary visibility gate**: `dietary-partner-vegetarian` is hidden until this vignette's beat 2 reveals it.
- **Canonical layout positions**: Substitution instances sit at the positions assigned by the foundation's two-phase layout; no per-scene movement.
- **Cadence transitions**: D's world-opener entry goes through the standard cadence midpoint paint.
