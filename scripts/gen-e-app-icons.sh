#!/usr/bin/env bash
# Generate the 2 app-icon PNGs for vignette E (calendar + shopping).
# Per openspec/changes/vignette-e-rework/tasks.md §1.

set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi
if [[ -z "${ASSETGEN_API_KEY:-}${OPENAI_API_KEY:-}" ]]; then
  echo "ERROR: ASSETGEN_API_KEY (or OPENAI_API_KEY) not found" >&2
  exit 1
fi

OUT=src/assets/generated
mkdir -p "$OUT"

assetgen gen "A single rounded-square app icon, ~25% corner radius. The square is FILLED edge-to-edge with warm orange (#E67E22). Centered white glyph: a simplified flat calendar — a square outline with a thin white horizontal divider near the top representing the title bar, and 2 small white square dots in the body representing date cells. Heavy white strokes; geometric, no perspective, no shadow. ABSOLUTELY NO text, NO numbers, NO app-store chrome, NO background image, NO drop shadow." \
  -o "$OUT/app-icon-calendar.png" --transparent --quality high --size 1024x1024

assetgen gen "A single rounded-square app icon, ~25% corner radius. The square is FILLED edge-to-edge with fresh green (#16A34A). Centered white glyph: a simplified flat shopping-list clipboard — a vertical rectangle outline with a small notched top (the clip), and 3 short horizontal white lines stacked inside representing list items. Heavy white strokes; geometric, no perspective, no shadow. ABSOLUTELY NO text, NO numbers, NO app-store chrome, NO background image, NO drop shadow." \
  -o "$OUT/app-icon-shopping.png" --transparent --quality high --size 1024x1024

echo
echo "Done. Icons:"
ls -la "$OUT"/app-icon-*.png
