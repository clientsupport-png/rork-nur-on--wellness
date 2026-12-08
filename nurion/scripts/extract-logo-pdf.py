#!/usr/bin/env python3
"""
Extract the studio's master NURION vector artwork from Adobe Illustrator PDF
(2-page wordmark + standalone emblem such as `nurion logo brown.pdf`, or 3-page
wordmark + monogram + standalone emblem) directly into `src/brand/logo.ts`.

Pages supported:
  2-page PDF:
    Page 1  Wordmark ("nurion", with the open ring, two leaves, and 再生 as the O)
    Page 2  Standalone emblem (higher-precision master copy of the ring, leaves, 再生)
            Existing `LOGO_TAGLINE` in `src/brand/logo.ts` is re-projected onto the
            new emblem centre and radius so `Monogram` stays aligned.
  3-page PDF:
    Page 1  Wordmark
    Page 2  Monogram (the emblem ringed twice by "THE BEAUTY OF FEELING WELL")
    Page 3  Standalone emblem

All emitted paths share one coordinate frame (Page 1's 1080 x 1080 Illustrator
artboard, SVG y-down). The two redundant opposite-winding inner leaf cutouts and
duplicate leaf fills produced by Illustrator are collapsed into a single solid
contour so there is zero antialiasing hairline seam on any renderer.

Usage (from nurion/):
    python3 scripts/extract-logo-pdf.py /path/to/nurion\\ logo\\ brown.pdf
"""
from __future__ import annotations

import math
import os
import re
import struct
import sys
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "src" / "brand" / "logo.ts"
PAGE_HEIGHT = 1080.0
DEFAULT_LOGO_COLOR = "#21140E"


def fmt(n: float) -> str:
    s = f"{n:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("", "-0") else s


def mat_mul(m1: tuple[float, ...], m2: tuple[float, ...]) -> tuple[float, ...]:
    a1, b1, c1, d1, e1, f1 = m1
    a2, b2, c2, d2, e2, f2 = m2
    return (
        a1 * a2 + c1 * b2,
        b1 * a2 + d1 * b2,
        a1 * c2 + c1 * d2,
        b1 * c2 + d1 * d2,
        a1 * e2 + c1 * f2 + e1,
        b1 * e2 + d1 * f2 + f1,
    )


def xform_pdf_to_svg(m: tuple[float, ...], x: float, y: float) -> tuple[float, float]:
    a, b, c, d, e, f = m
    return a * x + c * y + e, PAGE_HEIGHT - (b * x + d * y + f)


def load_pdf_objects(pdf_path: Path) -> dict[int, bytes]:
    data = pdf_path.read_bytes()
    objs: dict[int, bytes] = {}
    for match in re.finditer(rb"(\d+)\s+(\d+)\s+obj\b(.*?)\bendobj", data, re.S):
        objs[int(match.group(1))] = match.group(3)
    return objs


def decompress_stream(obj_body: bytes) -> bytes:
    match = re.search(rb"stream\r?\n(.*?)\r?\n?endstream", obj_body, re.S)
    if not match:
        raise ValueError("PDF object has no stream")
    raw = match.group(1)
    if b"/FlateDecode" in obj_body:
        raw = zlib.decompress(raw)
    return raw


def get_page_streams(objs: dict[int, bytes]) -> list[str]:
    pages: list[tuple[int, bytes]] = []
    for num, body in sorted(objs.items()):
        if re.search(rb"/Type\s*/Page\b(?!s)", body):
            pages.append((num, body))
    streams: list[str] = []
    for _, body in pages:
        m_single = re.search(rb"/Contents\s+(\d+)\s+\d+\s+R", body)
        m_arr = re.search(rb"/Contents\s*\[([^\]]+)\]", body)
        refs: list[int] = []
        if m_single:
            refs = [int(m_single.group(1))]
        elif m_arr:
            refs = [int(x) for x in re.findall(rb"(\d+)\s+\d+\s+R", m_arr.group(1))]
        chunks = [decompress_stream(objs[ref]).decode("latin1", errors="replace") for ref in refs]
        streams.append("\n".join(chunks))
    return streams


