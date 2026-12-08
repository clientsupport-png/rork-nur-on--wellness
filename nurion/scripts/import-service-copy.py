#!/usr/bin/env python3
"""Import public website copy from NURION_Complete_Service_Copy_One_Master.docx.pdf.

Usage (requires pypdf): python3 scripts/import-service-copy.py /path/to/master.pdf
The source is kept outside the site: it contains internal drafts and working prices.
"""

import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader


# The public headings, in source order, with stable website anchors.
SECTIONS = """\
facials-peels|Facials & Peels
 hydrafacial|HydraFacial Signature
 hydrafacial-deluxe|HydraFacial Deluxe
 ayurvedic-face-therapy|Ayurvedic Face Therapy
 red-light-facial|Red Light Facial
 microdermabrasion|Dermabrasion / Microdermabrasion
 skin-prp|Skin PRP
 microneedling|Microneedling – Face
 lactic-peel|Lactic Peel
 mandelic-peel|Mandelic Peel
 salicylic-peel|Salicylic Peel
 glycolic-peel|Glycolic Peel
advanced-aesthetics|Advanced Aesthetics
 pico-laser|Pico Laser – Pigmentation
 fractional-erbium-resurfacing|Fractional Er:YAG
 mnrf-microneedling|MNRF
 hifu-targeted-area|HIFU – Targeted Area
 hifu-face|HIFU – Face & Neck
 botox-threads-skin-boosters|Botulinum Toxin
 fillers|Dermal Fillers
 skin-boosters|Skin Boosters
 thread-lift|Thread Lift
 skin-tag-cautery|Cautery – Skin Tags
laser-hair-reduction|Laser Hair Reduction
hair-scalp|Hair & Scalp
 keralight|Keralight Korean Hair Spa
 hair-mist-therapy|Hair Mist Therapy
 spa-mist-ritual|Spa + Mist Ritual
 scalp-analysis|Scalp Analysis
 hair-styling-grooming|Cuts, Colour, Styling & Grooming
 prp-growth-factor|Hair PRP
body-performance|Body Performance
 haguihara-method|Haguihara Lymphatic Drainage
 body-contouring|BodySure Contouring
 body-hifu|Body HIFU
 ems-training|EMS Suit Training
 body-composition-analysis|Body Composition Analysis
 nutrition-follow-up|Nutrition Follow-up
wellness-restoration|Wellness & Restoration
 fir-sauna|Far Infrared Sauna
 cold-plunge|Cold Plunge
 contrast-ritual|Contrast Ritual
ayurveda-holistic|Ayurveda & Holistic
 shirodhara|Shirodhara
 abhyanga|Abhyanga
 shiroabhyanga|Shiroabhyanga
 pottli-therapy|Pottli Therapy (Pinda Sweda)
 marma-therapy|Marma Therapy
 udwarthanam|Udwarthanam
 bamboo-therapy|Bamboo Therapy
 padam-abhyanga|Padam Abhyanga
 localised-basti|Kati / Janu / Griva Basti
 lymphatic-drainage-therapy|Lymphatic Drainage Therapy
 herbal-body-wrap|Herbal Body Wrap
 ayurveda|Ayurveda Consultation
movement-recovery|Movement & Recovery
 pilates|Reformer Pilates – Group
 pilates-8-class-pack|Pilates 8-Class Pack
 pilates-12-class-pack|Pilates 12-Class Pack
 private-pilates|Private Pilates
 yoga|Yoga – Group
 gym-strength|Gym Membership
 prenatal-wellness|Prenatal Wellness 1:1
 postnatal-recovery|Postnatal Recovery 1:1
 physiotherapy-assessment|Physiotherapy Assessment
 physiotherapy-session|Physiotherapy Session
 ballancer|Ballancer Compression
 percussion-therapy|Percussion Therapy
"""

PRIVATE_SECTION = "Before You Decide"
SERVICE_HEADINGS = ("Understanding the Experience", "Your NURÍON Visit", PRIVATE_SECTION)
LASER_HEADINGS = (
    "A More Considered Way to Reduce Unwanted Hair",
    "Understanding Laser Hair Reduction",
    "What Your Visit Involves",
    PRIVATE_SECTION,
)
PUBLIC_CTA = "CTA: Ask About This Experience"
LASER_CTA = "CTA: Request a Laser Consultation"
LASER_AREA_HEADING = "Find Your Treatment Area"
PRICE_ROW = re.compile(r"([^\n]+?) — ₹[\d,]+(?:\. (.+))?")


def unwrap(lines):
    """Remove PDF line breaks while keeping compound hyphens and closed em dashes."""
    result = ""
    for line in lines:
        separator = "" if not result or result.endswith(("-", "—")) or line.startswith("—") else " "
        result += separator + line
    return result


