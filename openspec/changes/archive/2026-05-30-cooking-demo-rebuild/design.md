## Context

A 20-minute conference masterclass slot. Five short interactive vignettes drive one story: a knowledge graph captures *structure*, *reasoning*, and *life* of a real domain in ways RAG-on-PDFs cannot. The presenter drives the demo live on stage; an engineer is available for keyboard backup. Audience is ~240 mixed-technical C-level execs at the end of Day 1. Output is a single self-contained HTML file embedded in (or linked from) a slide deck.

Two earlier implementation attempts informed this rebuild:

1. A React + Cytoscape build for an HR-domain demo. Layout was decent but the Cytoscape default render vocabulary (rounded rects + grey curved arrows + per-type shape lexicon) reads as BPMN / process-mining tooling — the exact "is this just Celonis?" reading we want to avoid.
2. Static HTML mockups across multiple visual directions (product chrome, hybrid, editorial). The mockups surfaced a layout-quality problem with hand-placed nodes (overlaps, edge haystacks) and an edge-contrast problem (dark-on-dark with thin grey edges loses to projector compression).

The resolved direction is a product-app chrome with a bespoke SVG canvas, sans-serif typography (Roboto + Roboto Mono — no serifs, which lose stroke detail on projectors at distance), with a process composition pattern (lanes + time axis + big numerals + restrained marks) used for the C and D process beats. Theme is a global switch (`data-theme="light|dark"` on the root) — no per-scene divergence.

## Goals / Non-Goals

**Goals:**

- Five-minute live demo on a 1920×1080 projector to a 240-seat room. Legible from row 30.
- Click-driven only. No timed auto-advance. Every state change is the consequence of a presenter click on something visible in the product (button, node, notification, CTA card).
- One canvas dataset feeds every vignette. Switching vignettes never re-mounts the canvas; the audience perceives one app.
- Single source of truth: four files, four audiences, no overlap. Tokens (visuals), copy (every visible string), scenes (positions + visibility per beat), universe (graph data). Enforced at CI by four lint rules.
- Global theme switch. One root attribute flips chrome + canvas together. Same `tokens.css` vocabulary, two value blocks.
- Layout failures impossible by construction. Positions are committed data; a pre-flight lint catches overlaps, edge clearance violations and out-of-viewport drift before the build completes.
- Smooth, choreographed scene transitions. Edges fade out, nodes interpolate, camera zooms, new edges fade in.
- Tamila-style designer can change palette / typography / spacing without touching React or TypeScript.
- Builds to a single self-contained HTML file deployable on any static host or via `file://`.

**Non-Goals:**

- Real LLM calls in the demo, even for flavour.
- Real database, schema editor, ontology browser, SPARQL playground.
- Login, multi-user state, authentication.
- Drag-to-edit graph editing.
- Multi-language UI.
- Mobile or responsive layouts. Stage projector only.
- More than ~25 nodes in any focused-subgraph beat (the world-view zoom-out between scenes is allowed to display the full graph).
- Auto-MP4 capture / autoplay (deferred — earlier implementation was unreliable).
- Per-scene theme divergence — chrome and canvas always share the same theme.
- Real external API calls (calendar, grocery, oven). Side effects in vignette D are dramatised in-app.

## Decisions

**Bespoke SVG canvas + Framer Motion, not React Flow or Cytoscape.**
Cytoscape's default vocabulary is the BPMN vocabulary we are trying to escape; replacing it requires fighting the renderer. React Flow can carry custom nodes via JSX but its API expects to manage positions and edge updates — the scenes-as-data pattern below works against the grain. Custom SVG: positions in, SVG out, complete control. Framer Motion plays natively with SVG `<g>` elements. Alternatives considered: Sigma / Cosmograph / Reagraph (WebGL — overkill for ~25 nodes, particle aesthetic, no CSS-driven theme), yFiles (commercial, ~600KB, still requires visual work).

**Scenes-as-data, not runtime layout.**
Each scene's node positions are committed JSON, never computed at runtime. The renderer reads positions and draws — it does not solve, iterate or settle. This eliminates a whole class of "looked fine on my machine" layout failures. The world view's organic positions come from one offline d3-force pass (`scripts/layout-world.mjs`, deterministic via fixed seed + pinned anchors). Per-scene zoom-in views inherit world positions or override locally. Alternative considered: live d3-force at runtime — rejected because it makes the audience-facing layout non-deterministic and bug-finding becomes "let me reproduce that one frame".

**Three layout kinds: `organic`, `process`, `radial`.**
Each scene declares its layout kind. `organic` reads `{x, y}` from world.json or scene overrides. `process` computes `{x, y}` deterministically from `{lane, tStart, duration}` — overlap mathematically impossible. `radial` places satellites at fixed angles around an anchor. The renderer dispatches on `kind`. New kinds added by writing one function.

