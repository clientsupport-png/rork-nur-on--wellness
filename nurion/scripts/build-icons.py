#!/usr/bin/env python3
"""
Build the site's icons from the NURION emblem: Deep Brown on Soft Yellow, the brand deck's two
signature colours.

Reads the traced paths in src/brand/logo.ts (the open ring with its leaves, and the two
characters) and writes:

    public/favicon-v4.png    96 x 96, a rounded Soft Yellow tile, for browser tabs
    public/icon-v4.png       512 x 512, a full Soft Yellow square, for home screens

Bump the version in the file names when the artwork changes (public/ files are cached by URL),
and point the two <link> tags in index.html at them.

Usage (from nurion/):
    python3 scripts/build-icons.py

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
PUBLIC = os.path.join(HERE, "..", "public")

SOFT_YELLOW = (0xF4, 0xE1, 0xA7)
DEEP_BROWN = (0x21, 0x14, 0x0E)
SUPER = 8  # rasterise at this many times the size, then reduce


def read_logo():
    src = open(LOGO, encoding="utf-8").read()

    def path(name: str) -> str:
        return re.search(name + r' =\s*"([^"]+)"', src).group(1)

    enso = re.search(r"LOGO_ENSO = \{ cx: ([\d.]+), cy: ([\d.]+), r: ([\d.]+)", src)
    cx, cy, r = (float(v) for v in enso.groups())
    return [path("LOGO_RING"), path("LOGO_KANJI")], cx, cy, r


def outlines(d: str):
    """Flatten SVG path data (M / L / C / c / Z / z) into polygons."""
    toks = re.findall(r"[MLCcZz]|-?(?:\d+\.?\d*|\.\d+)", d)
    i, polys, cur, pts = 0, [], (0.0, 0.0), []
    steps = np.linspace(0, 1, 17)[1:]
    while i < len(toks):
        t = toks[i]
        if t == "M":
            if pts:
                polys.append(pts)
            cur = (float(toks[i + 1]), float(toks[i + 2]))
            pts = [cur]
            i += 3
        elif t == "L":
            i += 1
            while i < len(toks) and toks[i] not in "MLCcZz":
                cur = (float(toks[i]), float(toks[i + 1]))
                pts.append(cur)
                i += 2
        elif t in ("C", "c"):
            rel = t == "c"
            i += 1
            while i < len(toks) and toks[i] not in "MLCcZz":
                v = [float(x) for x in toks[i : i + 6]]
                i += 6
                p0 = cur
                if rel:
                    p1 = (cur[0] + v[0], cur[1] + v[1])
                    p2 = (cur[0] + v[2], cur[1] + v[3])
                    p3 = (cur[0] + v[4], cur[1] + v[5])
                else:
                    p1 = (v[0], v[1])
                    p2 = (v[2], v[3])
                    p3 = (v[4], v[5])
                for u in steps:
                    m = 1 - u
                    pts.append(
                        (
                            m**3 * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u**3 * p3[0],
                            m**3 * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u**3 * p3[1],
                        )
                    )
                cur = p3
        else:  # Z / z
            if pts:
                polys.append(pts)
            pts = []
            i += 1
    if pts:
        polys.append(pts)
    return polys


def emblem(size: int, reach: float) -> Image.Image:
    """The emblem's coverage, centred: its farthest point lies `reach` of the width from the centre."""
    paths, cx, cy, r = read_logo()
    big = size * SUPER
    k = (reach * big) / r
    acc = Image.new("1", (big, big), 0)
    for d in paths:
        for poly in outlines(d):
            layer = Image.new("1", (big, big), 0)
            ImageDraw.Draw(layer).polygon(
                [((x - cx) * k + big / 2, (y - cy) * k + big / 2) for x, y in poly], fill=1
            )
            acc = ImageChops.logical_xor(acc, layer)
    return acc.convert("L").resize((size, size), Image.Resampling.BOX)


def tile(size: int, corner: float) -> Image.Image:
    """Coverage of a square tile with rounded corners (`corner` of the width; 0 is a plain square)."""
    big = size * SUPER
    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, big - 1, big - 1), radius=corner * big, fill=255)
    return mask.resize((size, size), Image.Resampling.BOX)


def icon(size: int, reach: float, corner: float) -> Image.Image:
    ground = Image.new("RGB", (size, size), SOFT_YELLOW)
    ink = Image.new("RGB", (size, size), DEEP_BROWN)
    art = Image.composite(ink, ground, emblem(size, reach))
    if corner <= 0:
        return art
    out = art.convert("RGBA")
    out.putalpha(tile(size, corner))
    return out


def main() -> None:
    for name, size, reach, corner in (
        ("favicon-v4.png", 96, 0.43, 0.22),
        ("icon-v4.png", 512, 0.36, 0.0),
    ):
        out = os.path.join(PUBLIC, name)
        icon(size, reach, corner).save(out, optimize=True)
        print(f"wrote {os.path.relpath(out)} ({os.path.getsize(out) / 1024:.1f} KB)", file=sys.stderr)


if __name__ == "__main__":
    main()
