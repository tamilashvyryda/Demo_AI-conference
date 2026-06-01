## Context

Catch-all change covering items not owned by the foundation or the two vignette-redesign branches. Each section here is small to medium in isolation; combined they're the "polish + mechanical" pass that completes the review-2 round.

## Goals / Non-Goals

**Goals:**
- D/E swap mechanically complete (file contents, copy keys, sidebar order all consistent).
- Vignette A's opener implementation in scene-a.json matches the foundation spec.
- Vignette B reads as a populated, contextual subgraph rather than a sparse 5-node skeleton.
- Vignette C's first beat zooms-only; rearrangement happens in beat 2.
- Fade transitions never snap.
- Source-card halo visible (verify; fix if needed).
- Retroactive spec coverage for the shipped quick-fixes in commit `c7a8941`.

**Non-Goals:**
- Not adding new node types (foundation owns).
- Not implementing the D-Adapt or E-Automate beat content (those branches own).
- Not changing the canonical layout (foundation + force-layout already lands the organic shape).

## Decisions

**Vignette B recipe set change.** Pasta-fennel (uses fennel directly) + bolognese (celery → fennel substitution per existing canSubstituteFor edge) + caponata (celery → fennel substitution). Tomatensuppe dropped (no actual fennel/celery edge in universe). This matches the user's "review the available recipes — bolognese should be in there, but maybe there are more logical options for the other two".

**Vignette B suggestion-card content.** Each card carries:
- Recipe name as title (existing)
- Imperative action line BELOW the title in same-or-near font size (NEW; absorbs the hint-text from the existing right-rail copy):
  - pasta-fennel: "Cook pasta with fennel sauce"
  - bolognese: "Cook bolognese — swap celery for fennel in soffritto"
  - caponata: "Cook caponata — swap celery for fennel"
- No separate hint text below

Visual: all card text projection-readable (~18-20px); titles + action lines consistent typographic hierarchy.

**Vignette B muted background.** The 5 focal nodes (3 recipes + ing-fennel + ing-celery) render at full opacity. All OTHER canonical nodes render with `is-dimmed` class (grayscale 0.85 + opacity 0.3 per existing CSS). The substitution edge between fennel and celery + the usesIngredient edges from each recipe to fennel/celery render at full opacity. The background graph is visibly THERE but visually quieted.

**Vignette C — move morph timing, keep beat count.**

Current C scene-c.json has 4 beats: world-opener, process-original, process-optimised, impact. The fix is to MOVE the morph-to-timeline timing from beat 1 (currently happens during world-opener's zoom) to beat 2 (process-original). Beat count stays at 4:
- Beat 1 — `world-opener` (REVISED): camera zooms from world view to bolognese cluster; nodes stay at canonical positions; bolognese + its 7 steps + ingredients + equipment highlight via focalCluster. CRUCIALLY: nodes do NOT rearrange to timeline in this beat.
- Beat 2 — `process-original` (REVISED): now owns the rearrangement. Nodes transition from canonical positions to timeline layout. Equipment chips appear. Non-bolognese canonical nodes fade out.
- Beat 3 — `process-optimised` (existing content): equipment substitution + parallelisation moves. CRITICAL: equipment from beat 2 stays visible (dimmed) when substituted; the substitute equipment renders alongside.
- Beat 4 — `impact` (existing content): split-screen comparison.

So 4 beats total, unchanged count, with the morph happening one beat later.

**Equipment persistence in C beat 3.** Currently `process-optimised`'s `stepOverrides` replaces equipment via `equipment: 'eq-pressure'`. The renderer's chipInstances filter currently drops the ORIGINAL equipment chip and only shows the substitute. Change: render BOTH (original dimmed, substitute highlighted) so the audience sees the swap rather than the replacement.

**Fade transition audit.** Check each hide site:
- AnimatePresence on `<NodeView>` map in Canvas.tsx — already animates `exit={{ opacity: 0 }}` (verify duration ~400ms)
- AnimatePresence on `<motion.line>` in Edges.tsx — already animates exit (verify duration)
- `is-dimmed` class CSS — verify `transition: opacity 0.4s, filter 0.4s` on `.node-group`

For items found missing the fade: add it.

**Source-card halo verification.**

Current implementation: `src/components/Canvas/SourceCard.tsx` uses `className="source-card-image"`, and the CSS has `filter: var(--source-card-shadow)` with token `drop-shadow(0 8px 32px rgba(0, 0, 0, 0.45))`. CSS filter on SVG `<image>` SHOULD work in modern browsers but has known quirks.

Verification step: load the demo, inspect the rendered `<image>` element in devtools, confirm `filter` is applied AND the shadow renders. If shadow is missing, switch to SVG `<filter>` element with `<feDropShadow>` and apply via the `filter="url(#source-shadow)"` attribute on the image. The vignette-a-extract change explicitly mentioned using `feDropShadow`; the current implementation may have drifted to CSS-filter which doesn't render reliably.

**Retroactive coverage for shipped quick-fixes.**

Commit `c7a8941` shipped these without spec coverage:
1. CTA shortened from "Continue to <next>" to "Continue"
2. PromptBar leading chevron + persistent blinking caret
3. hasStep edge color changed to default-edge (was process-blue)
4. scene-b ask-clicked: recipe overrides removed; ing-fennel/celery overrides added

Each gets a scenario in this change's demo-experience or visual-system delta so the canonical spec ends up consistent.

## Risks / Trade-offs

[**Vignette B going from 3-recipe to 3-recipe set (just swapping tomatensuppe for caponata) but with richer cards may visually feel like a smaller change than the user wants.**] → mitigation: muted-background is the big visual change; the card content + recipe-set swap is the narrative fix. Combined they significantly improve B's read.

[**C beat split adds one more beat; total scene-c beats go from 4 to 5. May affect pacing.**] → mitigation: each beat is presenter-advanced, so pacing is in the presenter's hands; the audience benefits from seeing the zoom and the rearrangement as separate moves.

[**Fade audit may turn up multiple places needing fixes.**] → mitigation: bound the scope to the existing components; if fade is missing somewhere significant, add a single CSS rule with transition; don't open a refactor.

[**Source-card halo fix may require switching from CSS filter to SVG `<filter>` element — adds defs block to Canvas.**] → mitigation: well-understood; vignette-a-extract's task list called it out. Pattern is straightforward.

[**The D/E swap touches many files; high risk of leaving stale references.**] → mitigation: grep for `d.cta`, `d.dockHeader`, `e.cta`, etc. after the swap; replace systematically. Add a post-swap check that no `d.*` key references E content or vice versa.
