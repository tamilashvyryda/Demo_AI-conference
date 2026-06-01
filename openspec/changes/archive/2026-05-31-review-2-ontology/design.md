## Context

The previous round (`world-view-canonical` + `world-view-force-layout`, commits `2c60cf8` + `f9a5ea2`) established that there is ONE canonical world layout consumed by every world-view rendering, that recipes float in the force pass, and that the canonical-set spans every node typed `Recipe / DietaryRule / Source / Step / Ingredient / Equipment`. The user's review-2 feedback identified that this canonical-set is INCOMPLETE for the demo's intended narrative:

1. **External systems (Calendar / Pantry / ShoppingList / Budget) live OUTSIDE the graph.** They render as `ConnectorPanels` chrome around the canvas. The current `domain-model` spec actively forbids them from being graph members (per the "graph SHALL NOT hold copies of operational state owned by external systems" requirement). But for vignette D's "agent uses graph context to act autonomously" story to land, the agent must visibly read these systems FROM THE GRAPH. The fix is not to put COPIES of external state in the graph; the fix is to put NODES REPRESENTING THE SYSTEMS in the graph, connected to the process steps that use them. This mirrors how business-process knowledge-graphs in real RDF deployments represent tools/services as ontology members.

2. **The graph has no representation of "cooking is a process".** Recipes are instances of an implicit `Recipe` concept; there's no explicit class node. Process steps (procure / plan / prep / cook) aren't modelled at all. The demo claims "knowledge graphs model process knowledge" (vignette A's audience promise) but the implementation only shows the LEAVES of process knowledge (individual recipe steps), not the structure (cooking workflow → planning → procurement → preparation → execution).

3. **The reified-substitution capability isn't expressed.** When a dietary rule applies to a recipe with non-conforming ingredients, the substitution itself carries context (which ingredient, which alternative, which rule triggered it). Today this is implicit; `canSubstituteFor` edges exist between ingredient pairs but they don't say "in recipe X, swap A for B because of rule Y". Vignette D-Adapt's mutation story needs this expressiveness.

4. **Vignette A's "graph starts blank" framing implies the agent learns cooking from scratch.** This is false to how LLM agents + KGs actually work — the agent comes with general competence; the KG adds domain specifics. The demo should reflect this by showing the abstract scaffold pre-existing, with vignette A's ingestion attaching specific recipes to it via `isA` edges.

This change adds the ontology layer + the two-phase layout pass that anchors it. The three downstream changes (`review-2-d-adapt`, `review-2-e-automate`, `review-2-polish`) build on it.

## Goals / Non-Goals

**Goals:**

- The canonical world set includes ontology nodes (Process root + ProcessSteps + Classes + Tools + the Substitution type). All canonical nodes have positions in `world.json` from a single force-layout pass.
- The graph holds REPRESENTATIONS of external systems (Tool nodes), NOT copies of their state. A `tool-pantry` node says "the agent talks to the Pantry app via these capabilities"; the actual list of ingredients in the user's pantry stays in the Pantry app.
- Vignette A's opener shows the pre-existing scaffold; subsequent beats attach Recipe + DietaryRule instances via `isA` edges to the existing class nodes.
- The two-phase force-layout produces an organic outer silhouette: scaffold occupies the central region; instance nodes cluster around their connecting scaffold node and spread outward.
- Edge labels render only on A's `world-opener` beat (the scaffold-reveal moment) and fade out on the beat-out transition.
- The Substitution type is DEFINED here (universe.json + types.ts + visual treatment); INSTANCES are added by the downstream `review-2-d-adapt` change.
- The `dietary-partner-vegetarian` instance is added pre-hidden (canonical position, visibility-gated to vignette E per the existing dietary-reveal contract — but with the D/E swap that's now vignette D).

**Non-Goals:**

- Not implementing the D-Adapt mutation narrative (covered by `review-2-d-adapt`).
- Not implementing the E-Automate Tool reveal beat or app-screenshot assets (covered by `review-2-e-automate`).
- Not implementing the D/E content swap (mechanical file rename; covered by `review-2-polish`).
- Not implementing the cross-cutting polish items (B richer cards, C beat split, fade audit; covered by `review-2-polish`).
- Not changing the existing source-centroid override or per-source ingest beats; A's *-extract beats continue to mount recipe instances cumulatively (`review-2-polish` may revise their per-beat visible sets to account for the scaffold).
- Not adding runtime layout code; the two-phase pass is pure build-time per the existing world-view-force-layout contract.

## Decisions

**Ontology vocabulary.**

Five new node types:

| Type | Use | Example instance |
|---|---|---|
| `Process` | Abstract process class. Only TWO instances ever: `proc-home-cooking` (the cooking workflow) and the abstract Process anchor itself. | `domain-process` |
| `ProcessStep` | A step in a high-level process (distinct from recipe-`Step`). | `pstep-procure`, `pstep-plan`, `pstep-prep`, `pstep-cook` |
| `Class` | A class node anchoring instances via `isA`. | `class-recipe`, `class-dietary` |
| `Tool` | An external-system integration point. Holds the agent's "how to talk to this system" knowledge (not the system's data). | `tool-calendar`, `tool-pantry`, `tool-shopping-list`, `tool-budget` (4 tools — no `tool-smart-oven`; preheat-scheduling is a calendar event) |
| `Substitution` | (Type defined here; instances added by `review-2-d-adapt`.) A reified substitution: 4 outbound edges to the recipe / from-ingredient / to-ingredient / triggering dietary rule. | — |

Six new edge predicates:

| Predicate | From → To | Example |
|---|---|---|
| `isA` | Instance → Class, OR Class → Process | `recipe-bolognese isA class-recipe`; `class-recipe isA domain-process` |
| `uses` | ProcessStep → Tool or ProcessStep → Class | `pstep-procure uses tool-pantry` |
| `hasSubstitution` | Recipe → Substitution | `recipe-bolognese hasSubstitution sub-bolognese-meat` |
| `from` | Substitution → Ingredient | `sub-bolognese-meat from ing-beef-mince` |
| `to` | Substitution → Ingredient | `sub-bolognese-meat to ing-lentils` |
| `reason` | Substitution → DietaryRule | `sub-bolognese-meat reason dietary-partner-vegetarian` |

Alternative considered: collapse `from`/`to`/`reason` into a single `relates` predicate with role-tagged edges. Rejected because the predicate-as-label rendering is clearer when each predicate has its own semantic name.

**The recursive `class-recipe isA domain-process` decision.**

Per the grill, this lands the "graphs model processes at multiple levels" point on canvas. Two related edges:

```
proc-home-cooking :isA: domain-process     (cooking is a process)
class-recipe      :isA: domain-process     (recipes are processes too)
```

These render with their predicate label "is a" visible during A's `world-opener` beat (the scaffold-reveal moment). The label vanishes on beat-out. The visual rhyme — same shape on both ends — reinforces the abstraction without further nodes.

Alternative considered: drop the explicit `domain-process` node and just give `proc-home-cooking` + `class-recipe` a shared "Process" visual badge. Rejected because the explicit anchor node makes the `isA` story readable on first viewing.

**Two-phase force-layout.**

The new ontology adds ~13 nodes that benefit from being placed BEFORE the instance graph (they're the anchors). The two-phase strategy in `scripts/layout-world.mjs`:

```
Phase 1: scaffold force-layout
   nodes = [domain-process, proc-home-cooking, pstep-*, class-*, tool-*, dietary-partner-vegetarian]
   edges = scaffold edges among those (isA + hasStep + uses, plus
           dietary-partner-vegetarian isA class-dietary)
   run d3-force per existing settings (link distance, charge, bbox collide, centre gravity)
   settle (300 iterations)

Phase 2: scaffold-locked + instances
   for every scaffold node: set fx = x, fy = y (immobile)
   add instance nodes (Recipes / Steps / Ingredients / Equipment / Sources)
   add all instance-side edges (isA from recipe to class-recipe; existing
       hasStep / usesIngredient / usesEquipment / extractedFrom; canSubstituteFor)
   run d3-force per existing settings (800 iterations)

Phase 3: post-pass jitter resolver (unchanged from world-view-force-layout)
```

The post-pass treats scaffold nodes as pinned (already supported via the existing fx/fy logic). Instance-pair overlaps resolve normally; scaffold-instance overlaps move only the instance.

Alternative considered: single force-layout pass with all nodes + edges. Rejected because (a) the scaffold benefits from settling with only its own edges (the instance graph drags scaffold nodes around if mixed), and (b) the user's request was specifically "force-layout the base ontology first, freeze, then force-layout the rest".

**Vignette A's opener with scaffold visible.**

A's current opener is a blank canvas (visibleNodes: empty array). The new opener:

- `worldView: true` (so canonical-rendering applies — positions from world.json)
- `visibleNodes`: just the scaffold subset (domain-process, proc-home-cooking, 4 ProcessSteps, 2 Class nodes — NOT Tools, NOT instances, NOT scaffold-dietary-partner-vegetarian which stays hidden until D-Adapt)
- `visiblePredicates`: just `isA`, `hasStep`, `uses` (the scaffold edges)
- `showEdgeLabels: true` (NEW per-beat flag; only this beat sets it)
- camera: framed on the scaffold cluster

Then per-source ingest beats (`malzer-show` / `malzer-extract` etc.) work as today, with one key change: the `isA` edge from the newly-revealed recipe to `class-recipe` joins the visible-edge set automatically.

A's `finalise` beat is mostly unchanged — it still shows the full canonical world (instances + scaffold), minus dietary instances (per the existing canonical-world rule).

Alternative considered: open on a blank canvas, scaffold materialises mid-A. Rejected per the grill — the scaffold-already-visible framing is the desired narrative.

**Tools hidden in A (deferred to E-Automate).**

The 4 Tool nodes are part of the scaffold AND have canonical positions BUT are visually hidden during vignette A (and B and C and D). They reveal during E-Automate's opener (the "Connect to my favourite apps" beat). Implementation: same pattern as DietaryRule visibility — the renderer reads a `toolsVisible` gate (default false; true in vignette E from the moment of leg2-in to E).

Concretely: `useSceneState` exposes `toolsOpacityTarget` analogous to `dietaryOpacityTarget`. Canvas wraps Tool node groups in `motion.g` with `animate={{ opacity: toolsOpacityTarget }}`.

The `:uses:` edges from ProcessSteps to Tools also fade with the tools (their endpoints would render orphaned otherwise).

**Edge labels: rendering + fade.**

When `beat.showEdgeLabels === true`, each visible edge renders a small mono-font label at its midpoint:

```svg
<text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 4} text-anchor="middle" class="edge-label mono">
  {predicateLabel(edge.predicate)}
</text>
```

Predicate labels: `isA` → "is a", `hasStep` → "has step", `uses` → "uses", `usesIngredient` → "uses", `usesEquipment` → "uses", `extractedFrom` → "from", `canSubstituteFor` → "substitutes", `governedBy` → "governed by", `hasSubstitution` → "swap", `from` → "from", `to` → "to", `reason` → "because".

Label opacity is `1` when `beat.showEdgeLabels` is true; transitions to `0` over 600ms when the beat changes to one where it's not set. Once faded, labels stay hidden for the rest of the session (until a beat re-asserts `showEdgeLabels: true`, which only A's `world-opener` does).

Alternative considered: always show labels at high zoom, hide at low zoom. Rejected — adds runtime camera-state coupling for a one-time intro moment.

**The `dietary-partner-vegetarian` pre-placed-but-hidden pattern.**

Per the user's grill: D-Adapt introduces `dietary-partner-vegetarian` as a new instance. For deterministic layout, the instance + its `isA class-dietary` edge must be in `world.json` from the foundation. Visibility is gated at runtime: the renderer hides dietary instances except during E (now D after swap) per the existing dietary-reveal rule.

This means `dietary-partner-vegetarian` is in the universe.json the moment this change lands, has a canonical world position, but renders at opacity 0 throughout A/B/C until D-Adapt's `classified` beat reveals it.

Alternative considered: D-Adapt computes the position at runtime when the instance gets added. Rejected per the existing no-runtime-layout contract.

**Removing the 4 existing dietary rules.**

`dietary-vegetarian`, `dietary-vegan`, `dietary-gluten-free`, `dietary-peanut-allergy` go away — they're not referenced under the new model. The dietary rule the demo introduces is `dietary-partner-vegetarian` (added pre-hidden); D-Adapt's narrative is "the first time the user introduces a dietary rule".

This is a small universe.json shrink (4 nodes, ~5 edges) + cleanup of scene files that listed those dietary nodes in their `visibleNodes` (mostly already irrelevant since canonical-world rules override the visibleNodes for worldView beats).

`source-dietary` is also removed (the dietary-guide source was paired with the dietary rules being ingested in vignette A; with dietary instances dropped, the source has no use). The asset file (`src/assets/generated/dietary-guide.png`) can stay on disk; the import in `SourceCard.tsx` can be removed.

Alternative considered: keep the 4 dietary rules as pre-existing class instances; D-Adapt adds a fifth (`partner-vegetarian`) on top. Rejected per the user's explicit "skip existing dietary".

**Visual treatments for new node types.**

| Type | Shape | Color | Size hint |
|---|---|---|---|
| `Process` | Outlined rounded rectangle, double border | Neutral text on bg-3 with accent-2 border | 200 × 56 (same as Recipe) |
| `ProcessStep` | Filled rounded rectangle | accent-2 background with bg-3 text | 160 × 44 |
| `Class` | Outlined rounded rectangle, dashed border | Neutral text on bg-3 with edge-default dashed border | 140 × 40 |
| `Tool` | Card-with-icon-corner silhouette (rectangle with a clipped top-right notch) | accent-4 background | 140 × 56 |
| `Substitution` | Rounded chip with a small swap-arrow visual | accent-1 background (warm — matches substitute edge color) | 120 × 32 |

These dimensions live in `BBOX` (layout-world.mjs), `NATURAL_BBOX` (layout-scenes.mjs), and `CANONICAL_BBOX` (loaders.ts). The visual treatments live in `src/styles/app.css` + `src/styles/tokens.css`.

Alternative considered: use existing shapes (rectangle for Recipe; pill for Ingredient) and just colour-code by type. Rejected because the audience cannot distinguish abstraction levels (instance vs class vs process) without distinct shapes.

## Risks / Trade-offs

[**Adding 13 new nodes increases canvas density. The world view goes from 102 canonical nodes to 115.**] → mitigation: scaffold nodes cluster centrally per the two-phase layout; instances spread outward. Outer silhouette gets MORE organic, not less, because instances are no longer competing with each other for centre gravity (the scaffold owns the centre). Net density up by ~13% which is well within projection-scale tolerance per "Can be crowded, that's fine".

[**Two-phase layout may produce visibly different positions for existing nodes vs the single-phase pass.**] → mitigation: by intent. The user wants a more organic outer silhouette; the two-phase pass is the mechanism. `world.json` is regenerated; that's expected. Scene-specific overrides may need adjustment (e.g. scene-b's ingredient overrides for ask-clicked) — handled in `review-2-polish`.

