#!/usr/bin/env python3
# /// script
# requires-python = ">=3.11"
# dependencies = ["Pillow>=10", "numpy>=1.26"]
# ///
"""
Chromakey post-process: flat green-background PNG -> transparent PNG.

Detects pure / near-pure green pixels via HSV thresholding and zeroes
their alpha. Anti-aliased edges (mixed green + subject) get a partial
alpha so the cutout looks clean against any background.

Usage:
    uv run scripts/chromakey.py <input.png> <output.png>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def hsv_from_rgb(rgb: np.ndarray) -> np.ndarray:
    """Vectorised RGB -> HSV. rgb is (..., 3) uint8 -> hsv is (..., 3) float."""
    rgb = rgb.astype(np.float32) / 255.0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    cmax = np.max(rgb, axis=-1)
    cmin = np.min(rgb, axis=-1)
    delta = cmax - cmin
    h = np.zeros_like(cmax)
    mask = delta > 0
    # hue
    rmax = (cmax == r) & mask
    gmax = (cmax == g) & mask
    bmax = (cmax == b) & mask
    h[rmax] = ((g - b) / np.where(delta == 0, 1, delta))[rmax] % 6
    h[gmax] = (((b - r) / np.where(delta == 0, 1, delta))[gmax]) + 2
    h[bmax] = (((r - g) / np.where(delta == 0, 1, delta))[bmax]) + 4
    h = h * 60.0  # degrees
    s = np.where(cmax == 0, 0, delta / np.where(cmax == 0, 1, cmax))
    v = cmax
    return np.stack([h, s, v], axis=-1)


def chromakey(input_path: Path, output_path: Path) -> None:
    img = Image.open(input_path).convert("RGBA")
    arr = np.array(img)
    rgb = arr[..., :3]
    hsv = hsv_from_rgb(rgb)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]

    # Pure chromakey #00FF00 sits at hue 120, sat ~1.0, val ~1.0.
    # Target ONLY pixels that are very close to that. We do not want to
    # touch yellow-green text shadows, olive-tone illustrations, or
    # antialiased mid-tones inside the subject.
    green_hue = (h >= 100) & (h <= 145)
    very_saturated = s > 0.70
    very_bright = v > 0.55

    # Hard chromakey: definitely background. This is the only pixel set
    # we set to alpha 0.
    bg_mask = green_hue & very_saturated & very_bright

    # Narrow anti-alias edge band: just one pixel-ring around the hard
    # key, with very tight thresholds. Anything outside this window we
    # leave at full opacity to preserve text + fine detail.
    edge_band = green_hue & (s > 0.50) & (s <= 0.70) & (v > 0.50)
    # Within the band, alpha scales linearly from 0 (most green) to 1.
    edge_alpha = np.clip((s - 0.50) / 0.20, 0.0, 1.0)

    alpha = arr[..., 3].astype(np.float32) / 255.0
    alpha[bg_mask] = 0.0
    alpha[edge_band] = np.minimum(alpha[edge_band], edge_alpha[edge_band])

    # No de-spill. The earlier de-spill was over-pulling on legitimate
    # green text/illustration and creating teal artefacts. If a thin
    # green halo survives on a real production asset we can address it
    # with a separate, tighter pass.

    arr[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    Image.fromarray(arr, "RGBA").save(output_path, "PNG")
    kept = (arr[..., 3] > 0).sum()
    total = arr.shape[0] * arr.shape[1]
    pct = 100 * kept / total
    print(f"  {output_path.name}: kept {pct:.1f}% of pixels ({kept}/{total})")


def main():
    if len(sys.argv) != 3:
        print("usage: chromakey.py <input.png> <output.png>", file=sys.stderr)
        sys.exit(2)
    chromakey(Path(sys.argv[1]), Path(sys.argv[2]))


if __name__ == "__main__":
    main()
