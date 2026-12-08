#!/usr/bin/env python3
"""Re-tones the first concept images to the brand deck's palette.

The first set was generated in indigo and cream. The deck has no blue in it: its dark is Deep Brown
(#3B2414), and it asks for warm, sunlit interiors. This script moves every cool tone in a picture across
to the brown side and leaves the warm ones (stone, linen, skin, timber) exactly as they were, so an indigo
wall becomes a deep brown wall and nothing else in the frame changes. It is a colour grade, not a new
picture: the same rooms and the same people, described the same way in src/content/imagery.ts.

    python scripts/regrade-images.py                  # every picture in brand/imagery-source
    python scripts/regrade-images.py hour_arrive ...  # only the named ones
    python scripts/regrade-images.py --from DIR --out DIR

Reads  brand/imagery-source/<name>.webp   the first generation, at full size
Writes public/images/<name>_warm.webp     the same size, re-toned
       public/images/<name>_warm-sm.webp  900 px on its long edge

Needs numpy and Pillow. The output names carry `_warm` because files in public/ are cached by URL: a
changed picture needs a new name, and src/content/imagery.ts has to name it.

The grade works in OKLab, where `b` runs from blue (negative) to yellow and `a` from green to red. A pixel
on the blue side has its blue turned into yellow and a share of red; a pixel on the yellow side is not
touched. The two halves meet at neutral grey, so there is no seam between them. The amounts below put the
first set's indigo plaster (L 0.29, a +0.003, b -0.025) on Deep Brown's hue, 55 degrees, at a little
under its chroma: at full chroma the lighter parts of a wall turn to rust.
"""
from __future__ import annotations

import argparse
import pathlib
import sys

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "brand" / "imagery-source"
OUTPUT = ROOT / "public" / "images"
SUFFIX = "_warm"

# How much yellow and how much red one unit of blue becomes.
TO_YELLOW = 1.05
TO_RED = 0.6

LARGE_QUALITY = 84
SMALL_QUALITY = 78
SMALL_EDGE = 900

# Björn Ottosson's OKLab matrices: linear sRGB -> cone response, and its cube root -> Lab.
TO_CONES = np.array(
    [
        [0.4122214708, 0.5363325363, 0.0514459929],
        [0.2119034982, 0.6806995451, 0.1073969566],
        [0.0883024619, 0.2817188376, 0.6299787005],
    ]
)
TO_LAB = np.array(
    [
        [0.2104542553, 0.7936177850, -0.0040720468],
        [1.9779984951, -2.4285922050, 0.4505937099],
        [0.0259040371, 0.7827717662, -0.8086757660],
    ]
)
FROM_CONES = np.linalg.inv(TO_CONES)
FROM_LAB = np.linalg.inv(TO_LAB)


def decode(srgb: np.ndarray) -> np.ndarray:
    """sRGB transfer curve to linear light."""
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def encode(linear: np.ndarray) -> np.ndarray:
    """Linear light to sRGB, clipped to what a screen can show."""
    linear = np.clip(linear, 0.0, 1.0)
    return np.where(linear <= 0.0031308, 12.92 * linear, 1.055 * np.power(linear, 1 / 2.4) - 0.055)


def regrade(srgb: np.ndarray) -> np.ndarray:
    """Turns the cool half of the picture brown. Takes and returns sRGB in 0..1, shaped (h, w, 3)."""
    shape = srgb.shape
    lab = np.cbrt(decode(srgb.reshape(-1, 3)) @ TO_CONES.T) @ TO_LAB.T
    lightness, red, yellow = lab[:, 0], lab[:, 1], lab[:, 2]
    blue = np.clip(-yellow, 0.0, None)
    lab = np.stack([lightness, red + blue * TO_RED, np.where(yellow < 0.0, blue * TO_YELLOW, yellow)], axis=1)
    return encode(((lab @ FROM_LAB.T) ** 3) @ FROM_CONES.T).reshape(shape)


def small_size(width: int, height: int) -> tuple[int, int]:
    """The `-sm` size: SMALL_EDGE on the long edge, the short edge rounded to an even number."""
    if max(width, height) <= SMALL_EDGE:
        return width, height

    def even(value: float) -> int:
        return max(2, int(round(value / 2)) * 2)

    if width >= height:
        return SMALL_EDGE, even(SMALL_EDGE * height / width)
    return even(SMALL_EDGE * width / height), SMALL_EDGE


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    parser.add_argument("names", nargs="*", help="picture names without extension; all when omitted")
    parser.add_argument("--from", dest="source", type=pathlib.Path, default=SOURCE)
    parser.add_argument("--out", dest="output", type=pathlib.Path, default=OUTPUT)
    args = parser.parse_args()

    names = args.names or sorted(
        path.stem for path in args.source.glob("*.webp") if not path.stem.endswith(("-sm", SUFFIX))
    )
    if not names:
        print(f"no pictures in {args.source}", file=sys.stderr)
        return 1
    args.output.mkdir(parents=True, exist_ok=True)

    for name in names:
        source = args.source / f"{name}.webp"
        if not source.is_file():
            print(f"missing {source}", file=sys.stderr)
            return 1
        with Image.open(source) as opened:
            picture = opened.convert("RGB")
        graded = regrade(np.asarray(picture, dtype=np.float64) / 255.0)
        large = Image.fromarray(np.rint(graded * 255.0).astype(np.uint8), "RGB")
        small = large.resize(small_size(*large.size), Image.Resampling.LANCZOS)

        large_path = args.output / f"{name}{SUFFIX}.webp"
        small_path = args.output / f"{name}{SUFFIX}-sm.webp"
        large.save(large_path, "WEBP", quality=LARGE_QUALITY, method=6)
        small.save(small_path, "WEBP", quality=SMALL_QUALITY, method=6)
        print(
            f"{name}: {large.width}x{large.height} {large_path.stat().st_size // 1024}K, "
            f"{small.width}x{small.height} {small_path.stat().st_size // 1024}K"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
