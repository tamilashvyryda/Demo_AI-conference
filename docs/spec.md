# KG Demo — spec

The spec lives in OpenSpec. See `README.md` for the workflow and the file map.

```sh
openspec list                        # active changes (currently none)
openspec validate <id> --strict      # validate a proposed change
```

Canonical capability specs:

- `openspec/specs/configuration-surfaces/spec.md` — the customisation surfaces + their lint contracts
- `openspec/specs/demo-experience/spec.md` — vignette + beat semantics, prompt-bar / dock / sidebar contracts, per-beat scenarios
- `openspec/specs/domain-model/spec.md` — cooking ontology (node types, edge predicates, what's in / out of the universe)
- `openspec/specs/visual-system/spec.md` — chrome, canvas, typography, theme, motion timings
- `openspec/specs/layout-discipline/spec.md` — scenes-as-data, world-vs-scene-positions, lint rules

Archived changes (the WHY behind every meaningful evolution) are under `openspec/changes/archive/`.