**Four single-source-of-truth lint rules.**
Discipline becomes a build property, not a habit:
- No string literals in JSX/TSX nodes (must come from copy.en.json via a key).
- No hex colour literals outside `tokens.css` / `tokens.light.css`.
- No inline node positions in TSX (must come from `src/scenes/*.json` or `src/scenes/world.json`).
- No graph data literals in TSX (must come from `src/data/universe.json`).
Violation fails CI. Alternative considered: rely on convention and code review — rejected because the project ships in days and the surface is wide.

**Smooth transitions in four phases: hide edges → move nodes + zoom → show edges.**
Hiding edges before nodes move solves the path-interpolation problem (Framer Motion can interpolate `d` only when paths share command structure; ours don't always). Nodes interpolate via `motion.g` `animate={{ x, y }}`. Camera interpolates `viewBox` as a string. Edges reappear at their final geometry on the new layout. Shared easing: `cubic-bezier(0.4, 0, 0.2, 1)`. Total ~800ms per transition.

**Sans-serif only (Roboto + Roboto Mono).**
Serif details (the thin horizontal strokes themselves) lose to projector compression at distance. Body and node labels use Roboto. Systemic content (time-axis ticks, source IDs, beat counters, debug overlays) uses Roboto Mono. The "editorial" feel that the D5 mockup carried is delivered through composition (process layout with big numerals, time-axis hairline, restrained marks) and typographic hierarchy (size, weight, colour), not through font family.

**Global theme switch, not per-scene.**
A single `data-theme="light"` attribute on the root element flips every CSS custom property to its light-mode value. Same `tokens.css` vocabulary, two value blocks. No per-scene canvas-theme overrides — that would risk a chrome-continuity break that reads as "different apps for different scenes". Default theme will be A/B tested separately at the global level.

**Provenance as a per-node icon, always visible.**
A small "source" affordance in each node's top-right corner. Always visible, always clickable, opens the node's source list. Hover-only or toggle-only patterns are weaker at projection distance (the audience can't see hover state). Provisional on the final renderer's affordances.

**`?mode=stage|capture|dev` not `?recording=1`.**
Three modes are cleaner than a Boolean. `stage` is the presenter-driven default. `capture` hides the workspaces sidebar, looks like a consistent product, advances via keyboard shortcuts — used for screenshots, embedded clips and headless PNG capture. `dev` adds the beat counter and debug overlays.

**Visual assets via image-gen, no time budget.**
Source documents (vignette A), recipe-card hero images, the dietary-guide PDF — all generated via OpenAI `gpt-image-2` (key already configured at the project root). Style steered via prompt. Earlier time-budget estimates were vibes, not measurements; quality-driven instead.

## Risks / Trade-offs

[**Bespoke SVG means hand-rolling pan, zoom and auto-fit**] → React Flow gives these free; we trade ~half a day of plumbing for total visual control. At 25 nodes this is tractable.

[**Two coherent value blocks in `tokens.css` (dark + light) need joint design**] → Mitigation: the global theme switch forces the designer to consider both modes from day one; the in-browser theme toggle button in dev mode catches misalignment instantly.

[**`canvasTheme` divergence between chrome and canvas is tempting and explicitly out**] → Mitigation: spec is strict, lint catches divergence (no per-scene theme overrides allowed in scene files).

[**Animations stress the main thread at 25+30 simultaneously animated SVG elements**] → Observed acceptable on a tired stage laptop; if it tips at the dress rehearsal, drop edge-during-transition animations entirely (already planned anyway) and reduce per-node `motion.g` to a single transform property.

[**Stage projector room is dim; dark default may still lose foreground contrast**] → Mitigation: edges raised to a minimum projection-safe contrast (≥ `#7B8696` against `#0F1419`); contrast lint as part of the pre-flight script.

[**The deck team's slide 2 may diverge from vignette A's cold-open**] → Mitigation: joint sign-off documented as a coordination note; not a code path.

[**Image-gen produces accidental real brand names or recognisable faces**] → Mitigation: regenerate; not a legal anonymisation concern in the cooking domain but an audience-credibility hygiene matter.

## Migration Plan

This is a clean rebuild on the `v2` branch. `main` is preserved as a fallback that is known-to-render (even if visually off-brief). If the v2 build is not stage-ready by Monday June 1 dress rehearsal, fall back to `main` for the live demo.

No rollback needed for the spec itself — it's the initial spec.

## Open Questions

1. **Vignette A's starter graph**: the specific four-to-five recipes, shared ingredients, equipment and source documents. Must match the closing frame of the deck's slide 2.
2. **Default theme for stage**: dark or light. To be A/B'd in the browser with both themes loaded before lockup.
3. **D's external panels — visual treatment**: generic system icons (chosen) — confirm icon family at asset-generation time.
4. **Asset generation prompts**: per-source-doc prompts for the image-gen pipeline (mum's recipe card, blog screenshot, magazine spread, tinned-food label, allergen guide).
