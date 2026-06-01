## Why

The review-2 pass surfaced a foundational gap in the demo's domain model. Today the graph is a flat collection of recipe instances, ingredients, equipment, sources and dietary rules. There is no representation of the COOKING WORKFLOW itself — no nodes for "the process of cooking", no class-level abstractions, no integration of the external systems (Calendar / Pantry / ShoppingList / Budget) into the graph. The connectors render as chrome around the canvas without graph membership.

This shows up concretely in three places:

1. **Vignette D (Automate)** cannot show "the graph provides the LLM agent context to perform autonomous tasks" because the tools the agent acts on are NOT in the graph. There's no relationship between a recipe and the Calendar that schedules it; no relationship between an ingredient and the Pantry that tracks it; no relationship between a dietary rule and the Plan step that applies it. The agent's "context" is invisible.

2. **Vignette A (Ingest)** opens on a blank canvas and the audience watches the graph materialise recipe-by-recipe. The unspoken claim is "the agent learns cooking from scratch", which is implausible (LLMs already know what cooking is). The honest narrative — "the agent already understands cooking as a generic process; we're attaching YOUR specific recipes to that pre-existing scaffold" — has no representation today because the scaffold doesn't exist.

3. **Vignette E (Adapt)** mutates the graph by adding a `dietary-partner-vegetarian` rule and reclassifying recipes, but the mutation is rendered as fade-in opacity on pre-existing dietary nodes (per the world-view-canonical fade-during-leg2-in design). The audience never sees the graph being WRITTEN to — they see node visibility toggling, which is much weaker.

This change adds the missing ontology layer + a two-phase force-layout pass that anchors it stably in the canonical world. Three downstream parallel changes (`review-2-d-adapt`, `review-2-e-automate`, `review-2-polish`) build on this foundation.

## What Changes

### Universe additions (`src/data/universe.json`)

**New node types** (extends `src/types.ts`):

- `Process` (abstract class) — used twice: `HomeCooking :isA: Process` AND `Recipe :isA: Process` (the recursive abstraction that lands the "graphs model processes at multiple levels" point).
- `ProcessStep` (a step in a high-level process, distinct from recipe-Step).
- `Class` (a class node — for `class-recipe` and `class-dietary`; their display labels are "Recipe" and "Dietary" so the audience reads them as class names without the visual-system layer being obvious).
- `Tool` (external system integrated into the graph — Calendar, Pantry, ShoppingList, Budget; 4 tools — preheat-scheduling rides on Calendar so no separate SmartOven tool).
- `Substitution` (a reified substitution — used by `review-2-d-adapt`; the TYPE is defined here, INSTANCES are added in the downstream change).

**New node instances**:

