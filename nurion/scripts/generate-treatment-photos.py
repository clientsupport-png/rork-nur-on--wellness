#!/usr/bin/env python3
"""Generate treatment images into a scratch directory; install only reviewed crops."""

import argparse
import json
import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parents[1]
VERSION = 'treatment-v2'
PAIRS = ((720, '', 88), (360, '-sm', 84))
BASE = (
    'Editorial healthcare and wellness photography, not an ad or diagram. Bright natural window daylight, clear real textures, '
    'warm off-white with a vivid but tasteful accent color unique to each scene, contemporary Indian wellness editorial. '
    'Fictional adult subjects, candid and anatomically natural, comfortably clothed or modestly draped. '
    'Illustrative, not a depiction of any actual clinic or named device model. Focus on the requested defining activity or tool, '
    'close enough to be legible on a phone. Keep the defining detail centered in the central square of each portrait, with visual breathing room. '
    'Do not add unrequested tools, steps, products, brands, claims, before/after, needles in skin, blood, wounds, smoke or beams. '
    'No text except when a single generic product label is explicitly requested.'
)


def briefs():
    return [batch for path in sorted((ROOT / 'scripts').glob('treatment-briefs-*.json'))
            for batch in json.loads(path.read_text())]


def generate(batch, work, subject=None, direction=''):
    rows = briefs()[batch - 1] if batch else [next(row for group in briefs() for row in group if row[0] == subject)]
    name = f'batch-{batch:02}' if batch else subject
    if len(rows) == 4:
        layout = (
            'Four separate photographic exposures in an exact edge-to-edge 2-by-2 grid, four equally sized portrait rectangles. '
            'Hard straight boundaries at exactly 50 percent horizontally and vertically, no borders, no gaps, no shared objects. '
            'Do not let features from one cell appear in another. Here are the four independent frames: '
        )
        scene = ' '.join(f'{position}: {brief}' for position, (_, brief) in zip(
            ('TOP LEFT', 'TOP RIGHT', 'BOTTOM LEFT', 'BOTTOM RIGHT'), rows))
        size = '1536x2432'
    else:
        layout = 'One vertical photograph, one frame, not a collage. '
        scene = rows[0][1]
        size = '768x1216'
    prompt = f'{layout}{BASE} {scene} {direction}'
    result = subprocess.run([
        'rork', 'ai', 'image', '--name', f'nurion_treatment_{name}', '--size', size, '--opaque',
        '-o', str(work / f'{name}.png'), prompt,
    ], capture_output=True, text=True, check=False)
    print(result.stdout, end='', flush=True)
    if result.returncode:
        raise SystemExit(result.stderr or result.returncode)
    saved = re.search(r'^Saved (.+) \(\d+×\d+,', result.stdout, re.M)
    if not saved:
        raise ValueError('The generator did not report a saved path.')
    with Image.open(saved[1]) as image:
        cells = 2 if len(rows) == 4 else 1
        width, height = image.width // cells, image.height // cells
        for index, (slug, _) in enumerate(rows):
            left, top = index % cells * width, index // cells * height
            inset = 20 if cells == 2 else 0
            frame = image.crop((left + inset, top + inset, left + width - inset, top + height - inset)).convert('RGB')
            for target, suffix, quality in PAIRS:
                ImageOps.fit(frame, (target, target * 8 // 5), Image.Resampling.LANCZOS).save(
                    work / f'service-{slug}-{VERSION}{suffix}.webp', quality=quality, method=6,
                )


def review(work, start, end, mobile=False):
    rows = [row for batch in briefs()[start - 1:end] for row in batch]
    image_size = (220, 176) if mobile else (176, 282)
    row_height = image_size[1] + 34
    sheet = Image.new('RGB', (4 * 240, ((len(rows) + 3) // 4) * row_height), '#f4efe8')
    draw = ImageDraw.Draw(sheet)
    for index, (slug, _) in enumerate(rows):
        x, y = (index % 4) * 240, (index // 4) * row_height
        crop = work / f'service-{slug}-{VERSION}-sm.webp'
        if crop.exists():
            with Image.open(crop) as image:
                frame = ImageOps.fit(image, image_size) if mobile else ImageOps.contain(image, image_size)
                sheet.paste(frame, (x + (240 - frame.width) // 2, y + 5))
        draw.text((x + 8, y + image_size[1] + 9), slug, fill='#201a17')
    mode = '-mobile' if mobile else ''
    path = work / f'review-{start:02}-{end:02}{mode}.jpg'
    sheet.save(path, quality=90)
    print(path)


def install(work, slugs):
    if not slugs:
        slugs = [slug for batch in briefs() for slug, _ in batch]
    paths = [work / f'service-{slug}-{VERSION}{suffix}.webp' for slug in slugs for _, suffix, _ in PAIRS]
    for path in paths:
        with Image.open(path) as image:
            expected = (360, 576) if path.name.endswith('-sm.webp') else (720, 1152)
            if image.size != expected or image.format != 'WEBP':
                raise ValueError(f'Wrong media format or size: {path}')
    for path in paths:
        shutil.copy2(path, ROOT / 'public' / 'images' / path.name)
    print(f'Installed {len(slugs)} treatment images, each with a smaller WebP.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('work', type=Path)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument('--batch', type=int, choices=range(1, 17))
    action.add_argument('--single')
    action.add_argument('--review', type=int, nargs=2)
    action.add_argument('--install', nargs='*')
    parser.add_argument('--direction', default='')
    parser.add_argument('--mobile', action='store_true', help='Review the center crop used on mobile service pages.')
    args = parser.parse_args()
    if args.review:
        review(args.work, *args.review, mobile=args.mobile)
    elif args.install is not None:
        install(args.work, args.install)
    else:
        args.work.mkdir(parents=True, exist_ok=True)
        generate(args.batch, args.work, args.single, args.direction)