def parse_page_stream(txt: str):
    """Parse a PDF page stream into SVG-space paths and PDF-space text glyphs."""
    tokens = re.findall(r"\([^)]*\)|/[^\s/\[\]()<>]+|[\[\]]|[^\s/\[\]()<>]+", txt)
    stack: list[tuple[float, ...]] = [(1.0, 0.0, 0.0, 1.0, 0.0, 0.0)]
    paths = []  # list of (kind, subpaths, line_width)
    texts = []  # list of (text, tm)
    cur_subs = []
    cur: list[tuple] = []
    args: list[str] = []
    cur_lw = 1.0
    cur_tm = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)

    for tok in tokens:
        if tok == "q":
            stack.append(stack[-1])
            args.clear()
        elif tok == "Q":
            if len(stack) > 1:
                stack.pop()
            args.clear()
        elif tok == "cm":
            stack[-1] = mat_mul(stack[-1], tuple(float(v) for v in args[-6:]))
            args.clear()
        elif tok == "w":
            cur_lw = float(args[-1])
            args.clear()
        elif tok == "m":
            if len(cur) > 1:
                cur_subs.append(cur)
            cur = [("M", xform_pdf_to_svg(stack[-1], float(args[-2]), float(args[-1])))]
            args.clear()
        elif tok == "l":
            cur.append(("L", xform_pdf_to_svg(stack[-1], float(args[-2]), float(args[-1]))))
            args.clear()
        elif tok == "c":
            p1 = xform_pdf_to_svg(stack[-1], float(args[-6]), float(args[-5]))
            p2 = xform_pdf_to_svg(stack[-1], float(args[-4]), float(args[-3]))
            p3 = xform_pdf_to_svg(stack[-1], float(args[-2]), float(args[-1]))
            cur.append(("C", p1, p2, p3))
            args.clear()
        elif tok == "h":
            if cur and cur[-1][0] != "Z":
                cur.append(("Z",))
            args.clear()
        elif tok == "re":
            if len(cur) > 1:
                cur_subs.append(cur)
            cur = []
            x, y, w, h = (float(v) for v in args[-4:])
            p0 = xform_pdf_to_svg(stack[-1], x, y)
            p1 = xform_pdf_to_svg(stack[-1], x + w, y)
            p2 = xform_pdf_to_svg(stack[-1], x + w, y + h)
            p3 = xform_pdf_to_svg(stack[-1], x, y + h)
            cur_subs.append([("M", p0), ("L", p1), ("L", p2), ("L", p3), ("Z",)])
            args.clear()
        elif tok in ("W", "W*"):
            args.clear()
        elif tok == "n":
            cur_subs.clear()
            cur = []
            args.clear()
        elif tok in ("f", "F", "f*", "S", "s"):
            if len(cur) > 1:
                if tok in ("f", "F", "f*", "s") and cur[-1][0] != "Z":
                    cur.append(("Z",))
                cur_subs.append(cur)
            cur = []
            if cur_subs:
                kind = "fill" if tok in ("f", "F", "f*") else "stroke"
                paths.append((kind, list(cur_subs), cur_lw))
            cur_subs.clear()
            args.clear()
        elif tok == "Tm":
            cur_tm = tuple(float(v) for v in args[-6:])
            args.clear()
        elif tok == "Tj":
            texts.append((args[-1][1:-1], cur_tm))
            args.clear()
        elif tok in (
            "k", "K", "rg", "RG", "g", "G", "gs", "BDC", "EMC", "BT", "ET", "Tf",
            "Tc", "Tw", "Tz", "TL", "Ts", "Tr", "Td", "TD", "T*", "TJ",
        ):
            args.clear()
        else:
            args.append(tok)

    return paths, texts