- 1 Process root: `domain-process` (rendered as `Process` class; HomeCooking and class-recipe (display label "Recipe") both `:isA:` it)
- 1 Process root for the cooking domain: `proc-home-cooking` (rendered with extra "domain root" treatment; `:isA: Process`; has 4 `:hasStep:` edges)
- 4 ProcessSteps: `pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook`
- 2 Class nodes: `class-recipe`, `class-dietary` (both `:isA: Process` ONLY for class-recipe; class-dietary doesn't need the Process tag)
- 4 Tool nodes: `tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget` (no `tool-smart-oven` — the preheat-scheduling action in E-Automate goes through `tool-calendar` as a calendar event instead of as a separate smart-appliance integration; this avoids the semantic clash with the existing `eq-oven` Equipment-type node)
- 2 new Ingredient instances (reserved for D-Adapt's substitutions): `ing-mushrooms`, `ing-jackfruit`

**Removed node instances**:

- 4 existing dietary instances (`dietary-vegetarian`, `dietary-vegan`, `dietary-gluten-free`, `dietary-peanut-allergy`). Per the review-2 grill: D-Adapt introduces the FIRST dietary rule (`dietary-partner-vegetarian`); the existing 4 are dropped.
- `source-dietary` (the dietary-guide source — no longer referenced).

**New edge predicates** (extends `src/types.ts` `EdgePredicate`):

- `isA` — instance-of / subclass-of (recipe instance `isA` class-recipe (display label "Recipe"); HomeCooking `isA` Process; Recipe `isA` Process)
- `uses` — process step uses tool/class (e.g. `pstep-procure uses tool-pantry`; `pstep-cook uses class-recipe`)
- `hasSubstitution` — recipe has a substitution (reserved; instances added in D-Adapt)
- `from`, `to` — substitution endpoints (reserved)
- `reason` — substitution caused by dietary rule (reserved)

**New edges** added in this change:

- `proc-home-cooking :hasStep: pstep-procure | pstep-plan | pstep-prep | pstep-cook` (4 edges)
- `pstep-procure :uses: tool-pantry | tool-shopping-list | tool-budget` (3 edges)
- `pstep-plan :uses: tool-calendar | tool-budget | class-dietary` (3 edges)
- `pstep-prep :uses: tool-calendar` (1 edge)
- `pstep-cook :uses: class-recipe` (1 edge)
- `proc-home-cooking :isA: domain-process` (1 edge — landing the "cooking is a process" point)
- `class-recipe :isA: domain-process` (1 edge — landing the recursive "recipes are processes too" point)
- For every existing Recipe instance: `<recipe> :isA: class-recipe` (8 edges)
- For `dietary-partner-vegetarian` (added pre-hidden): `dietary-partner-vegetarian :isA: class-dietary` (1 edge)

### Layout pipeline

**Two-phase force-layout** in `scripts/layout-world.mjs`:

- Phase 1 — scaffold-only: force-layout the ontology subgraph (proc-home-cooking + Process + 4 ProcessSteps + 2 Classes + 4 Tools + dietary-partner-vegetarian) with their connecting edges only. Settle to organic positions.
- Phase 2 — instances: lock scaffold positions (`fx`/`fy`). Add the instance graph (8 Recipes + their steps + ingredients + equipment + sources). Run full force-layout with everything. Scaffold acts as immobile anchors; instances cluster around them.
- Phase 3 — post-pass jitter resolver as today (already handles pinned nodes).

The scaffold's anchor effect gives instances stable centres of gravity (recipes naturally drift toward `class-recipe`; tools naturally cluster near their `:uses:` process step). The outer silhouette becomes more organic because instances spread outward from a central scaffold rather than from canvas centre.

### Vignette A narrative update

A's opening beat now reveals the pre-existing scaffold (NOT a blank canvas). Per-source ingest beats then attach Recipe instances via `isA` edges to the existing `class-recipe`. Voice-over narration explicitly lands the recursion: "we've already told you knowledge graphs represent process knowledge — and cooking is a process, and so are individual recipes."

### Edge labels in A's opening beat

Edges carry a per-predicate human-readable label (`isA` → "is a", `hasStep` → "has step", `uses` → "uses", etc.). The labels render ONLY on A's `world-opener` beat (the scaffold-reveal moment). On the beat-out transition, label opacity fades 1→0; subsequent beats render edges without labels. Labels never reappear.

### Type system + canonical-set updates

- `src/types.ts`: extend `NodeType` with `Process | ProcessStep | Class | Tool | Substitution`.
- `src/types.ts`: extend `EdgePredicate` with `isA | uses | hasSubstitution | from | to | reason`.
- `src/data/loaders.ts`: extend `CANONICAL_NODE_TYPES` to include the 5 new types; extend `CANONICAL_PREDICATES` to include the 6 new predicates.
- `NATURAL_BBOX` in `scripts/layout-scenes.mjs` AND `BBOX` in `scripts/layout-world.mjs` AND `CANONICAL_BBOX` in `loaders.ts` all gain entries for the 5 new types.

## Capabilities

### New Capabilities

None — this extends existing capabilities.

### Modified Capabilities

- `domain-model` — adds the ontology layer (Process / ProcessStep / Class / Tool / Substitution types + new predicates).
- `layout-discipline` — adds the two-phase scaffold-then-instances force-layout strategy.
- `demo-experience` — modifies vignette A's narrative (scaffold-revealed-from-start) + adds the edge-label-in-A-opener rule.
- `visual-system` — adds visual treatments for the new node types (Process / ProcessStep / Class / Tool render distinctly from instance nodes).

## Impact

- `src/data/universe.json` — adds ~14 new nodes + ~26 new edges; removes 5 nodes (4 dietary + source-dietary) + their edges; adds `dietary-partner-vegetarian` pre-hidden.
- `src/types.ts` — extends `NodeType` + `EdgePredicate`; adds `ProcessNode`, `ProcessStepNode`, `ClassNode`, `ToolNode`, `SubstitutionNode` interfaces.
- `scripts/layout-world.mjs` — two-phase pass (scaffold first, lock, then instances + post-resolver).
- `src/scenes/world.json` — regenerated; all canonical nodes (instances + scaffold) have positions.
- `scripts/layout-scenes.mjs` — `NATURAL_BBOX` extension; recipe-instance handling unchanged but now considers `isA → class-recipe` for scene framing if needed.
- `src/data/loaders.ts` — `CANONICAL_NODE_TYPES`, `CANONICAL_PREDICATES`, `getCanonicalBbox` extended.
- `src/scenes/scene-a.json` — opening beat: visible set includes scaffold; subsequent beats keep cumulative reveal of instances; new `showEdgeLabels: true` flag on the opener.
- `src/scenes/scene-b.json`, `scene-c.json`, `scene-d.json`, `scene-e.json` — visible sets may include scaffold by default (canonical-world rules already cover this); no narrative change in this foundation change.
- `src/components/Canvas/nodes/Nodes.tsx` — new shape variants for Process / ProcessStep / Class / Tool.
- `src/components/Canvas/Edges.tsx` — edge-label rendering when `showEdgeLabels` is on the beat.
- `src/styles/app.css` + `src/styles/tokens.css` — visual treatments for new node types + edge-label styling.
- `openspec/specs/domain-model/spec.md` — modified per the change.
- `openspec/specs/layout-discipline/spec.md` — modified per the change.
- `openspec/specs/demo-experience/spec.md` — modified per the change.
- `openspec/specs/visual-system/spec.md` — modified per the change.

## Preserves

- **World-view-canonical contract** (commit `2c60cf8`): `worldView=true` beats render at canonical positions; scene overrides ignored. The new scaffold nodes ride this contract — they're canonical-set members with positions in `world.json`.
- **World-view-force-layout contract** (commit `f9a5ea2`): deterministic, no bbox overlap, source-pair exemption. The two-phase pass extends this; the post-pass jitter resolver still walks every pair.
- **Z-order discipline**: edges beneath nodes. Edge labels render as part of the edge group; new label elements sit at the same z-layer as the edge stroke.
- **Cadence midpoint paint** (commit `1e938c9`): cadence still paints the canonical visible set (now broader with scaffold included).
- **Dietary visibility rules**: `dietary-partner-vegetarian` (the new instance) follows the existing "hidden until E" rule — fades in during leg2-in to vignette E.

## Out of Scope

This change is the FOUNDATION. The following are SEPARATE downstream changes that build on this:

- `review-2-d-adapt` — the D-Adapt vignette redesign (was E content; now the 4th vignette with the swap), uses the new Substitution type to add reified substitutions for bolognese/stifado/sisig.
- `review-2-e-automate` — the E-Automate vignette redesign (was D content; now the 5th/finale vignette), uses the new Tool nodes to show agentic actions via app-screenshot assets.
- `review-2-polish` — cross-cutting (B richer cards + muted background, C beat split, fade audit, source-card halo verification, B/D/E swap mechanical work, A narrative implementation per this spec).

The D/E swap is fundamental enough that this foundation change DOES touch the title strings in `copy.en.json` (so the new ordering is real from foundation onwards), but the scene-file content swap is owned by `review-2-polish` to keep the work parcelled cleanly.
