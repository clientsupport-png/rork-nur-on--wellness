#!/usr/bin/env python3
"""
Trace the NURION logo rasters into vector paths.

The brand deck supplies the logo as two rasters, both with the shape in the alpha channel:

    brand/wordmark-source.png   1532 x 495   the wordmark "nurion", whose O is the emblem,
                                             shown over its construction grid
    brand/monogram-source.png   761 x 767    the emblem ringed by "THE BEAUTY OF FEELING WELL"

This script strips the construction grid, traces the five letters from the wordmark, and traces
the emblem (its ring, its two leaves, and the characters 再生) and the circular line from the
monogram, where the emblem is drawn half as large again. The monogram's drawing is then laid over
the wordmark's O, so the site has one emblem, and everything is written to src/brand/logo.ts in the
wordmark's frame.

Replace the generated file with the studio's own vector artwork when it arrives.

Usage (from nurion/):
    python3 scripts/trace-logo.py [preview.png]

Needs: pillow, numpy, potracer (pure-python potrace).
"""
from __future__ import annotations

import math
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import potrace

HERE = os.path.dirname(os.path.abspath(__file__))
SRC_WORDMARK = os.path.join(HERE, "..", "brand", "wordmark-source.png")
SRC_MONOGRAM = os.path.join(HERE, "..", "brand", "monogram-source.png")
OUT = os.path.join(HERE, "..", "src", "brand", "logo.ts")

# Regions of the wordmark raster (x0, y0, x1, y1).
LETTERS = (130, 110, 1416, 368)    # the six glyphs
EMBLEM = (920, 110, 1168, 368)     # the O
# The letters never reach these rows and columns, so only the construction grid shows in them.
GRID_FREE = {"top": 100, "bottom": 385, "left": 120, "right": 1425}

# In the monogram, everything nearer the centre than this many ring radii is the emblem.
EMBLEM_REACH = 1.25


def _unit(v: np.ndarray) -> np.ndarray:
    n = float(np.hypot(v[0], v[1]))
    return v / n if n > 1e-12 else np.array([1.0, 0.0])


def _bezier(ctrl: np.ndarray, u: np.ndarray) -> np.ndarray:
    mu = 1.0 - u
    return (
        np.outer(mu**3, ctrl[0])
        + np.outer(3 * mu * mu * u, ctrl[1])
        + np.outer(3 * mu * u * u, ctrl[2])
        + np.outer(u**3, ctrl[3])
    )


def _generate(pts: np.ndarray, u: np.ndarray, t1: np.ndarray, t2: np.ndarray) -> np.ndarray:
    """Least-squares cubic through pts with fixed end tangents (Schneider)."""
    p0, p3 = pts[0], pts[-1]
    mu = 1.0 - u
    b1 = 3 * mu * mu * u
    b2 = 3 * mu * u * u
    a0 = np.outer(b1, t1)
    a1 = np.outer(b2, t2)
    c00 = float((a0 * a0).sum())
    c01 = float((a0 * a1).sum())
    c11 = float((a1 * a1).sum())
    tmp = pts - (np.outer(mu**3 + b1, p0) + np.outer(b2 + u**3, p3))
    x0 = float((a0 * tmp).sum())
    x1 = float((a1 * tmp).sum())
    det = c00 * c11 - c01 * c01
    seg = float(np.hypot(*(p3 - p0)))
    if abs(det) > 1e-12:
        al = (x0 * c11 - x1 * c01) / det
        ar = (c00 * x1 - c01 * x0) / det
    else:
        al = ar = seg / 3.0
    if al < 1e-6 * seg or ar < 1e-6 * seg or al > 4 * seg or ar > 4 * seg:
        al = ar = seg / 3.0
    return np.array([p0, p0 + t1 * al, p3 + t2 * ar, p3])