def parse_embedded_ttf(objs: dict[int, bytes]):
    """Find and parse the embedded TrueType FontFile2 stream."""
    ttf_bytes = None
    for body in objs.values():
        m = re.search(rb"/FontFile2\s+(\d+)\s+\d+\s+R", body)
        if m:
            ttf_bytes = decompress_stream(objs[int(m.group(1))])
            break
    if ttf_bytes is None:
        raise ValueError("No embedded TrueType FontFile2 found")

    _, num_tables = struct.unpack_from(">IH", ttf_bytes, 0)
    tables: dict[str, tuple[int, int]] = {}
    for i in range(num_tables):
        tag, _, off, length = struct.unpack_from(">4sIII", ttf_bytes, 12 + i * 16)
        tables[tag.decode("latin1")] = (off, length)

    head_off = tables["head"][0]
    units_per_em = struct.unpack_from(">H", ttf_bytes, head_off + 18)[0]
    loca_fmt = struct.unpack_from(">h", ttf_bytes, head_off + 50)[0]
    num_glyphs = struct.unpack_from(">H", ttf_bytes, tables["maxp"][0] + 4)[0]

    loca_off = tables["loca"][0]
    if loca_fmt == 0:
        offsets = [struct.unpack_from(">H", ttf_bytes, loca_off + 2 * i)[0] * 2 for i in range(num_glyphs + 1)]
    else:
        offsets = [struct.unpack_from(">I", ttf_bytes, loca_off + 4 * i)[0] for i in range(num_glyphs + 1)]

    cmap_off = tables["cmap"][0]
    _, num_sub = struct.unpack_from(">HH", ttf_bytes, cmap_off)
    char_to_gid: dict[int, int] = {}
    for i in range(num_sub):
        _, _, sub_off = struct.unpack_from(">HHI", ttf_bytes, cmap_off + 4 + i * 8)
        abs_off = cmap_off + sub_off
        fmt_id = struct.unpack_from(">H", ttf_bytes, abs_off)[0]
        if fmt_id == 4:
            _, _, seg_count_x2 = struct.unpack_from(">HHH", ttf_bytes, abs_off + 2)
            seg_count = seg_count_x2 // 2
            end_codes = struct.unpack_from(f">{seg_count}H", ttf_bytes, abs_off + 14)
            start_codes = struct.unpack_from(f">{seg_count}H", ttf_bytes, abs_off + 16 + 2 * seg_count)
            id_deltas = struct.unpack_from(f">{seg_count}h", ttf_bytes, abs_off + 16 + 4 * seg_count)
            id_ro_pos = abs_off + 16 + 6 * seg_count
            id_ros = struct.unpack_from(f">{seg_count}H", ttf_bytes, id_ro_pos)
            for s in range(seg_count):
                if start_codes[s] == 0xFFFF:
                    continue
                for cp in range(start_codes[s], end_codes[s] + 1):
                    if id_ros[s] == 0:
                        gid = (cp + id_deltas[s]) & 0xFFFF
                    else:
                        addr = id_ro_pos + 2 * s + id_ros[s] + 2 * (cp - start_codes[s])
                        g = struct.unpack_from(">H", ttf_bytes, addr)[0]
                        gid = (g + id_deltas[s]) & 0xFFFF if g != 0 else 0
                    if gid:
                        char_to_gid[cp] = gid

    glyf_off = tables["glyf"][0]
    glyph_contours: dict[int, list[list[tuple[float, float, bool]]]] = {}
    for gid in range(num_glyphs):
        g0, g1 = offsets[gid], offsets[gid + 1]
        if g0 == g1:
            glyph_contours[gid] = []
            continue
        pos = glyf_off + g0
        n_contours = struct.unpack_from(">h", ttf_bytes, pos)[0]
        if n_contours <= 0:
            glyph_contours[gid] = []
            continue
        pos += 10
        end_pts = struct.unpack_from(f">{n_contours}H", ttf_bytes, pos)
        pos += 2 * n_contours
        inst_len = struct.unpack_from(">H", ttf_bytes, pos)[0]
        pos += 2 + inst_len
        n_pts = end_pts[-1] + 1
        flags: list[int] = []
        while len(flags) < n_pts:
            f = ttf_bytes[pos]
            pos += 1
            flags.append(f)
            if f & 8:
                rep = ttf_bytes[pos]
                pos += 1
                flags.extend([f] * rep)
        xs: list[int] = []
        x = 0
        for f in flags:
            if f & 2:
                dx = ttf_bytes[pos]
                pos += 1
                x += dx if (f & 16) else -dx
            elif not (f & 16):
                dx = struct.unpack_from(">h", ttf_bytes, pos)[0]
                pos += 2
                x += dx
            xs.append(x)
        ys: list[int] = []
        y = 0
        for f in flags:
            if f & 4:
                dy = ttf_bytes[pos]
                pos += 1
                y += dy if (f & 32) else -dy
            elif not (f & 32):
                dy = struct.unpack_from(">h", ttf_bytes, pos)[0]
                pos += 2
                y += dy
            ys.append(y)
        contours = []
        start = 0
        for ep in end_pts:
            contours.append([(xs[k] / units_per_em, ys[k] / units_per_em, bool(flags[k] & 1)) for k in range(start, ep + 1)])
            start = ep + 1
        glyph_contours[gid] = contours

    return char_to_gid, glyph_contours