def split_copy(lines, headings):
    boundaries = [lines.index(heading) for heading in headings]
    assert boundaries == sorted(boundaries) and boundaries[0] >= 2
    tagline = lines[0]
    intro = unwrap(lines[1:boundaries[0]])
    sections = [
        {"heading": heading, "text": unwrap(lines[start + 1:end])}
        for heading, start, end in zip(headings, boundaries, boundaries[1:] + [len(lines)])
        if heading != PRIVATE_SECTION
    ]
    assert tagline and intro and all(section["text"] for section in sections)
    return {"tagline": tagline, "intro": intro, "sections": sections}


def parse_laser(lines):
    area_start = lines.index(LASER_AREA_HEADING)
    copy = split_copy(lines[:area_start], LASER_HEADINGS)
    menu_start = next(i for i, line in enumerate(lines) if line.startswith("Below are the areas and prices"))
    row_starts = [i for i in range(menu_start, len(lines)) if PRICE_ROW.fullmatch(lines[i])]
    areas = []
    withheld = []
    for start, end in zip(row_starts, row_starts[1:] + [len(lines)]):
        name, first_line = PRICE_ROW.fullmatch(lines[start]).groups()
        tail = lines[start + 1:end]
        if any(line.startswith("HOLD") for line in tail):
            withheld.append(name)
            continue
        assert first_line, f"Missing description: {name}"
        areas.append({"name": name, "text": unwrap([first_line, *tail])})
    assert withheld == ["Eyebrow", "Mid Brow", "Nose", "Ear"] and len(areas) == 33
    # Keep the suitability sentence between the internal pricing and HOLD notes.
    menu_note = unwrap(lines[menu_start:row_starts[0]])
    suitability = re.search(r"Exact treatment boundaries[^.]+\.", menu_note)
    assert suitability is not None
    return copy, {
        "heading": LASER_AREA_HEADING,
        "intro": unwrap(lines[area_start + 1:menu_start]),
        "suitability": suitability.group(),
        "areas": areas,
    }


def extract(pdf_path):
    reader = PdfReader(pdf_path)
    assert len(reader.pages) == 42, "Review the section boundaries for the revised master PDF."
    # Pages 2–3 are the Begin Here section, excluded from the website.
    lines = [
        line for page in reader.pages[3:40]
        for raw in page.extract_text().splitlines()
        if (line := raw.strip()) and not line.startswith("NURÍON | Master Service Copy")
    ]
    categories = []
    laser_areas = None
    used_ctas = []
    cursor = 0
    current_category = None
    entries = SECTIONS.splitlines()
    for index, entry in enumerate(entries):
        slug, title = entry.strip().split("|", 1)
        start = lines.index(title, cursor)
        if entry.startswith(" "):
            end = lines.index(PUBLIC_CTA, start + 1)
            metadata = lines[end - 1]
            assert metadata.startswith(("Price:", "Duration ")), title
            body = lines[start + 1:end - 1]
            assert not any(line.startswith(("HOLD", "Menu price:", "Internal approval needed:")) for line in body), title
            assert current_category is not None
            service = {"slug": slug, "title": title, **split_copy(body, SERVICE_HEADINGS)}
            if metadata.startswith("Duration "):
                service["duration"] = metadata
            current_category["services"].append(service)
            used_ctas.append(end)
            cursor = end + 1
        elif slug == "laser-hair-reduction":
            end = lines.index(LASER_CTA, start + 1)
            copy, laser_areas = parse_laser(lines[start + 1:end])
            service = {"slug": slug, "title": title, **copy}
            categories.append({"id": slug, "name": title, "tagline": copy["tagline"], "intro": copy["intro"], "services": [service]})
            used_ctas.append(end)
            cursor = end + 1
        else:
            next_entry = entries[index + 1]
            assert next_entry.startswith(" ")
            first_service = next_entry.strip().split("|", 1)[1]
            end = lines.index(first_service, start + 1)
            first_hold = next((i - 1 for i in range(start + 2, end) if lines[i].startswith("HOLD")), end)
            current_category = {"id": slug, "name": title, "tagline": lines[start + 1], "intro": unwrap(lines[start + 2:first_hold]), "services": []}
            categories.append(current_category)
            cursor = end

    assert used_ctas == [i for i, line in enumerate(lines) if line in (PUBLIC_CTA, LASER_CTA)]
    assert len(categories) == 8 and len(used_ctas) == 61 and laser_areas
    output = json.dumps(categories, indent=2, ensure_ascii=False)
    laser_output = json.dumps(laser_areas, indent=2, ensure_ascii=False)
    assert all(marker not in output + laser_output for marker in ("₹", "HOLD", "Internal approval needed:", "Price:", "CTA:"))
    return (
        "// Generated by scripts/import-service-copy.py from the NURÍON master service PDF.\n"
        "// Only customer-facing copy; no working prices or entries marked HOLD.\n\n"
        f"export const serviceCopy = {output} as const;\n\n"
        f"export const laserTreatmentAreas = {laser_output} as const;\n"
    )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    output = Path(__file__).resolve().parents[1] / "src/content/serviceCopy.ts"
    output.write_text(extract(sys.argv[1]), encoding="utf-8")
    print("Imported 8 categories, 61 service entries and 33 laser treatment areas.")
