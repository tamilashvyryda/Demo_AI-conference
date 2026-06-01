## Context

Prior round (now superseded by this design): vignette E was named "Adapt" with 4 beats — world-opener, reclassified, variants, history. The mutation story relied on hidden dietary nodes fading in + a textual dock listing reclassifications. The audience never SAW the graph grow; they saw opacity changes and dock text. Per the user's review-2 feedback: "completely broken and doesn't make sense at all the way it is now".

The new design (this change, owned by vignette letter `d` after the swap) makes the mutation VISIBLY STRUCTURAL: nodes and edges appear that weren't there before, and they encode the substitution context as graph structure (not as text in a dock).

## Goals / Non-Goals

**Goals:**

- Audience leaves the vignette able to say "the agent ADDED new content to the graph — three substitution nodes, plus two new ingredient nodes, plus a dietary rule — and the new content holds the WHY (context-bearing reified relationships)".
- Each beat has one prompt OR one CTA OR both — no beat is silent.
- The 3 substitutions visibly differ: bolognese gets lentils (existing canSubstituteFor edge), stifado gets mushrooms (newly-added ingredient), sisig gets jackfruit (newly-added ingredient). Same dietary rule, different substitutes per recipe context.
- All 4 Substitution edges (`hasSubstitution`, `from`, `to`, `reason`) render visibly. The reification IS the visual.

**Non-Goals:**