def ttf_contour_to_cubic_subpath(
    contour: list[tuple[float, float, bool]],
    map_pt,
) -> list[tuple]:
    """Convert a TrueType quadratic contour to cubic Bézier SVG commands."""
    n = len(contour)
    if n == 0:
        return []
    # Find starting on-curve point
    on_indices = [i for i, p in enumerate(contour) if p[2]]
    if not on_indices:
        # All off-curve: start at midpoint between last and first
        p0 = ((contour[-1][0] + contour[0][0]) / 2, (contour[-1][1] + contour[0][1]) / 2)
        ordered = contour
    else:
        first = on_indices[0]
        ordered = contour[first:] + contour[:first]
        p0 = (ordered[0][0], ordered[0][1])
        ordered = ordered[1:]

    cur = map_pt(*p0)
    cmds: list[tuple] = [("M", cur)]

    def emit_quad(ctrl_xy: tuple[float, float], end_xy: tuple[float, float]):
        nonlocal cur
        q1 = map_pt(*ctrl_xy)
        q2 = map_pt(*end_xy)
        # Elevate quadratic (cur, q1, q2) to exact cubic (cur, c1, c2, q2)
        c1 = (cur[0] + (2.0 / 3.0) * (q1[0] - cur[0]), cur[1] + (2.0 / 3.0) * (q1[1] - cur[1]))
        c2 = (q2[0] + (2.0 / 3.0) * (q1[0] - q2[0]), q2[1] + (2.0 / 3.0) * (q1[1] - q2[1]))
        cmds.append(("C", c1, c2, q2))
        cur = q2

    i = 0
    while i < len(ordered):
        px, py, on = ordered[i]
        if on:
            pt = map_pt(px, py)
            cmds.append(("L", pt))
            cur = pt
            i += 1
        else:
            # Off-curve point
            if i + 1 < len(ordered):
                nx, ny, next_on = ordered[i + 1]
                if next_on:
                    emit_quad((px, py), (nx, ny))
                    i += 2
                else:
                    emit_quad((px, py), ((px + nx) / 2, (py + ny) / 2))
                    i += 1
            else:
                emit_quad((px, py), p0)
                i += 1

    if ordered and ordered[-1][2]:
        pt = map_pt(*p0)
        if math.hypot(pt[0] - cur[0], pt[1] - cur[1]) > 1e-4:
            cmds.append(("L", pt))
    cmds.append(("Z",))
    return cmds


def transform_subpaths(subs, scale: float, tx: float, ty: float):
    out = []
    for sub in subs:
        new_sub = []
        for cmd in sub:
            op = cmd[0]
            if op == "Z":
                new_sub.append(("Z",))
            else:
                pts = tuple((p[0] * scale + tx, p[1] * scale + ty) for p in cmd[1:])
                new_sub.append((op,) + pts)
        out.append(new_sub)
    return out


