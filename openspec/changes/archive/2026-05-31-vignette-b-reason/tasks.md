## 1. Copy + title

- [x] 1.1 Update `vignettes.b.title` to "B — Reason" in `copy.en.json`
- [x] 1.2 Update `b.prompt` to "Help me use up the fennel before it goes bad."
- [x] 1.3 Rewrite `b.answers.*` to the three rows:
  - `b.answers.pastaFennel` = "Pasta with fennel sauce" + hint "Direct match — uses fennel as the hero ingredient."
  - `b.answers.bolognesePunchHero` = "Spaghetti Bolognese" + sub-note "fennel → celery in soffritto"
  - `b.answers.tomatensuppe` = "Tomatensuppe" + hint "Garnish: shaved fennel on top."
- [x] 1.4 Remove `b.swapMark` ("one swap away") and `b.swapHint` keys

## 2. Scene-B beat

- [x] 2.1 Narrow `intent.visibleNodes` to the 5-node cluster: ing-fennel, ing-celery, recipe-pasta-fennel, recipe-bolognese, recipe-tomatensuppe
- [x] 2.2 Update `ask-clicked` beat's `dockKeys` to: `b.dockHeader`, `b.answers.pastaFennel`, `b.answers.pastaFennelHint` (or similar), `b.answers.bolognesePunchHero`, `b.answers.tomatensuppe`, `b.answers.tomatensuppeHint`
- [x] 2.3 Add `ing-fennel` + `ing-celery` to `intent.highlights` so both endpoints of the substitution edge glow

## 3. Dock hero rendering

- [x] 3.1 In `src/components/Chrome/Dock.tsx`, detect `*Hero` suffix on the copy key; render that row with class `dock-row--hero`
- [x] 3.2 Add `.dock-row--hero` CSS in `app.css`: `font-size: var(--text-xl); font-weight: var(--weight-bold); color: var(--accent-1); background: var(--accent-1-soft); border-left: 4px solid var(--accent-1); padding: var(--space-4) var(--space-5);`
- [x] 3.3 Other answer rows render at `--text-lg` — either via convention (rows that aren't hint or header) or via explicit class

## 4. Verify

- [x] 4.1 Run `npm run build`; lints + typecheck pass
- [x] 4.2 Screenshot vignette-B opener + ask-clicked beat; confirm: title "Reason" in sidebar, query reads correctly, dock shows 3 rows with bolognese as visually-dominant hero, no "one swap away" text, substitution edge highlighted in canvas
