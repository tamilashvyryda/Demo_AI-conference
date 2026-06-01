# Vignette D — Automate — sketch

**Status:** preliminary; not yet an OpenSpec change. Pick up in a dedicated grill-me + design session after vignettes B and C ship.

## Known broken / wrong / missing

- Current title is "Plan"; needs to be **"Automate"**.
- Current flow uses a CTA button ("Plan my dinners this week") instead of a typed prompt — inconsistent with B/C/D/E unified opener (will be fixed by the `prompt-bar` change separately, but D's prompts need new copy).
- "External system" connectors (Calendar / Pantry / ShoppingList / Budget) are currently rendered as static HTML edge-panels disconnected from the graph. They need to be **graph nodes** that interconnect with the rest of the universe — not chrome panels.
- Cadence: should start from world view like every other vignette (currently starts inside the subgraph).
- Story shape: current single "Plan my dinners" CTA collapses three distinct moments — connecting external systems, planning, writing back to external systems — into one click. Should be **three separate user moments**.

## Known direction (locked in earlier dump)

- Start from full graph (world view); external-system nodes are superimposed LARGE during the connect step, then zoom-shrink to the place where they fit in the graph.
- Vignette D should be a sequence of **three queries**:
  1. **Connect:** "Connect my calendar, pantry, shopping list and budget apps."
  2. **Plan:** "Plan my dinners for next week using what I have."
  3. **Write:** an explicit write-action query (e.g. "Add the missing items to my shopping list and schedule the oven preheats.")
- Side-effect chrome (the existing `NextActionChip`) likely stays, but tied to the third query, not to the plan step.

## Open questions

- **Node typing for external systems.** Are Calendar / Pantry / ShoppingList / Budget a new node TYPE (e.g. `ExternalSystem`) with different visual treatment, or are they regular `Source`-like nodes with a marker property? Different node type = renderer expansion.
- **What edges connect external systems to the graph?** Candidates:
  - `Calendar` → `Recipe`/`Step` (when scheduled)
  - `Pantry` → `Ingredient` (availability)
  - `ShoppingList` → `Ingredient` (missing)
  - `Budget` → `Recipe` (cost)
  Each needs an edge predicate. New predicates? Or extend existing ones?
- **Are external systems persistent in the world view, or only present when D is active?** Spec currently says "scene-external connectors are scoped to vignettes B/D/E" but treating them as graph nodes complicates that.
- **Plan output:** stays as a flat dock list (current Mon/Tue/.../Fri rows) or becomes a tagged subgraph of recipe nodes marked with day labels?
- **Connector icons.** Already generated (chrome-svg + asset variants exist). Do they survive into the redesign? Probably yes for the panel-size rendering at "superimposed large" moments; small graph-node rendering needs a separate visual treatment.
- **Universe expansion.** The current universe has 4 connector nodes (`connector-calendar`, `connector-pantry`, `connector-shopping`, `connector-budget`). Their type is `Calendar` / `Pantry` etc. — need to decide if these stay as type names or fold into `ExternalSystem`.
- **Pacing:** three queries = three beats minimum + the connect-large-then-shrink animation. Total length budget for D inside a 5-minute demo?

## Things deliberately deferred

- Asset generation for the write-back side effects (e.g. confirmation strap, "added to shopping list" toast styling) — wait until design pass.
- Whether D shares any subgraph with B or C, or stands alone — design dependency.

## When to revisit

After vignettes B and C ship cleanly through the cadence + prompt-bar work. The "what does a vignette look like" template will be sharpened by then and D's design can lean on it.
