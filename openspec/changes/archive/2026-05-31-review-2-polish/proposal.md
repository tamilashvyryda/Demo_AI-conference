## Why

The review-2 pass surfaced a constellation of smaller items that don't belong in the foundation or the D/E redesign changes. Several are visual-polish (B's suggestion cards, C's beat split, fade transitions, source-card halo verification). Several are mechanical (the D/E content swap — file moves + copy renames). Several are cross-cutting fixes that already landed in commit `c7a8941` (Continue button text, prompt-bar chevron + caret, hasStep edge color, B's recipe-position overrides removed); those need retroactive spec coverage so the canonical spec is consistent.

This change is the catch-all branch (γ in the parallelization plan) covering everything not owned by foundation / D-Adapt / E-Automate.

## What Changes

### D / E mapping — title strings + copy-key migration only (no file swap)

The demo's final mapping is A=Ingest, B=Reason, C=Optimise, D=Adapt, E=Automate. The actual scene-file content writes are owned by the D-Adapt + E-Automate branches — each writes its NEW content directly into the target file (`scene-d.json` for Adapt; `scene-e.json` for Automate), overwriting whatever's there. So there's no file-content "swap" needed.

This change handles:
- `src/content/copy.en.json` `vignettes.d.title` → "D — Adapt"; `vignettes.e.title` → "E — Automate"
- Copy-key migrations: the old Automate dock copy (e.g. `d.outputs.weekPlanHeader`, `d.agent.step1`, `d.connectors.calendar`) migrates to `e.*` keys so E-Automate's scene can reference them. Old Adapt copy (`e.review.*`, etc.) migrates to `d.*` or is dropped if D-Adapt's new narrative doesn't reuse it.
- Sidebar order verification: `Sidebar.tsx` reads from the `scenes` array in `loaders.ts` which is alphabetical by file. Order A→B→C→D→E is preserved automatically.

The migration is small (one title + a handful of key renames). The branches are independent: foundation lands first; D-Adapt / E-Automate / polish then run in any order.

### Vignette A's scaffold-opener implementation

Per `review-2-ontology`'s spec, A's opener now shows the scaffold + edge labels. This change implements the scene-a.json changes + voice-over narration copy. (The TYPE definitions, ontology nodes, and edge-label rendering infrastructure are owned by foundation; this change just wires up A's specific scene + copy.)

### Vignette B redesign — muted background + richer cards

Per the grill answers:
- Background: keep all canonical non-focal nodes visible but apply the existing `is-dimmed` class (grayscale + 0.3 opacity) instead of fading them out entirely
- Suggestion cards: redesigned to absorb the hint text. Each card carries (a) the recipe name as title; (b) an imperative action line ("Cook pasta with fennel sauce", "Cook bolognese — swap celery for fennel in soffritto", "Cook caponata — swap celery for fennel"); (c) larger font that reads from the back of a projection room
- Recipe set: pasta-fennel (direct), bolognese (substitute), caponata (substitute) — the 3 recipes that actually use fennel or celery per the universe (replaces tomatensuppe which doesn't use either)

### Vignette C beat split

Per the grill, the current beat 1 conflates "zoom in" and "rearrange nodes to timeline". Split into:
- New beat 1 (`zoom-to-bolognese`): camera zooms from world view to the bolognese cluster; nodes stay at canonical positions; bolognese's structural neighbours (steps, ingredients, equipment) highlight; non-bolognese nodes get `is-dimmed`
- New beat 2 (`process-original`): nodes rearrange to the timeline (existing process layout); equipment chips appear
- Subsequent beats (`process-optimised`, `impact`) unchanged from current behaviour
- BUT: beat 3 (`process-optimised` in new numbering) must continue to show the equipment nodes from beat 2 — don't suddenly disappear them. Currently the equipment is replaced by the substituted equipment via stepOverrides; both should remain visible (the original equipment dimmed, the substitute highlighted).

### Fade transition audit

Per the user feedback: when nodes/edges hide for focus, they should fade gradually, not snap. Audit the current AnimatePresence + opacity transitions; ensure every hide-transition uses a fade (~400ms), not a snap.

Specifically:
- Per-beat visible-node-id changes: AnimatePresence handles fade-in / fade-out (already in place — verify)
- Per-beat dim-vs-undim (focal-cluster change): the `is-dimmed` class should transition opacity smoothly (verify CSS has `transition: opacity 0.4s`)
- Edges: fade-in/out via AnimatePresence on `<motion.line>` (verify)

### Source-card halo verification

The source-card halo / drop-shadow was specced in `vignette-a-extract` but the user noted it's not visually landing. Verify the CSS `filter: var(--source-card-shadow)` actually applies in the rendered SVG. If not (possible browser quirk with SVG image filter), fix via SVG `<filter>` element instead.

### Recipe set adjustment for vignette B

Per grill: tomatensuppe doesn't actually use fennel or celery; pivot to caponata which does use celery. Updates `scene-b.json` visible set and `b.answers.*` copy keys.

### Retroactive spec coverage for landed quick fixes

Commit `c7a8941` shipped: shortened Continue button text; prompt-bar chevron + persistent caret; hasStep edge color to default; B recipe-position overrides removed + ing-fennel/celery overrides added. These currently lack spec coverage in canonical specs. This change folds them into the demo-experience + visual-system canonical-spec deltas so the archive pass results in consistent canonical specs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `demo-experience` — D/E swap mechanics; B richer cards + recipe set change; C beat split; retroactive coverage of Continue text + prompt-bar chevron + caret.
- `visual-system` — fade-transition rules; source-card halo verification; B suggestion-card visual treatment.

## Impact

- `src/scenes/scene-d.json` — NOT touched by this change (D-Adapt branch writes its new content directly into scene-d.json)
- `src/scenes/scene-e.json` — NOT touched by this change (E-Automate branch writes its new content directly into scene-e.json)
- `src/content/copy.en.json` — vignette title + key migration; B suggestion-card copy revision; A scaffold-opener narration + CTA copy
- `src/scenes/scene-a.json` — scaffold-opener beat per foundation spec
- `src/scenes/scene-b.json` — recipe set change (tomatensuppe → caponata); suggestion-card content reshape; no removal of recipe-position overrides (those already landed in c7a8941)
- `src/scenes/scene-c.json` — beat split (1 → 2 beats; later beats renumbered)
- `src/components/Canvas/SuggestionCard.tsx` (or wherever B's cards render) — visual redesign with bigger fonts + action-line absorption
- `src/styles/app.css` — verify fade transitions; bigger card fonts; source-card halo (potentially via SVG `<filter>`)
- `src/components/Canvas/SourceCard.tsx` — verify halo applies, fallback to SVG filter if CSS filter is broken
- `src/components/Canvas/Canvas.tsx` — render mute (`is-dimmed` on non-focal canonical nodes) rather than hiding when in B's subgraph beat

## Preserves

- Everything from the foundation + D-Adapt + E-Automate; this change runs in parallel after foundation lands and does not contradict the other two branches.
- The cross-cutting fixes already shipped in `c7a8941` stay in place; this change documents them in spec.
