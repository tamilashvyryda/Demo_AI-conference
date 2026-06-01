#!/usr/bin/env bash
# Generate the per-action cards for vignette E beat 3 (take-actions).
# Per openspec/changes/vignette-e-rework/design.md.
#
# Requires: ASSETGEN_API_KEY (or OPENAI_API_KEY). Sourced from .env if present.
#
# Usage:
#   ./scripts/gen-e-action-cards.sh            # generate everything
#   ./scripts/gen-e-action-cards.sh shopping   # only shopping cards
#   ./scripts/gen-e-action-cards.sh calendar   # only calendar cards
#   ./scripts/gen-e-action-cards.sh preheat    # only the tue-preheat card

set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi
if [[ -z "${ASSETGEN_API_KEY:-}${OPENAI_API_KEY:-}" ]]; then
  echo "ERROR: ASSETGEN_API_KEY (or OPENAI_API_KEY) not found in .env or env" >&2
  exit 1
fi

OUT=src/assets/generated
mkdir -p "$OUT"
WHAT="${1:-all}"

# ---------- Shared design language — repeated VERBATIM across all cards
# so every render reads as "from the same productivity-app family". The
# only thing that varies per card is (a) the accent colour and (b) the
# single line of card content.

DESIGN_SYSTEM="A single content card on a clean white canvas. Card design language used IDENTICALLY across this whole image series: rounded-rect card with a 4 pixel corner radius, subtle drop-shadow underneath. Inside the card on the FAR LEFT EDGE there is a vertical accent bar — full card height, 14 pixels wide, square corners — coloured per the per-card spec below. To the right of the accent bar there is generous whitespace, then the card text in a SINGLE horizontal row (no second row). The card text uses a heavy sans-serif typeface (Roboto Bold or equivalent). Card aspect ratio inside the square render is approximately 5:3 (the card occupies the centre of the square, surrounded by white margin). NO app frame, NO toolbar, NO scrollbar, NO calendar grid, NO checkmark, NO icons other than the left accent bar, NO sample background images, NO other cards or rows on the canvas. Modern flat design, light theme, no real-brand logos."

# ---------- Calendar event cards (5) — orange accent #E67E22 ----------

CAL_ROW="Card content is a SINGLE horizontal row: day-of-week token in muted grey (#6B7280), then a small bullet glyph '·', then the meal title in heavy near-black (#111827)."

if [[ "$WHAT" == "all" || "$WHAT" == "calendar" ]]; then
  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in warm orange (#E67E22). $CAL_ROW The full row reads: 'Mon · Pasta with fennel sauce'." \
    -o "$OUT/cal-event-mon-pasta.png" --quality high --size 1024x1024

  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in warm orange (#E67E22). $CAL_ROW The full row reads: 'Tue · Bolognese (lentils)'. The substring '(lentils)' is rendered in the SAME warm orange (#E67E22) as the accent bar — the rest of the text stays heavy near-black." \
    -o "$OUT/cal-event-tue-bolognese.png" --quality high --size 1024x1024

  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in warm orange (#E67E22). $CAL_ROW The full row reads: 'Wed · Caponata'." \
    -o "$OUT/cal-event-wed-caponata.png" --quality high --size 1024x1024

  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in warm orange (#E67E22). $CAL_ROW The full row reads: 'Fri · Tomatensuppe'." \
    -o "$OUT/cal-event-fri-tomatensuppe.png" --quality high --size 1024x1024
fi

# ---------- Tue preheat card — same calendar app, orange accent ----------
# Layout matches the other calendar cards: left-edge vertical accent bar,
# then 'Tue 18:42' in grey + '· Preheat 200°C' in bold black.

if [[ "$WHAT" == "all" || "$WHAT" == "calendar" || "$WHAT" == "preheat" ]]; then
  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in warm orange (#E67E22). $CAL_ROW The full row reads: 'Tue 18:42 · Preheat 200°C'. The '18:42' timestamp is part of the grey day-of-week token." \
    -o "$OUT/cal-event-tue-preheat.png" --quality high --size 1024x1024
fi

# ---------- Shopping list cards (3) — green accent #16A34A ----------
# SAME design language as the calendar cards (same shape, same shadow,
# same typography, same left-edge accent bar pattern), only the accent
# colour and the card content change.

SHOP_ROW="Card content is a SINGLE horizontal row: a '+' sign in the same green as the accent bar (#16A34A), then the item name in heavy near-black (#111827). NO checkbox, NO quantity, NO price."

if [[ "$WHAT" == "all" || "$WHAT" == "shopping" ]]; then
  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in fresh green (#16A34A). $SHOP_ROW The full row reads: '+ lentils'." \
    -o "$OUT/shop-item-lentils.png" --quality high --size 1024x1024

  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in fresh green (#16A34A). $SHOP_ROW The full row reads: '+ fennel'." \
    -o "$OUT/shop-item-fennel.png" --quality high --size 1024x1024

  assetgen gen "$DESIGN_SYSTEM Per-card spec: accent bar in fresh green (#16A34A). $SHOP_ROW The full row reads: '+ celery'." \
    -o "$OUT/shop-item-celery.png" --quality high --size 1024x1024
fi

echo
echo "Done. Cards now in $OUT/:"
ls -la "$OUT"/cal-event*.png "$OUT"/shop-item*.png 2>/dev/null || true