def sample_subpaths(subs, steps: int = 24) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = []
    for sub in subs:
        cur = (0.0, 0.0)
        for cmd in sub:
            op = cmd[0]
            if op == "M":
                cur = cmd[1]
                pts.append(cur)
            elif op == "L":
                cur = cmd[1]
                pts.append(cur)
            elif op == "C":
                p0, p1, p2, p3 = cur, cmd[1], cmd[2], cmd[3]
                for k in range(1, steps + 1):
                    t = k / steps
                    mt = 1.0 - t
                    pts.append((
                        mt**3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t**3 * p3[0],
                        mt**3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t**3 * p3[1],
                    ))
                cur = p3
    return pts


def bbox(subs) -> tuple[float, float, float, float]:
    pts = sample_subpaths(subs)
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def subs_to_d(subs) -> str:
    """Serialize subpaths using absolute M, relative c/l, and z for compact SVG and build-icons.py."""
    out: list[str] = []
    for sub in subs:
        cur = (0.0, 0.0)
        for cmd in sub:
            op = cmd[0]
            if op == "M":
                x, y = cmd[1]
                out.append(f"M{fmt(x)} {fmt(y)}")
                cur = (x, y)
            elif op == "L":
                x, y = cmd[1]
                out.append(f"L{fmt(x)} {fmt(y)}")
                cur = (x, y)
            elif op == "C":
                p1, p2, p3 = cmd[1], cmd[2], cmd[3]
                out.append(
                    f"C{fmt(p1[0])} {fmt(p1[1])} {fmt(p2[0])} {fmt(p2[1])} {fmt(p3[0])} {fmt(p3[1])}"
                )
                cur = p3
            elif op == "Z":
                out.append("Z")
    return "".join(out)


def parse_svg_path_to_subs(d: str):
    """Parse absolute M/L/C/Z SVG path data back into internal subpath commands."""
    toks = re.findall(r"[MLCZ]|-?(?:\d+\.?\d*|\.\d+)", d)
    subs = []
    cur_sub = []
    i = 0
    while i < len(toks):
        tok = toks[i]
        if tok == "M":
            if cur_sub:
                subs.append(cur_sub)
            cur_sub = [("M", (float(toks[i + 1]), float(toks[i + 2])))]
            i += 3
        elif tok == "L":
            cur_sub.append(("L", (float(toks[i + 1]), float(toks[i + 2]))))
            i += 3
        elif tok == "C":
            p1 = (float(toks[i + 1]), float(toks[i + 2]))
            p2 = (float(toks[i + 3]), float(toks[i + 4]))
            p3 = (float(toks[i + 5]), float(toks[i + 6]))
            cur_sub.append(("C", p1, p2, p3))
            i += 7
        elif tok == "Z":
            cur_sub.append(("Z",))
            subs.append(cur_sub)
            cur_sub = []
            i += 1
        else:
            raise ValueError(f"Unexpected SVG path token: {tok!r}")
    if cur_sub:
        subs.append(cur_sub)
    return subs


