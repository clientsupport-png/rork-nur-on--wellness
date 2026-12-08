#!/usr/bin/env python3
"""Export responsive images from the supplied NURION BRANDING.pdf (requires PyMuPDF and Pillow).

Usage: python scripts/extract-deck-images.py "/path/to/NURION BRANDING.pdf"
"""
import argparse
from io import BytesIO
from pathlib import Path

import pymupdf
from PIL import Image

# PDF page and embedded image reference. Use the artwork, not the slide or its text.
IMAGES = {
    "deck-facade": (11, 87, 900),
    "deck-treatment-single": (8, 74, 676),
    "deck-treatment-blush": (10, 83, 676),
    "deck-movement": (7, 65, 460),
    "deck-treatment-twin": (9, 79, 900),
    "deck-bottle": (4, 43, 540),
    "deck-mat": (4, 42, 676),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path)
    args = parser.parse_args()
    out = Path(__file__).resolve().parents[1] / "public" / "images"
    with pymupdf.open(args.pdf) as deck:
        for name, (page, xref, small_width) in IMAGES.items():
            if not any(image[0] == xref for image in deck[page - 1].get_images()):
                raise ValueError(f"Image {xref} not found on page {page} of this deck")
            with Image.open(BytesIO(deck.extract_image(xref)["image"])) as source:
                image = source.convert("RGB")
                small = image.resize((small_width, round(image.height * small_width / image.width)), Image.Resampling.LANCZOS)
                for suffix, variant in (("", image), ("-sm", small)):
                    path = out / f"{name}{suffix}.webp"
                    variant.save(path, "WEBP", quality=86, method=6)
                    print(f"{path.name}: {variant.width}×{variant.height}, {path.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