[**The `isA class-recipe` edges for all 8 recipes add 8 edges to the world view. Plus class-dietary edges. Plus uses-edges from process steps. Total new world-view edges: ~30.**] → mitigation: the layout-lint worldView exemption already handles dense edge counts. Visually the scaffold's hub-and-spoke shape (class-recipe at centre, 8 isA edges fanning to recipes) is READABLE as a class-instance relationship.

[**Removing 4 existing dietary nodes from universe.json breaks any code/scene that hardcodes their ids.**] → mitigation: grep `dietary-vegetarian|dietary-vegan|dietary-gluten-free|dietary-peanut-allergy` across `src/` and `openspec/`; the references are mostly in scene visibility lists (now overridden by canonical-world rules) and in copy keys (mostly unreferenced in the redesigned vignettes). One-time cleanup as part of this change's tasks.

[**`source-dietary` removal also removes the dietary-guide source-card from A's narrative.**] → mitigation: A's narrative is being revised by `review-2-polish` anyway (per the new graph-not-blank opener). The dietary-guide source was already not great fit (no extraction pairing in the new ingest model). One less source-card to ingest.

[**Tool visibility gate adds runtime complexity (analogous to dietary opacity gate).**] → mitigation: reuse the dietary-gate pattern verbatim — `toolsOpacityTarget` mirrors `dietaryOpacityTarget`; Canvas wraps Tool node groups in `motion.g` with animated opacity; `useSceneState` computes the target. Same shape, different gate.

[**Edge labels add SVG `<text>` elements per visible edge (~30 in A's opener), which may impact text-rendering performance.**] → mitigation: labels render only on a single beat (A's opener). Subsequent beats render zero labels. ~30 text nodes at 60 fps is negligible on modern browsers.

[**Scene files (especially scene-a.json) may need significant restructuring.**] → mitigation: `review-2-polish` owns the scene-file restructure work; this change defines the spec but leaves the actual scene-* JSON edits to the polish change. The foundation only requires that the OPENING beat structure is documented.
