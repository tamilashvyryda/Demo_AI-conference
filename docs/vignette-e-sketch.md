# Vignette E — Adapt (current name; rename TBD) — sketch

**Status:** preliminary; not yet an OpenSpec change. Pick up in a dedicated grill-me + design session after vignettes B and C ship.

## Known broken / wrong / missing

- Whole vignette currently uses a notification-toast model — that was already overridden by the `prompt-bar` rule (every post-A vignette opens with a typed user prompt, no toasts). Current toast logic in E needs to be replaced with a prompt-bar flow.
- Cadence: should start from world view like every other vignette.
- "Targeted, permanent graph modification" is the load-bearing point of E but the current implementation just rebadges recipes and re-paints variants. There's no actual persistence model — refreshing the page wipes the change.
- Current state is "completely broken" per the live-review note dump.

## Known direction (locked in earlier dump)

- Start from world view.
- Heavy reliance on **ingredient nodes** and **dietary / canSubstituteFor relations** — E is the ingredient-graph + substitution-graph vignette.
- **Key point: targeted, permanent graph modification while keeping everything consistent.** When the user introduces a new dietary constraint:
  - dietary-rule nodes update
  - recipes get re-classified (already works / one swap away / blocked)
  - canSubstituteFor edges get traversed to compose variants
  - the change persists in subsequent vignette switches (page-refresh persistence is out of scope, but in-session persistence matters)
- The current variant-composition story (lentil-bolognese etc.) stays directionally right.

## Open questions

- **What "permanent" means.** Session-persistent only, or also `localStorage`-backed? If session-only, no infrastructure change. If `localStorage`, need a serialise/restore layer for universe mutations.
- **Are mutations expressed as new edges, or as edits to existing edges?** E.g. swapping beef-mince → lentils in bolognese: do we add a new `canSubstituteFor` edge in this variant, or just mark the lentils node as "applied to recipe-bolognese"?
- **The new dietary rule.** Currently the scenario is "partner went vegetarian". Could be different (gluten-free, peanut allergy, etc.). One canonical scenario or audience-pick?
- **Reclassification animation.** The current spec says "colour ripple across recipes" — does that mean a literal radial sweep, or per-recipe state change with a stagger?
- **What stays after E and into the next vignette switch.** If E modifies the graph and then user navigates back to B, does B's answer set reflect E's new vegetarian constraint? Probably yes (the point of "permanent"), but B's current scene file has hard-coded answer rows that don't know about runtime mutations. Renderer change required.
- **Subgraph zoom target.** Where does E zoom to from world view? Candidates: the affected dietary-rule node, the cluster of blocked recipes, the swap edges between blocked ingredient and its substitute. Probably starts wide then narrows per beat.
- **Variant naming.** Current copy uses "Linsen-Bolognese (lentils → beef mince)" — German recipe name + English substitution annotation. Stays per the German-policy rule (recipe names allowed German).
- **Conflict with vignette-A universe expansion.** A is adding sisig (uses pork-belly, soy-sauce, egg) — does pork-belly need substitution edges for vegetarian/vegan? Probably yes. Audit when E ships.

## Things deliberately deferred

- Whether E gets a "rollback" affordance (undo the dietary rule). Probably no for the masterclass story (the audience promise is "graph absorbs the change"), but worth confirming.
- Whether the dietary-rule UI is a chip the user types into the prompt or a dropdown. Probably typed prompt for consistency with B/C/D.

## When to revisit

After vignettes B and C ship. Vignette E is more fragile than D because of the runtime-mutation requirement; doing it after the cadence + B/C work means we have a working canvas to mutate against.
