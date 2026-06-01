## Why

A live, click-driven demo for a 20-minute conference masterclass on knowledge graphs needs to land five audience takeaways in five minutes, on a 1920×1080 projector, in front of a tiring end-of-day exec audience. The earlier HR-domain build did not carry the optimisation and automation beats convincingly, and its renderer defaults read as a process-mining tool. This change pivots the demo to a cooking/recipes domain that carries all five beats, and rebuilds the implementation around scenes-as-data so layout failures (overlapping nodes, edge haystacks, off-canvas drift) become compile-time errors, not stage-time disasters. Single source of truth across visuals, copy, scenes and graph data is a load-bearing architectural commitment, not a nice-to-have.

## What Changes

- **Domain**: cooking/recipes replaces the HR scenario. Vignettes A–E re-themed onto the new domain.
- **Vignette content locked**: A ingests heterogeneous home-cook source docs; B is a wilting-fennel query (one-swap-away punchline); C compresses a recipe under a time constraint; D autonomously plans a week of dinners and places a grocery order; E absorbs a partner-turned-vegetarian rule and composes variants.
- **Domain model formalised**: explicit ontology with Recipe / Step / Ingredient / Equipment / DietaryRule / Source nodes; canSubstituteFor edges carry "one swap" knowledge; Calendar / Pantry / ShoppingList / Budget are *connectors* to external systems of record, not in-graph state copies.
- **Scenes-as-data architecture**: node positions are committed JSON, never computed at runtime. Compile-time d3-force pass produces the world view's positions; per-scene layouts override locally. A pre-flight lint fails the build on overlap, edge clearance, or out-of-viewport violations.
- **Smooth scene transitions**: edges fade out → nodes interpolate to new positions + camera viewBox interpolates → new edges fade in. No path interpolation needed.
- **Visual direction resolved**: product-app chrome (sidebar / topbar / dock) with bespoke SVG canvas. Sans-serif only (Roboto + Roboto Mono). Process composition pattern (lanes + time-axis hairline + big Roboto numerals + mono ticks + parallelise/skip/substitute marks) renders for C and D.
- **Global theme switch**: a single `data-theme="light|dark"` attribute on the root flips chrome and canvas together. No per-scene theme divergence.
- **Configuration surfaces**: four files = four edit surfaces = four audiences. Tokens (visuals), copy (every string), scenes (positions + visibility per beat), universe (graph data). Four CI lint rules enforce single source of truth: no string literals in TSX, no hex literals outside tokens, no inline positions, no graph data literals.
- **Modes reframed**: `?mode=stage|capture|dev` URL parameter. `stage` for the live presenter, `capture` for screenshots and embedded clips (sidebar hidden, keyboard-driven), `dev` for build-time debug overlays. Auto-MP4 deferred.
- **Visual assets**: source documents and recipe-card hero images generated via image-gen (OpenAI gpt-image-2). No fixed time budget — quality-driven.
- **Anonymisation section dropped**: cooking domain has no client-confidentiality concern.

## Capabilities

### New Capabilities

- `demo-experience`: the five-vignette stage demo as the audience experiences it — promises, beats, narration cues, scene rhythm.
- `domain-model`: the cooking ontology — node types, edge types, and what the ontology is deliberately doing (including systems-of-record boundary).
- `visual-system`: product-app chrome + bespoke SVG canvas + sans-serif typography + process composition pattern + global theme switch + visual-asset pipeline.
- `layout-discipline`: scenes-as-data + compile-time world layout + pre-flight lint + smooth scene transitions + dev-mode scene picker.
- `configuration-surfaces`: tokens / copy / scenes / universe as four orthogonal edit surfaces + four single-source-of-truth lint rules.

### Modified Capabilities

None. This is the initial spec.

## Impact

- New branch `v2` is the canonical implementation track. `main` stays as the fallback / historical reference.
- Replaces the existing React + Cytoscape implementation entirely. The runtime bundle gains a bespoke SVG canvas + Framer Motion animation engine; loses Cytoscape.
- New build-time dependencies: `d3-force` (offline layout script only), `d3-random` (deterministic seed).
- New runtime dependencies: `framer-motion`, image-gen via OpenAI API (offline asset pipeline only — no runtime LLM calls).
- Build pipeline gains two pre-build steps: `scripts/layout-world.mjs` (world layout) and `scripts/layout-lint.mjs` (pre-flight lint). CI invokes both.
- The deck team's slide 2 must visually match vignette A's cold-open frame. Joint coordination point; not a code task.