- Not adding more than 3 substitutions. Limiting to 3 keeps the canvas readable.
- Not handling cross-recipe shared-ingredient substitutions in this vignette (the contextual-substitution demonstration relies on the 3 recipes having different meat types; we're not adding a second beef-mince recipe just to make beef→tofu vs beef→lentils possible).
- Not implementing the D/E content swap mechanism (file moves, sidebar order, copy.en.json title updates) — that's owned by `review-2-polish`.
- Not implementing E-Automate (covered by `review-2-e-automate`).

## Decisions

**The 5 + 3 recipe classification.**

Per ingredient audit of the universe:

| Recipe | Vegetarian? | Reason |
|---|---|---|
| pasta-fennel | ✓ | pasta, fennel, celery, onion, garlic, white-wine, veg-stock, olive-oil, parmesan |
| caponata | ✓ | aubergine, tomato, onion, garlic, capers, raisins, vinegar, olive-oil |
| apfelkuchen | ✓ | apple, flour, butter, sugar, cinnamon, egg |
| tomatensuppe | ✓ | tomato, onion, garlic, veg-stock, creme-fraiche |
| chickpea-curry | ✓ | chickpeas, coconut-milk, curry-spice, onion, garlic, tomato |
| bolognese | ✗ | uses `ing-beef-mince` |
| stifado | ✗ | uses `ing-beef-shank` |
| sisig | ✗ | uses `ing-pork-belly` |

5 already-vegetarian + 3 needing substitution. The agent's classification beat draws `governedBy` edges from `dietary-partner-vegetarian` to the 5; beat 3's substitutions extend `governedBy` to the remaining 3.

**Why explicit `governedBy` edges (rather than a property on the recipe).**

The audience read of "this recipe satisfies this rule" is much stronger when it's a visible edge than when it's a tooltip property. Three beats' worth of edge writes (5 in beat 2, 3 in beat 3) is the visible graph mutation that lands the audience promise.

**Substitution rendering: 4 edges, distinct treatments.**

| Edge | Style | Why |
|---|---|---|
| `<recipe> -[hasSubstitution]-> <sub>` | Thick `--accent-1` stroke; same color as Substitution node fill | Visually anchors the Substitution to its owning recipe |
| `<sub> -[from]-> <orig-ingredient>` | Standard `--edge-default` | "the ingredient being replaced" |
| `<sub> -[to]-> <substitute-ingredient>` | Standard `--edge-default` | "the new ingredient" |
| `<sub> -[reason]-> <dietary-rule>` | Dashed `--accent-3` (matches governedBy color family) | "the cause — explanatory link" |

All 4 edges render with predicate labels in beat 3 (we override the per-beat `showEdgeLabels` for this specific beat to make the reification readable — first time the audience sees `from` / `to` / `reason`). Labels fade out when advancing to vignette E.

Alternative considered: render only the `from`/`to` edges visibly; keep `reason` + `hasSubstitution` as faint metadata. Rejected — the explicit-edges grill answer was clear: ALL 4 edges visible.

**`canSubstituteFor` edges as substrate, Substitution nodes as application.**

`canSubstituteFor` is GENERIC knowledge: "X can substitute for Y" in some unspecified context. Substitution is CONTEXTUAL application: "in recipe Z, X replaces Y because of rule W". Both exist in the graph; the agent uses canSubstituteFor as evidence when composing Substitutions.

For bolognese, the canSubstituteFor edge `ing-lentils canSubstituteFor ing-beef-mince` already exists (universe today). For stifado and sisig, this change ADDS:
- `ing-mushrooms canSubstituteFor ing-beef-shank`
- `ing-jackfruit canSubstituteFor ing-pork-belly`

These two new edges live in the universe permanently (not "agent-added at runtime"). They're available knowledge; the Substitution instances are the agent's CHOICE to use them in this context.

**Beat 3 reveal animation.**

Per beat-2 → beat-3 transition:
1. Ingredient nodes `ing-mushrooms` + `ing-jackfruit` fade in at canonical positions (~600ms).
2. `canSubstituteFor` edges fade in (~600ms).
3. Substitution nodes (3) fade in at their canonical positions (~600ms).
4. The 4 outbound edges per Substitution fade in (~600ms).
5. The 3 new `governedBy` edges from dietary-rule to bolognese/stifado/sisig fade in (~600ms).
6. Edge labels for new edges (only) fade in (~600ms).

The whole sequence runs concurrently per the existing scene-transition timing — total ~600ms. The reified structure appears as one coherent reveal.

Alternative considered: staggered reveal (ingredients first, then substitutions, then edges) over ~2s. Rejected — beats are presenter-paced; the audience reads the whole new structure on the click.

**`from` / `to` ingredient resolution per Substitution.**

| Substitution | from | to | reason |
|---|---|---|---|
| `sub-bolognese-meat` | `ing-beef-mince` | `ing-lentils` | `dietary-partner-vegetarian` |
| `sub-stifado-meat` | `ing-beef-shank` | `ing-mushrooms` | `dietary-partner-vegetarian` |
| `sub-sisig-meat` | `ing-pork-belly` | `ing-jackfruit` | `dietary-partner-vegetarian` |

Substitutes chosen for plausibility:
- Lentils for ground beef: classic vegetarian bolognese
- Mushrooms for beef shank: chunky braise, similar mouthfeel
- Jackfruit for pork belly: shreds like pulled pork

## Risks / Trade-offs

[**Beat 3 reveals a lot of new content (3 Sub nodes, 2 ingredients, 11 edges). May read as cluttered.**] → mitigation: the canvas camera in beat 3 zooms IN on the bolognese cluster as hero; stifado + sisig substitutions read in periphery. The hero substitution carries full visual weight; periphery substitutions are smaller in the camera frame (so visually less dense).

[**Edge labels only on beat 3 differ from foundation's "labels only on A's opener" rule.**] → mitigation: explicit exception documented in the spec — labels can also be triggered by ANY beat that sets `showEdgeLabels: true`. A's opener is the primary use; this is the second.

[**`governedBy` edges newly extended to all 8 recipes in beat 3 mean dietary-rule has 8 outbound edges, which is dense visually.**] → mitigation: the 5 vegetarian edges already exist from beat 2; only 3 new edges appear in beat 3. Camera frames the substitutions, not the dietary rule, so the 8-edge fan-out reads in periphery.

[**The substitution context demonstration is weakened by not having a same-from-different-to case (e.g. beef in bolognese → lentils vs beef in burger → tofu).**] → mitigation: the per-RECIPE different-substitute story still lands ("each meaty recipe gets a context-specific substitute"). The strongest version (same ingredient, different contexts) would require adding a second beef-mince recipe to the universe — out of scope per the user's "limited time to make the point" pragmatism.

[**Three new edges (`from`, `to`, `reason`, `hasSubstitution`) need distinct CSS treatments.**] → mitigation: defined in this design, implemented in tasks. Reuse existing tokens where possible (`--accent-1` for hasSubstitution; `--accent-3` for reason; `--edge-default` for from/to).
