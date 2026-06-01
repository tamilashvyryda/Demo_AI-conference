## 1. Remove the "Thinking…" label

- [x] 1.1 Delete the `<span className="prompt-status mono">` element from `src/components/Canvas/PromptBar.tsx`
- [x] 1.2 Remove the related `.prompt-status` CSS rule from `src/styles/app.css`

## 2. Consolidate CTA placement

- [x] 2.1 Remove the `IngestCta` component from `src/App.tsx`
- [x] 2.2 Remove the `ctaLabel` prop + bottom CTA row from `src/components/Chrome/Dock.tsx`
- [x] 2.3 Update `src/App.tsx` so `Dock` is called without a `ctaLabel` prop
- [x] 2.4 Ensure `PromptBar` always renders the CTA at the right edge when `ctaLabel` is non-null AND typing has completed
- [x] 2.5 For beats that currently rely on the dock CTA (any beat with a `ctaKey` but no `promptKey`), confirm a `promptKey` now exists (covered by `vignette-a-extract` + `cadence` changes) OR provide a stop-gap visible affordance (audit during apply)

## 3. English-copy purge

- [x] 3.1 Audit `src/content/copy.en.json` end-to-end; translate every German string EXCEPT `a.chefs.*` (attribution chips) and `nodes.recipe.*` (recipe names)
- [x] 3.2 Translate ingredient labels in `nodes.ingredient.*` (e.g. confirm `fennel` not `Fenchel`, etc.)
- [x] 3.3 Translate equipment labels in `nodes.equipment.*` (already English; verify)
- [x] 3.4 Translate dietary labels in `nodes.dietary.*` (already English; verify)
- [x] 3.5 Translate any vignette dock-content keys that crept in as German (audit `b.*`, `c.*`, `d.*`, `e.*`)

## 4. Verify

- [x] 4.1 Run `npm run build`; confirm source-lints + layout-lint pass
- [x] 4.2 Screenshot every vignette opener + one mid-vignette beat through the cloudflared tunnel; confirm no "Thinking…" appears during typing, no duplicate CTAs, no stray German UI