def _reparam(ctrl: np.ndarray, pts: np.ndarray, u: np.ndarray) -> np.ndarray:
    d1 = 3 * (ctrl[1:] - ctrl[:-1])
    d2 = 2 * (d1[1:] - d1[:-1])
    mu = 1.0 - u
    q = _bezier(ctrl, u)
    q1 = np.outer(mu * mu, d1[0]) + np.outer(2 * mu * u, d1[1]) + np.outer(u * u, d1[2])
    q2 = np.outer(mu, d2[0]) + np.outer(u, d2[1])
    num = ((q - pts) * q1).sum(axis=1)
    den = (q1 * q1).sum(axis=1) + ((q - pts) * q2).sum(axis=1)
    safe = np.abs(den) > 1e-12
    out = u.copy()
    out[safe] = u[safe] - num[safe] / den[safe]
    return np.clip(out, 0.0, 1.0)


def _fit(pts: np.ndarray, t1: np.ndarray, t2: np.ndarray, err: float, depth: int = 0):
    if len(pts) == 2:
        d = float(np.hypot(*(pts[1] - pts[0]))) / 3.0
        return [np.array([pts[0], pts[0] + t1 * d, pts[1] + t2 * d, pts[1]])]
    chord = np.r_[0.0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    u = chord / chord[-1] if chord[-1] > 0 else np.linspace(0, 1, len(pts))
    best = None
    for _ in range(5):
        ctrl = _generate(pts, u, t1, t2)
        dist = ((_bezier(ctrl, u) - pts) ** 2).sum(axis=1)
        k = int(dist.argmax())
        worst = math.sqrt(float(dist[k]))
        if best is None or worst < best[0]:
            best = (worst, k, ctrl)
        if worst < err or worst > err * 6:
            break
        u = _reparam(ctrl, pts, u)
    worst, k, ctrl = best
    if worst < err or depth > 24:
        return [ctrl]
    k = min(max(k, 1), len(pts) - 2)
    centre = _unit(pts[k - 1] - pts[k + 1])
    return _fit(pts[: k + 1], t1, centre, err, depth + 1) + _fit(pts[k:], -centre, t2, err, depth + 1)


def fit_closed(points: np.ndarray, corner: np.ndarray, err: float):
    """Fit a closed outline with as few cubic segments as the tolerance allows."""
    n = len(points)
    breaks = [i for i in range(n) if corner[i]]
    if len(breaks) < 2:
        base = breaks[0] if breaks else 0
        breaks = sorted({base, (base + n // 2) % n})

    def out_tan(i: int) -> np.ndarray:
        if corner[i]:
            return _unit(points[(i + 2) % n] - points[i])
        return _unit(points[(i + 1) % n] - points[(i - 1) % n])

    def in_tan(i: int) -> np.ndarray:
        if corner[i]:
            return _unit(points[(i - 2) % n] - points[i])
        return -_unit(points[(i + 1) % n] - points[(i - 1) % n])

    segs = []
    for a, b in zip(breaks, breaks[1:] + [breaks[0] + n]):
        run = points[[k % n for k in range(a, b + 1)]]
        segs += _fit(run, out_tan(a), in_tan(b % n), err)
    return segs


def trace_region(alpha: np.ndarray, box, scale: int, level: float, blur: float, err: float):
    """
    Upscale one region of a coverage map (0..1), threshold it, trace it with potrace, then refit each
    outline with a small number of cubics. Returns closed outlines in source pixels.
    """
    x0, y0, x1, y1 = box
    crop = Image.fromarray(np.clip(alpha[y0:y1, x0:x1] * 255.0, 0, 255).astype(np.uint8))
    big = crop.resize((crop.width * scale, crop.height * scale), Image.BICUBIC)
    if blur > 0:
        big = big.filter(ImageFilter.GaussianBlur(radius=blur * scale))
    data = np.asarray(big, dtype=np.float32) / 255.0
    # potracer traces the False pixels of a boolean bitmap.
    bitmap = potrace.Bitmap(data <= level)
    plist = bitmap.trace(
        turdsize=scale * scale,
        turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY,
        alphamax=1.0,
        opticurve=True,
        opttolerance=0.2,
    )
    ts = np.array([0.25, 0.5, 0.75, 1.0])
    curves = []
    for curve in plist:
        pts, flags = [], []
        cur = np.array([curve.start_point.x, curve.start_point.y], dtype=np.float64)
        for seg in curve.segments:
            end = np.array([seg.end_point.x, seg.end_point.y], dtype=np.float64)
            if seg.is_corner:
                c = np.array([seg.c.x, seg.c.y], dtype=np.float64)
                for t in (0.5, 1.0):
                    pts.append(cur + (c - cur) * t)
                    flags.append(t == 1.0)
                for t in (0.5, 1.0):
                    pts.append(c + (end - c) * t)
                    flags.append(False)
            else:
                ctrl = np.array(
                    [cur, [seg.c1.x, seg.c1.y], [seg.c2.x, seg.c2.y], end], dtype=np.float64
                )
                for p in _bezier(ctrl, ts):
                    pts.append(p)
                    flags.append(False)
            cur = end
        points = np.array(pts) / scale + np.array([x0, y0], dtype=np.float64)
        fitted = fit_closed(points, np.array(flags), err)
        start = tuple(fitted[0][0])
        segs = [("C", tuple(c[1]), tuple(c[2]), tuple(c[3])) for c in fitted]
        curves.append((start, segs))
    return curves


def bbox(curve):
    start, segs = curve
    xs, ys = [start[0]], [start[1]]
    for seg in segs:
        for p in seg[1:]:
            xs.append(p[0])
            ys.append(p[1])
    return min(xs), min(ys), max(xs), max(ys)


def moved(curve, scale: float, dx: float, dy: float):
    """The outline under p -> p * scale + (dx, dy)."""

    def at(p):
        return (p[0] * scale + dx, p[1] * scale + dy)

    start, segs = curve
    return at(start), [(seg[0], at(seg[1]), at(seg[2]), at(seg[3])) for seg in segs]


def polygon(curve, steps: int = 12):
    start, segs = curve
    pts, cur = [start], np.array(start)
    u = np.linspace(0, 1, steps + 1)[1:]
    for seg in segs:
        ctrl = np.array([cur, seg[1], seg[2], seg[3]], dtype=np.float64)
        pts += [tuple(p) for p in _bezier(ctrl, u)]
        cur = np.array(seg[3])
    return pts


def raster(curves, width: int, height: int) -> np.ndarray:
    """Fill the outlines (even-odd), for checking a trace against its source."""
    acc = Image.new("1", (width, height), 0)
    for curve in curves:
        layer = Image.new("1", (width, height), 0)
        ImageDraw.Draw(layer).polygon(polygon(curve), fill=1)
        acc = ImageChops.logical_xor(acc, layer)
    return np.asarray(acc, dtype=bool)


def fmt(v: float) -> str:
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    if s in ("-0", ""):
        return "0"
    # drop the leading zero: 0.5 -> .5, -0.5 -> -.5
    if s.startswith("0."):
        return s[1:]
    if s.startswith("-0."):
        return "-" + s[2:]
    return s


def join(nums) -> str:
    """Concatenate numbers the way SVG allows: a sign or a new decimal point separates."""
    out = ""
    for n in nums:
        t = fmt(n)
        if out and not t.startswith("-") and not (t.startswith(".") and "." in out.split(" ")[-1].split("-")[-1]):
            out += " "
        out += t
    return out


def to_d(curves) -> str:
    """Path data with relative cubics. Deltas are taken from the rounded pen position,
    so rounding never accumulates along an outline."""
    parts = []
    for start, segs in curves:
        px, py = round(start[0], 2), round(start[1], 2)
        parts.append(f"M{fmt(px)} {fmt(py)}")
        for seg in segs:
            nums = []
            for p in seg[1:]:
                nums += [round(p[0] - px, 2), round(p[1] - py, 2)]
            parts.append("c" + join(nums))
            px = round(px + nums[4], 2)
            py = round(py + nums[5], 2)
        parts.append("z")
    return "".join(parts)


def fit_circle(points: np.ndarray):
    """Least-squares circle through a set of points."""
    x, y = points[:, 0], points[:, 1]
    a = np.c_[2 * x, 2 * y, np.ones(len(x))]
    b = x * x + y * y
    cx, cy, c = np.linalg.lstsq(a, b, rcond=None)[0]
    return float(cx), float(cy), math.sqrt(c + cx * cx + cy * cy)


def ring_circle(mask: np.ndarray, reach: float | None = None):
    """
    The circle the ring's outer edge follows: the farthest inked pixel in each direction, with the
    directions where the ring is open, or a leaf stands proud of it, left out.
    """
    ys, xs = np.nonzero(mask)
    pts = np.c_[xs, ys].astype(np.float64)
    cx, cy, rad = fit_circle(pts)
    for _ in range(6):
        d = pts - (cx, cy)
        r = np.hypot(d[:, 0], d[:, 1])
        keep = r < (reach if reach is not None else np.inf)
        sector = (np.degrees(np.arctan2(d[keep, 1], d[keep, 0])) % 360).astype(int)
        far = np.zeros(360)
        np.maximum.at(far, sector, r[keep])
        typical = np.median(far[far > 0])
        on = np.abs(far - typical) < 0.025 * typical
        ang = np.radians(np.nonzero(on)[0] + 0.5)
        edge = np.c_[cx + far[on] * np.cos(ang), cy + far[on] * np.sin(ang)]
        cx, cy, rad = fit_circle(edge)
    return cx, cy, rad


def strip_grid(alpha: np.ndarray) -> np.ndarray:
    """
    The deck shows the wordmark over its construction grid: hairlines that run the whole height and
    width of the raster, each touching the side of a letter. Measure how much of every column (then
    every row) a line covers, where no letter reaches, and take that much back out of the whole column.
    Where a line hides nearly all of a pixel there is nothing left to read, and the pixel is bridged
    from its two neighbours instead. Returns coverage, 0..1.
    """
    a = alpha.astype(np.float32) / 255.0

    def lift(cover: np.ndarray, line: np.ndarray) -> tuple[np.ndarray, int]:
        """`cover` runs along axis 1; `line` is the grid's share of each position on that axis."""
        out = cover.copy()
        faint = (line > 0.012) & (line < 0.75)
        out[:, faint] = np.clip(1.0 - (1.0 - cover[:, faint]) / (1.0 - line[faint]), 0.0, 1.0)
        solid = np.nonzero(line >= 0.75)[0]
        for i in solid:
            out[:, i] = 0.5 * (out[:, i - 1] + out[:, i + 1])
        return out, len(solid) + int(((line > 0.2) & (line < 0.75) & (np.roll(line, 1) < 0.2)).sum())

    a, columns = lift(a, np.r_[a[: GRID_FREE["top"]], a[GRID_FREE["bottom"] :]].mean(axis=0))
    turned, rows = lift(a.T, np.c_[a[:, : GRID_FREE["left"]], a[:, GRID_FREE["right"] :]].mean(axis=1))
    print(f"grid: {columns} vertical, {rows} horizontal lines removed", file=sys.stderr)
    return np.ascontiguousarray(turned.T)


def register(target: np.ndarray, source: np.ndarray, guess: float):
    """
    The scale and offset that lay `source` (the monogram's emblem) over `target` (the wordmark's O):
    target(p * scale + offset) ~ source(p). Tries scales around the guess and, for each, takes the
    offset straight from the cross-correlation of the two.
    """
    th, tw = target.shape
    size = 1 << int(math.ceil(math.log2(max(th, tw) * 2)))
    spectrum = np.conj(np.fft.rfft2(target, s=(size, size)))
    energy = float((target * target).sum())
    image = Image.fromarray(np.clip(source * 255.0, 0, 255).astype(np.uint8))
    best = None
    for scale in guess * np.linspace(0.97, 1.03, 61):
        w = int(math.ceil(source.shape[1] * scale)) + 2
        h = int(math.ceil(source.shape[0] * scale)) + 2
        small = image.transform((w, h), Image.AFFINE, (1 / scale, 0, 0, 0, 1 / scale, 0), resample=Image.BICUBIC)
        data = np.asarray(small, dtype=np.float32) / 255.0
        corr = np.fft.irfft2(np.fft.rfft2(data, s=(size, size)) * spectrum, s=(size, size))
        k = int(corr.argmax())
        py, px = divmod(k, size)
        score = float(corr[py, px]) / math.sqrt(energy * float((data * data).sum()))
        if best is None or score > best[0]:

            def peak(lo: float, mid: float, hi: float) -> float:
                den = lo - 2 * mid + hi
                return 0.0 if abs(den) < 1e-12 else 0.5 * (lo - hi) / den

            fx = peak(corr[py, (px - 1) % size], corr[py, px], corr[py, (px + 1) % size])
            fy = peak(corr[(py - 1) % size, px], corr[py, px], corr[(py + 1) % size, px])
            # corr[d] = sum source(p + d) * target(p): the source sits d pixels after the target.
            dx = ((px + size // 2) % size) - size // 2 + fx
            dy = ((py + size // 2) % size) - size // 2 + fy
            best = (score, float(scale), -dx, -dy)
    return best


def main() -> None:
    # --- The wordmark: strip the grid, then trace the five letters. ---
    word_img = Image.open(SRC_WORDMARK).convert("RGBA")
    word = strip_grid(np.asarray(word_img)[:, :, 3])
    w, h = word_img.size
    ex0, ey0, ex1, ey1 = EMBLEM

    only_letters = word.copy()
    only_letters[:, ex0:ex1] = 0.0
    letters = trace_region(only_letters, LETTERS, scale=8, level=0.5, blur=0.4, err=0.3)

    # --- The monogram: the emblem, its characters, and the line set around it. ---
    mono = np.asarray(Image.open(SRC_MONOGRAM).convert("RGBA"))[:, :, 3].astype(np.float32) / 255.0
    mh, mw = mono.shape
    # A first circle from the middle of the raster, where only the emblem is.
    yy, xx = np.mgrid[0:mh, 0:mw]
    middle = np.hypot(xx - mw / 2, yy - mh / 2) < min(mw, mh) * 0.3
    mcx, mcy, mrad = ring_circle((mono > 0.5) & middle)
    reach = mrad * EMBLEM_REACH
    near = np.hypot(xx - mcx, yy - mcy) < reach
    mcx, mcy, mrad = ring_circle((mono > 0.5) & near)

    traced = trace_region(mono, (0, 0, mw, mh), scale=8, level=0.5, blur=0.3, err=0.3)

    def farthest(curve) -> float:
        pts = np.array(polygon(curve))
        return float(np.hypot(pts[:, 0] - mcx, pts[:, 1] - mcy).max())

    emblem = [c for c in traced if farthest(c) < reach]
    around = [c for c in traced if farthest(c) >= reach]

    # The line is set twice, the second time turned half way round. Keep the upper setting and the
    # dash that leads into it; the site draws the pair by turning it.
    def leads(curve) -> bool:
        pts = np.array(polygon(curve))
        x, y = float(pts[:, 0].mean()), float(pts[:, 1].mean())
        return y < mcy - 0.1 * mrad or (abs(y - mcy) <= 0.1 * mrad and x < mcx)

    tagline = [c for c in around if leads(c)]
    ringed = raster(around, mw, mh)
    upper = raster(tagline, mw, mh)
    # The line turns about its own centre, which need not be the ring's: find where the upper setting,
    # turned about the ring's centre, has to move to lie on the lower one.
    lower = (ringed & ~upper).astype(np.float32)
    about_ring = raster([moved(c, -1.0, 2 * mcx, 2 * mcy) for c in tagline], mw, mh).astype(np.float32)
    size = 1 << int(math.ceil(math.log2(max(mw, mh) * 2)))
    corr = np.fft.irfft2(
        np.fft.rfft2(lower, s=(size, size)) * np.conj(np.fft.rfft2(about_ring, s=(size, size))), s=(size, size)
    )
    py, px = divmod(int(corr.argmax()), size)

    def peak(lo: float, mid: float, hi: float) -> float:
        den = lo - 2 * mid + hi
        return 0.0 if abs(den) < 1e-12 else 0.5 * (lo - hi) / den

    shift_x = ((px + size // 2) % size) - size // 2 + peak(corr[py, px - 1], corr[py, px], corr[py, (px + 1) % size])
    shift_y = ((py + size // 2) % size) - size // 2 + peak(corr[py - 1, px], corr[py, px], corr[(py + 1) % size, px])
    lcx, lcy = mcx + shift_x / 2, mcy + shift_y / 2
    turned = raster([moved(c, -1.0, 2 * lcx, 2 * lcy) for c in tagline], mw, mh)
    pair = upper | turned
    twice = float((pair & ringed).sum()) / float((pair | ringed).sum())

    # The two characters are the outlines that stay well clear of the ring, in the left half of it.
    def is_kanji(curve) -> bool:
        return farthest(curve) < mrad * 0.82 and bbox(curve)[2] < mcx + mrad * 0.12

    kanji = [c for c in emblem if is_kanji(c)]
    ring = [c for c in emblem if not is_kanji(c)]

    # --- Lay the monogram's emblem over the wordmark's O. ---
    o_mask = word[ey0:ey1, ex0:ex1]
    ocx, ocy, orad = ring_circle(o_mask > 0.5)
    emblem_only = np.where(near, mono, 0.0)
    my0, my1 = int(mcy - reach), int(mcy + reach) + 1
    mx0, mx1 = int(mcx - reach), int(mcx + reach) + 1
    score, scale, dx, dy = register(o_mask, emblem_only[my0:my1, mx0:mx1], orad / mrad)
    # crop -> frame: p_word = (p_mono - crop origin) * scale + offset + emblem origin
    tx = dx + ex0 - mx0 * scale
    ty = dy + ey0 - my0 * scale

    def place(curves):
        return [moved(c, scale, tx, ty) for c in curves]

    ring, kanji, tagline = place(ring), place(kanji), place(tagline)
    cx, cy = mcx * scale + tx, mcy * scale + ty
    line_cx, line_cy = lcx * scale + tx, lcy * scale + ty

    # The radius everything is measured by: the farthest the emblem reaches from its centre.
    reach_pts = np.array([p for c in ring for p in polygon(c)])
    radius = float(np.hypot(reach_pts[:, 0] - cx, reach_pts[:, 1] - cy).max())
    line_pts = np.array([p for c in tagline for p in polygon(c)])
    line_reach = float(np.hypot(line_pts[:, 0] - line_cx, line_pts[:, 1] - line_cy).max())

    # --- Check the result against the wordmark as the deck shows it. ---
    drawn = raster(letters + ring + kanji, w, h)
    seen = word > 0.5
    overlap = float((drawn & seen).sum()) / float((drawn | seen).sum())

    def boxof(curves, pad=0.0):
        b = [bbox(c) for c in curves]
        x0 = min(v[0] for v in b) - pad
        y0 = min(v[1] for v in b) - pad
        x1 = max(v[2] for v in b) + pad
        y1 = max(v[3] for v in b) + pad
        return [round(float(v), 1) for v in (x0, y0, x1 - x0, y1 - y0)]

    half = line_reach + 3
    monogram_box = [round(float(v), 1) for v in (line_cx - half, line_cy - half, 2 * half, 2 * half)]

    lines = [
        "/**",
        " * NURION logo, as vector paths.",
        " *",
        " * Generated by scripts/trace-logo.py from the two rasters in the brand deck",
        " * (brand/wordmark-source.png and brand/monogram-source.png). It is a faithful trace, not the",
        " * studio's master artwork: swap this file for the supplied vector files when they are available.",
        " *",
        " * All paths share one coordinate frame (the wordmark raster, in pixels).",
        " */",
        "",
        f"export const LOGO_FRAME = {{ width: {w}, height: {h} }} as const;",
        "",
        "/** Centre of the emblem's ring, and the farthest the emblem reaches from it, in the logo frame. */",
        f"export const LOGO_ENSO = {{ cx: {cx:.2f}, cy: {cy:.2f}, r: {radius:.2f} }} as const;",
        "",
        "/** Centre the monogram's line is set around, and turns about. */",
        f"export const LOGO_SEAL = {{ cx: {line_cx:.2f}, cy: {line_cy:.2f}, r: {line_reach:.2f} }} as const;",
        "",
        "/** [x, y, width, height] boxes for cropping the frame to one part of the logo. */",
        "export const LOGO_BOX = {",
        f"  wordmark: {boxof(letters + ring, 2)},",
        f"  symbol: {boxof(ring, 3)},",
        f"  kanji: {boxof(kanji, 1)},",
        f"  monogram: {monogram_box},",
        "} as const;",
        "",
        "/** The open ring with its two leaves: the O of the wordmark. */",
        f'export const LOGO_RING =\n  "{to_d(ring)}";',
        "",
        "/** 再生 (saisei), the two characters held inside the ring. */",
        f'export const LOGO_KANJI =\n  "{to_d(kanji)}";',
        "",
        "/** n u r i · n: the wordmark's letters, without its O. */",
        f'export const LOGO_LETTERS =\n  "{to_d(letters)}";',
        "",
        "/**",
        " * THE BEAUTY OF FEELING WELL, set over the emblem with the dash that leads into it. The monogram",
        " * sets it twice: draw it again turned half way round LOGO_SEAL.",
        " */",
        f'export const LOGO_TAGLINE =\n  "{to_d(tagline)}";',
        "",
    ]
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))

    print(
        f"letters {len(letters)} curves, ring {len(ring)}, kanji {len(kanji)}, tagline {len(tagline)}\n"
        f"monogram ring ({mcx:.1f}, {mcy:.1f}) r {mrad:.1f}; wordmark O ({ocx:.1f}, {ocy:.1f}) r {orad:.1f}\n"
        f"placed at scale {scale:.4f} (radii say {orad / mrad:.4f}), match {score:.4f}; "
        f"centre ({cx:.1f}, {cy:.1f}) reach {radius:.1f}, ring radius {mrad * scale:.1f}\n"
        f"traced wordmark covers the deck's with overlap {overlap:.4f}; "
        f"the line and its half turn cover the monogram's with overlap {twice:.4f} "
        f"(its centre sits {lcx - mcx:+.2f}, {lcy - mcy:+.2f} px from the ring's)",
        file=sys.stderr,
    )
    print(f"wrote {os.path.relpath(OUT)} ({os.path.getsize(OUT) / 1024:.1f} KB)", file=sys.stderr)

    if len(sys.argv) > 1:
        # Red where the trace adds ink, blue where it leaves the deck's ink out, black where they agree.
        check = np.full((h, w, 3), 255, dtype=np.uint8)
        check[drawn & seen] = (0, 0, 0)
        check[drawn & ~seen] = (220, 40, 40)
        check[~drawn & seen] = (40, 80, 220)
        Image.fromarray(check).save(sys.argv[1])
        print(f"wrote {sys.argv[1]}", file=sys.stderr)


if __name__ == "__main__":
    main()