def read_existing_tagline(ts_path: Path):
    """Read existing LOGO_TAGLINE, LOGO_ENSO, and LOGO_SEAL from logo.ts for 2-page PDFs."""
    src = ts_path.read_text(encoding="utf-8")
    m_enso = re.search(r"LOGO_ENSO\s*=\s*\{\s*cx:\s*([\d.-]+),\s*cy:\s*([\d.-]+),\s*r:\s*([\d.-]+)\s*\}", src)
    m_seal = re.search(r"LOGO_SEAL\s*=\s*\{\s*cx:\s*([\d.-]+),\s*cy:\s*([\d.-]+),\s*r:\s*([\d.-]+)\s*\}", src)
    m_tag = re.search(r'LOGO_TAGLINE\s*=\s*"([^"]+)"', src)
    if not (m_enso and m_seal and m_tag):
        raise ValueError("Existing logo.ts is missing LOGO_ENSO, LOGO_SEAL, or LOGO_TAGLINE")
    old_enso = tuple(float(v) for v in m_enso.groups())
    old_seal = tuple(float(v) for v in m_seal.groups())
    old_subs = parse_svg_path_to_subs(m_tag.group(1))
    return old_enso, old_seal, old_subs


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/extract-logo-pdf.py <path-to-logo.pdf>", file=sys.stderr)
        sys.exit(1)

    pdf_path = Path(sys.argv[1])
    objs = load_pdf_objects(pdf_path)
    streams = get_page_streams(objs)
    if len(streams) not in (2, 3):
        raise ValueError(f"Expected 2 or 3 pages in logo PDF, found {len(streams)}")

    p1_paths, _ = parse_page_stream(streams[0])
    emblem_stream = streams[1] if len(streams) == 2 else streams[2]
    emblem_paths, _ = parse_page_stream(emblem_stream)

    # Page 1 paths:
    #   0: open ring + 2 leaves (3 subpaths: 2 inner leaf cutouts + 1 outer silhouette)
    #   1: 再 (5 subpaths: 4 inner window rects + 1 outer contour)
    #   2: 生 (1 subpath)
    #   3, 4: duplicate inner leaf plugs (cancel out the 2 cutouts in path 0)
    #   5, 6, 7, 8, 9: letters r, u, n, n, i
    ring_p1 = [p1_paths[0][1][-1]]  # outer silhouette only -> zero inner leaf seam
    letters_p1 = []
    for idx in (7, 6, 5, 9, 8):  # left-to-right order: n, u, r, i, n
        letters_p1.extend(p1_paths[idx][1])

    # Use the standalone emblem page's higher-precision master artwork mapped onto Page 1's emblem box
    ring_hi_raw = [emblem_paths[0][1][-1]]
    kanji_hi_raw = emblem_paths[1][1] + emblem_paths[2][1]
    b1 = bbox(ring_p1)
    b_hi = bbox(ring_hi_raw)
    s_hi_to_1 = ((b1[2] - b1[0]) / (b_hi[2] - b_hi[0]) + (b1[3] - b1[1]) / (b_hi[3] - b_hi[1])) / 2.0
    tx_hi = (b1[0] + b1[2]) / 2.0 - ((b_hi[0] + b_hi[2]) / 2.0) * s_hi_to_1
    ty_hi = (b1[1] + b1[3]) / 2.0 - ((b_hi[1] + b_hi[3]) / 2.0) * s_hi_to_1

    ring_subs = transform_subpaths(ring_hi_raw, s_hi_to_1, tx_hi, ty_hi)
    kanji_subs = transform_subpaths(kanji_hi_raw, s_hi_to_1, tx_hi, ty_hi)

    # Compute emblem bounding box and enso centre/radius first
    pad = 1.5
    wb = bbox(letters_p1 + ring_subs + kanji_subs)
    sb = bbox(ring_subs + kanji_subs)
    kb = bbox(kanji_subs)

    enso_cx = (sb[0] + sb[2]) / 2.0
    enso_cy = (sb[1] + sb[3]) / 2.0
    ring_pts = sample_subpaths(ring_subs)
    enso_r = max(math.hypot(x - enso_cx, y - enso_cy) for x, y in ring_pts)

    if len(streams) == 3:
        p2_paths, p2_texts = parse_page_stream(streams[1])
        # Page 2 -> map onto Page 1's emblem frame
        ring_p2_raw = [p2_paths[2][1][-1]]
        b2 = bbox(ring_p2_raw)
        s2_to_1 = ((b1[2] - b1[0]) / (b2[2] - b2[0]) + (b1[3] - b1[1]) / (b2[3] - b2[1])) / 2.0
        tx2 = (b1[0] + b1[2]) / 2.0 - ((b2[0] + b2[2]) / 2.0) * s2_to_1
        ty2 = (b1[1] + b1[3]) / 2.0 - ((b2[1] + b2[3]) / 2.0) * s2_to_1

        # Extract Page 2 top half of circular text (first 26 glyphs: "THE BEAUTY OF FEELING WELL")
        # plus the left horizontal divider bar (converted from 3pt stroke to a filled rectangle).
        char_to_gid, glyph_contours = parse_embedded_ttf(objs)
        tagline_subs = []
        for ch, tm in p2_texts[:26]:
            if not ch or ch == " ":
                continue
            gid = char_to_gid.get(ord(ch))
            if gid is None:
                continue
            a, b, c, d, e, f = tm

            def map_glyph_pt(gx: float, gy: float, _tm=(a, b, c, d, e, f)):
                pa, pb, pc, pd, pe, pf = _tm
                ux = pa * gx + pc * gy + pe
                uy = PAGE_HEIGHT - (pb * gx + pd * gy + pf)
                return ux * s2_to_1 + tx2, uy * s2_to_1 + ty2

            for contour in glyph_contours[gid]:
                sub = ttf_contour_to_cubic_subpath(contour, map_glyph_pt)
                if sub:
                    tagline_subs.append(sub)

        # Left divider bar from Page 2 (stroke width 3pt -> filled rect)
        bar_pts = p2_paths[0][1][0]
        bar_x0 = min(bar_pts[0][1][0], bar_pts[1][1][0])
        bar_x1 = max(bar_pts[0][1][0], bar_pts[1][1][0])
        bar_y = bar_pts[0][1][1]
        half_w = p2_paths[0][2] / 2.0
        bar_rect = [
            ("M", (bar_x0 * s2_to_1 + tx2, (bar_y - half_w) * s2_to_1 + ty2)),
            ("L", (bar_x1 * s2_to_1 + tx2, (bar_y - half_w) * s2_to_1 + ty2)),
            ("L", (bar_x1 * s2_to_1 + tx2, (bar_y + half_w) * s2_to_1 + ty2)),
            ("L", (bar_x0 * s2_to_1 + tx2, (bar_y + half_w) * s2_to_1 + ty2)),
            ("Z",),
        ]
        tagline_subs.append(bar_rect)

        # Seal centre: exact rotational centre of the 52 circular glyphs on Page 2, mapped to Page 1
        tm_first = p2_texts[0][1]
        tm_pair = p2_texts[26][1]
        seal_cx_p2 = (tm_first[4] + tm_pair[4]) / 2.0
        seal_cy_p2 = PAGE_HEIGHT - (tm_first[5] + tm_pair[5]) / 2.0
        seal_cx = seal_cx_p2 * s2_to_1 + tx2
        seal_cy = seal_cy_p2 * s2_to_1 + ty2
        page_summary = "3 pages: wordmark, monogram, and standalone emblem"
    else:
        # 2-page PDF (wordmark + standalone emblem): re-project existing circular tagline onto new emblem
        old_enso, old_seal, old_tag_subs = read_existing_tagline(OUT)
        old_cx, old_cy, old_r = old_enso
        scale_tag = enso_r / old_r
        tx_tag = enso_cx - old_cx * scale_tag
        ty_tag = enso_cy - old_cy * scale_tag
        tagline_subs = transform_subpaths(old_tag_subs, scale_tag, tx_tag, ty_tag)
        seal_cx = old_seal[0] * scale_tag + tx_tag
        seal_cy = old_seal[1] * scale_tag + ty_tag
        page_summary = "2 pages: wordmark and standalone emblem"

    tag_pts = sample_subpaths(tagline_subs)
    seal_r = max(math.hypot(x - seal_cx, y - seal_cy) for x, y in tag_pts) + pad
    monogram_box = (seal_cx - seal_r, seal_cy - seal_r, seal_r * 2.0, seal_r * 2.0)

    wordmark_box = (wb[0] - pad, wb[1] - pad, (wb[2] - wb[0]) + 2 * pad, (wb[3] - wb[1]) + 2 * pad)
    symbol_box = (sb[0] - pad, sb[1] - pad, (sb[2] - sb[0]) + 2 * pad, (sb[3] - sb[1]) + 2 * pad)
    kanji_box = (kb[0] - pad, kb[1] - pad, (kb[2] - kb[0]) + 2 * pad, (kb[3] - kb[1]) + 2 * pad)

    ts = f'''/**
 * NURION logo, as native vector paths.
 *
 * Extracted directly by scripts/extract-logo-pdf.py from the studio's master
 * Adobe Illustrator artwork (`{pdf_path.name}`, {page_summary}).
 *
 * All paths share one coordinate frame (Page 1's 1080 x 1080 artboard).
 */

export const LOGO_FRAME = {{ width: 1080, height: 1080 }} as const;

/** Signature deep espresso brown colour from `nurion logo brown.pdf`. */
export const LOGO_COLOR = "{DEFAULT_LOGO_COLOR}" as const;

/** Centre of the emblem's ring, and the farthest the emblem reaches from it, in the logo frame. */
export const LOGO_ENSO = {{ cx: {enso_cx:.2f}, cy: {enso_cy:.2f}, r: {enso_r:.2f} }} as const;

/** Centre the monogram's line is set around, and turns about. */
export const LOGO_SEAL = {{ cx: {seal_cx:.2f}, cy: {seal_cy:.2f}, r: {seal_r:.2f} }} as const;

/** [x, y, width, height] boxes for cropping the frame to one part of the logo. */
export const LOGO_BOX = {{
  wordmark: [{wordmark_box[0]:.1f}, {wordmark_box[1]:.1f}, {wordmark_box[2]:.1f}, {wordmark_box[3]:.1f}],
  symbol: [{symbol_box[0]:.1f}, {symbol_box[1]:.1f}, {symbol_box[2]:.1f}, {symbol_box[3]:.1f}],
  kanji: [{kanji_box[0]:.1f}, {kanji_box[1]:.1f}, {kanji_box[2]:.1f}, {kanji_box[3]:.1f}],
  monogram: [{monogram_box[0]:.1f}, {monogram_box[1]:.1f}, {monogram_box[2]:.1f}, {monogram_box[3]:.1f}],
}} as const;

/** The open ring with its two leaves: the O of the wordmark. */
export const LOGO_RING =
  "{subs_to_d(ring_subs)}";

/** 再生 (saisei), the two characters held inside the ring. */
export const LOGO_KANJI =
  "{subs_to_d(kanji_subs)}";

/** n u r i · n: the wordmark's letters, without its O. */
export const LOGO_LETTERS =
  "{subs_to_d(letters_p1)}";

/**
 * THE BEAUTY OF FEELING WELL, set over the emblem with the divider bar that leads into it.
 * The monogram draws this path twice, the second turned 180° around LOGO_SEAL.
 */
export const LOGO_TAGLINE =
  "{subs_to_d(tagline_subs)}";
'''

    OUT.write_text(ts, encoding="utf-8")
    lockup_h = wordmark_box[3] * (1.0 + 0.34 + 0.058)
    print(f"Wrote {OUT} ({len(ts) / 1024:.1f} KB)")
    print(f"  wordmark: {wordmark_box[0]:.1f}, {wordmark_box[1]:.1f}, {wordmark_box[2]:.1f}, {wordmark_box[3]:.1f} (ratio {wordmark_box[2]/wordmark_box[3]:.4f})")
    print(f"  lockup:   {wordmark_box[2]:.1f} / {lockup_h:.1f}")
    print(f"  symbol:   {symbol_box[0]:.1f}, {symbol_box[1]:.1f}, {symbol_box[2]:.1f}, {symbol_box[3]:.1f} (ratio {symbol_box[2]/symbol_box[3]:.4f})")
    print(f"  kanji:    {kanji_box[0]:.1f}, {kanji_box[1]:.1f}, {kanji_box[2]:.1f}, {kanji_box[3]:.1f}")
    print(f"  monogram: {monogram_box[0]:.1f}, {monogram_box[1]:.1f}, {monogram_box[2]:.1f}, {monogram_box[3]:.1f}")
    print(f"  enso:     cx={enso_cx:.2f}, cy={enso_cy:.2f}, r={enso_r:.2f}")
    print(f"  seal:     cx={seal_cx:.2f}, cy={seal_cy:.2f}, r={seal_r:.2f}")


if __name__ == "__main__":
    main()
