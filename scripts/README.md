# scripts/

One-shot build tools. None of these ship in the runtime bundle.

| script | purpose |
|---|---|
| `layout-world.mjs` | Runs d3-force on the graph universe and writes `src/scenes/world.json`. Re-run when the universe changes. |
| `layout-lint.mjs` | Pre-flight lint on all committed scenes. Fails if any scene has overlapping nodes, edges crossing non-endpoint nodes, or more than the per-scene edge budget. CI calls this. |

## Run

```bash
# after you've authored src/data/universe.json:
node scripts/layout-world.mjs

# CI / before any commit that touches scene files:
node scripts/layout-lint.mjs
```

## Dependencies

```bash
npm i -D d3-force d3-random
```

The runtime app does NOT depend on d3-force. These scripts use it; the
shipped bundle uses the JSON output only.
