## 1. Scene-B collapse

- [x] 1.1 In `src/scenes/scene-b.json`: delete the `after-typing` beat; move its `ctaKey: "b.cta.ask"` onto the `world-opener` beat
- [x] 1.2 Confirm beats go: `world-opener` (typing + ctaKey) → `ask-clicked` (dock fills)

## 2. Scene-C audit + collapse

- [x] 2.1 In `src/scenes/scene-c.json`: delete the `after-typing` beat; move its `ctaKey: "c.cta.suggestChanges"` onto `world-opener`
- [x] 2.2 Verify `process-laid` (CTA = `c.cta.showImpact`) → `impact-asked` (second prompt typing) → `impact-shown` (dual labels) flow remains intact OR consider merging `impact-asked` + `impact-shown` if the second-prompt-typing should pair with the dual-label reveal
- [x] 2.3 If merging impact-asked + impact-shown: the merged beat carries the second promptKey AND the dual-label render; the CTA from `impact-asked` is dropped because the typing completes → dual labels render automatically. **Decide per visual review**. — Decision: **kept separate**. Scope guardrail explicitly forbade touching `process-laid` / `impact-asked` / `impact-shown` because a parallel C-fixes-3 agent is editing that part of the file. Only the opener pair was collapsed.

## 3. Scene-D audit + collapse

- [x] 3.1 In `src/scenes/scene-d.json`: delete `after-typing`; move its `ctaKey: "d.cta.planWeek"` onto `world-opener`
- [x] 3.2 Verify subsequent `agent-running` + `outputs` beats are unchanged

## 4. Scene-E audit + collapse

- [x] 4.1 In `src/scenes/scene-e.json`: confirm current beat structure (after the earlier rename, the post-typing beat may be named `after-typing` or `review`); merge into `world-opener` carrying `e.review.applyCta` (or whatever the current ctaKey is). The `after-typing` beat's `dockKeys` (review.header / ruleLine / scope) also moved onto the merged opener.
- [x] 4.2 Verify the post-merge flow: `world-opener` (typing + CTA + review-dock) → `reclassified` → `variants` → `history`

## 5. App routing audit

- [x] 5.1 Confirm `promptKeyFor` in `src/App.tsx` still returns the correct prompt for the merged opener beats (it already returns prompts for `world-opener` AND `after-typing`; with after-typing gone, the world-opener case is the only path)
- [x] 5.2 Confirm `isTypingBeat` still fires on the merged opener for B/C/D/E (it already keyed off `world-opener`)
- [x] 5.3 Remove any dead routing in `promptKeyFor` that referenced `after-typing` exclusively

## 6. Verify

- [x] 6.1 Run `npm run build`; lints + typecheck clean
- [x] 6.2 Headless screenshot each vignette's opener beat at typing-complete state: confirm CTA visible in prompt-bar right edge with no need for additional advance
- [x] 6.3 Spot-check that downstream beats (B's ask-clicked, C's process-laid, D's agent-running, E's reclassified) still behave correctly
