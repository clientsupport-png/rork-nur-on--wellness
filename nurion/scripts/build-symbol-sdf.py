#!/usr/bin/env python3
"""
Build the signed-distance texture of the NURION emblem for the WebGL floor inlay.

Reads the traced paths in src/brand/logo.ts (the open ring with its leaves, and the
two characters), rasterises them, and writes an 8-bit distance field:

    public/gl/symbol-sdf-v2.png      SIZE x SIZE, grey
        128 = the edge, brighter = inside, darker = outside
        one grey level = SPREAD / 127 texels

The ring is centred in the texture and the emblem's farthest reach (LOGO_ENSO.r)
spans RADIUS of the width, so the shader can place the symbol from the centre alone.
Bump the version in the file name when the artwork changes (public/ files are cached
by URL), and point SYMBOL_URL in src/gl/Stage.tsx at it.

Usage (from nurion/):
    python3 scripts/build-symbol-sdf.py

Needs: pillow, numpy.
"""
from __future__ import annotations

import os
import re
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(HERE, "..", "src", "brand", "logo.ts")
OUT = os.path.join(HERE, "..", "public", "gl", "symbol-sdf-v2.png")

SIZE = 1024      # texture size
SUPER = 4        # rasterise at SIZE * SUPER, then reduce
RADIUS = 0.40    # the emblem's reach from its centre, as a share of the texture width
SPREAD = 20.0    # distance range in texels, each side of the edge


def read_logo():
    src = open(LOGO, encoding="utf-8").read()

    def path(name: str) -> str:
        return re.search(name + r' =\s*"([^"]+)"', src).group(1)

    enso = re.search(r"LOGO_ENSO = \{ cx: ([\d.]+), cy: ([\d.]+), r: ([\d.]+)", src)
    cx, cy, r = (float(v) for v in enso.groups())
    return [path("LOGO_RING"), path("LOGO_KANJI")], cx, cy, r


def outlines(d: str):
    """Flatten path data made of M / relative c / z into polygons."""
    toks = re.findall(r"[Mcz]|-?(?:\d+\.?\d*|\.\d+)", d)
    i, polys, cur, pts = 0, [], (0.0, 0.0), []
    steps = np.linspace(0, 1, 17)[1:]
    while i < len(toks):
        t = toks[i]
        if t == "M":
            cur = (float(toks[i + 1]), float(toks[i + 2]))
            pts = [cur]
            i += 3
        elif t == "c":
            i += 1
            while i < len(toks) and toks[i] not in "Mcz":
                v = [float(x) for x in toks[i : i + 6]]
                i += 6
                p0 = cur
                p1 = (cur[0] + v[0], cur[1] + v[1])
                p2 = (cur[0] + v[2], cur[1] + v[3])
                p3 = (cur[0] + v[4], cur[1] + v[5])
                for u in steps:
                    m = 1 - u
                    pts.append(
                        (
                            m**3 * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u**3 * p3[0],
                            m**3 * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u**3 * p3[1],
                        )
                    )
                cur = p3
        else:  # z
            polys.append(pts)
            pts = []
            i += 1
    return polys


def row_distance(mask: np.ndarray) -> np.ndarray:
    """Distance to the nearest True pixel along each row."""
    h, w = mask.shape
    big = np.float32(w + h)
    left = np.full((h, w), big, dtype=np.float32)
    run = np.full(h, big, dtype=np.float32)
    for x in range(w):
        run = np.where(mask[:, x], 0.0, run + 1.0)
        left[:, x] = run
    run = np.full(h, big, dtype=np.float32)
    for x in range(w - 1, -1, -1):
        run = np.where(mask[:, x], 0.0, run + 1.0)
        left[:, x] = np.minimum(left[:, x], run)
    return left


def distance(mask: np.ndarray, limit: int) -> np.ndarray:
    """Exact Euclidean distance to the nearest True pixel, capped at `limit`."""
    g = np.minimum(row_distance(mask), np.float32(limit + 1))
    g2 = g * g
    h, _ = mask.shape
    best = g2.copy()
    for dy in range(1, limit + 1):
        cost = np.float32(dy * dy)
        best[dy:] = np.minimum(best[dy:], g2[: h - dy] + cost)
        best[: h - dy] = np.minimum(best[: h - dy], g2[dy:] + cost)
    return np.sqrt(np.minimum(best, np.float32(limit * limit)))


def main() -> None:
    paths, cx, cy, r = read_logo()
    big = SIZE * SUPER
    k = (RADIUS * big) / r  # source px -> supersampled texels

    acc = Image.new("1", (big, big), 0)
    for d in paths:
        for poly in outlines(d):
            layer = Image.new("1", (big, big), 0)
            ImageDraw.Draw(layer).polygon(
                [((x - cx) * k + big / 2, (y - cy) * k + big / 2) for x, y in poly], fill=1
            )
            acc = ImageChops.logical_xor(acc, layer)

    inside = np.asarray(acc, dtype=bool)
    limit = int(SPREAD * SUPER) + SUPER
    d_out = distance(inside, limit)        # > 0 outside the shape
    d_in = distance(~inside, limit)        # > 0 inside the shape
    signed = (d_in - d_out) / SUPER        # in output texels, positive inside
    # reduce by averaging the supersampled field
    signed = signed.reshape(SIZE, SUPER, SIZE, SUPER).mean(axis=(1, 3))
    grey = np.clip(128.0 + signed * (127.0 / SPREAD), 0, 255).round().astype(np.uint8)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    Image.fromarray(grey, "L").save(OUT, optimize=True)
    print(
        f"wrote {os.path.relpath(OUT)} ({os.path.getsize(OUT) / 1024:.0f} KB), "
        f"enso radius {RADIUS * SIZE:.0f} texels, spread {SPREAD:.0f}",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
