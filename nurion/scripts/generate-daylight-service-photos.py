#!/usr/bin/env python3
"""Generate four individual daylight service portraits per sheet; pass a batch number (1–16)."""

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

# Ordered top left, top right, bottom left, bottom right. Also used for accessible image descriptions.
BATCHES = [
    [
        ('hydrafacial', 'a blue-tipped hydrodermabrasion wand at a towel-wrapped guest’s cheek in a sunlit aquamarine treatment room'),
        ('hydrafacial-deluxe', 'a serum booster and transparent hydrofacial tips beside a white facial device on a coral shelf'),
        ('ayurvedic-face-therapy', 'a guest receiving a gentle facial massage with terracotta linens and a small brass oil dish'),
        ('red-light-facial', 'a curved red LED light panel over a towel-covered facial bed in a blush and apricot room'),
    ],
    [
        ('microdermabrasion', 'a microdermabrasion handpiece resting on lilac linen with a glass tray and clean towels'),
        ('skin-prp', 'a skin clinician at a pale blue desk discussing a facial treatment with a guest, without any procedure'),
        ('microneedling', 'a capped microneedling pen and sealed cartridge on a peach-coloured ceramic tray'),
        ('lactic-peel', 'a facial brush and a white ceramic treatment bowl with soft yellow linen in clear daylight'),
    ],
    [
        ('mandelic-peel', 'a frosted treatment bottle and a flat fan brush on a spring-green tiled counter'),
        ('salicylic-peel', 'a clinician mixing a facial preparation in a glass bowl on powder-blue tiles, only the gloved hands visible'),
        ('glycolic-peel', 'amber glass skincare bottles, cotton rounds and a facial brush on a glazed coral tray'),
        ('pico-laser', 'a white picosecond laser console with a slim articulated arm beside a treatment bed in a bright sky-blue room'),
    ],
    [
        ('fractional-erbium-resurfacing', 'a laser console and protective eyewear in a sunlit pale-lilac treatment room'),
        ('mnrf-microneedling', 'a radiofrequency microneedling handpiece in its cradle with a wrapped sterile tip and soft peach walls'),
        ('hifu-targeted-area', 'a white ultrasound handpiece and unopened gel on a teal treatment trolley'),
        ('hifu-face', 'a clinician holding a small ultrasound applicator before a facial treatment, against soft yellow and cream walls'),
    ],
    [
        ('botox-threads-skin-boosters', 'a clinician and guest discussing forehead expression lines in a blush consultation room, no injection'),
        ('fillers', 'a guest looking into a hand mirror during a facial consultation in a soft apricot room, no injection'),
        ('skin-boosters', 'a seated guest talking with a clinician about skin hydration by a large window, with sage fabric and a blue chair'),
        ('thread-lift', 'a clinician reviewing a facial anatomy illustration with a guest at a coral table, no procedure'),
    ],
    [
        ('skin-tag-cautery', 'a small examination light and capped cautery handpiece on a clean mint-green clinic trolley'),
        ('laser-hair-reduction', 'an idle laser hair reduction handpiece and protective goggles beside a white lounger in a turquoise clinic'),
        ('keralight', 'a salon guest reclining at a Korean head-spa basin with a fine arc of water and sage tiles'),
        ('hair-mist-therapy', 'a salon mist hood above a reclining guest with visible soft steam and pale apricot walls'),
    ],
    [
        ('spa-mist-ritual', 'a rolled coral towel beside a salon wash basin and soft steam in window light'),
        ('scalp-analysis', 'a stylist with a handheld scalp camera beside a seated guest in a bright mint and natural wood salon'),
        ('hair-styling-grooming', 'a neatly arranged brush, comb and styling shears at a sunny coral and cobalt salon station'),
        ('prp-growth-factor', 'a clinician discussing scalp care with a seated guest in a calm yellow and pale-blue consultation room, no injection'),
    ],
    [
        ('haguihara-method', 'a massage table ready for a session, with folded peach linens and a small ceramic dish in clear daylight, no people'),
        ('body-contouring', 'a white body-contouring handpiece docked beside a treatment bed with periwinkle linens'),
        ('body-hifu', 'a broad ultrasound applicator in its cradle beside a coral treatment bed in strong window light'),
        ('ems-training', 'a charcoal EMS fitness vest and its control pack neatly arranged on a blue gym bench against a lemon-yellow wall, no people'),
    ],
    [
        ('body-composition-analysis', 'a body composition scale with a handgrip console in a clean sky-blue assessment room'),
        ('nutrition-follow-up', 'a dietitian discussing a food journal with a guest at a table with citrus fruit and green ceramics'),
        ('fir-sauna', 'the warm cedar benches of an infrared sauna with dark heater panels and fresh coral towels'),
        ('cold-plunge', 'a small cold plunge pool with clear turquoise water, blue tiles and a striped yellow towel in bright daylight'),
    ],
    [
        ('contrast-ritual', 'a cool blue plunge basin next to a cedar sauna doorway with apricot tiles in crisp daylight'),
        ('shirodhara', 'a traditional suspended brass shirodhara vessel over a treatment bed in a marigold-toned room'),
        ('abhyanga', 'a brass oil bowl and folded saffron cotton linens on a timber Ayurveda treatment table'),
        ('shiroabhyanga', 'a practitioner giving a guest a seated head massage by a window with blue and rose textiles'),
    ],
    [
        ('pottli-therapy', 'warm cloth herbal pouches on a hammered brass plate beside a coral cotton towel'),
        ('marma-therapy', 'a practitioner gently holding a towel-draped guest’s wrist in a bright sage treatment room'),
        ('udwarthanam', 'a brass bowl of finely ground herbs with a wooden spoon and turmeric-coloured cotton in sunlight'),
        ('bamboo-therapy', 'smooth bamboo massage rods and folded blue towels laid out on a sunlit treatment table'),
    ],
    [
        ('padam-abhyanga', 'a practitioner cradling a guest’s foot above a folded peach linen towel in a sunlit room'),
        ('localised-basti', 'a brass vessel of warm oil beside a dough ring prepared on a tray with fresh green linens'),
        ('lymphatic-drainage-therapy', 'a practitioner supporting a guest’s forearm on a cream cushion, against a pale blue wall'),
        ('herbal-body-wrap', 'a linen treatment wrap, fresh herbs and a ceramic mixing bowl on a pale green spa table'),
    ],
    [
        ('ayurveda', 'an Ayurveda practitioner and guest in conversation beside herbal jars and terracotta ceramics'),
        ('pilates', 'a row of light oak Pilates reformers with black padded carriages and footbars by sunlit studio windows'),
        ('pilates-8-class-pack', 'a pair of Pilates reformers with apricot upholstery, spring rails and folded blue towels'),
        ('pilates-12-class-pack', 'a wide view of light oak Pilates reformers in a butter-yellow studio with tall airy windows'),
    ],
    [
        ('private-pilates', 'a Pilates instructor standing beside a single reformer with a seated guest in a bright peach studio'),
        ('yoga', 'a small group seated comfortably on coral and olive yoga mats in a light-filled studio'),
        ('gym-strength', 'a strength training studio with neatly racked dumbbells, oak details and a blue accent wall'),
        ('prenatal-wellness', 'a pregnant adult seated on a yellow exercise ball talking with a coach in a sunny studio'),
    ],
    [
        ('postnatal-recovery', 'an adult and a movement coach seated together beside mint exercise mats and gentle recovery props'),
        ('physiotherapy-assessment', 'a physiotherapist talking to a guest next to a coral assessment table in a warm bright clinic'),
        ('physiotherapy-session', 'a physiotherapist coaching a seated guest using a blue resistance band in a sunny clinic'),
        ('ballancer', 'padded blue compression trousers laid flat on a treatment recliner with their air hoses and console beside it'),
    ],
    [
        ('percussion-therapy', 'a percussive massage device and attachments beside a textured blue towel on a bright studio bench'),
        ('iv-inquiry', 'an IV fluid bag on a stand beside an empty blush recliner in a light-filled consultation room, no patient'),
        ('facials-cover', 'a sunlit skincare room with a sea-glass treatment chair, lilac linens and neatly arranged facial tools'),
        ('movement-cover', 'an airy Pilates and movement studio with light oak reformers, coral mats and bright botanical window shadows'),
    ],
]

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'images'
VERSION = 'daylight-v1'


def generate(batch_number, stronger=False):
    batch = BATCHES[batch_number - 1]
    names = ('TOP LEFT', 'TOP RIGHT', 'BOTTOM LEFT', 'BOTTOM RIGHT')
    prompt = ' '.join([
        'Four separate, bright, photographic magazine portraits in an EXACT edge-to-edge 2 by 2 grid.',
        'All four cells are equal portrait rectangles; perfectly straight split at exactly 50 percent width and height, no margins, no gutters.',
        'Not a collage, no overlap, no gradients between images, no letterforms, no labels or logos.',
        'Each photograph is an independent scene, readable when cropped to its own single quadrant.',
        'Center the key subject safely inside its cell and keep objects away from the dividing lines.',
        'Fine real-world textures, strong natural daylight, sophisticated saturated accent colors and a fresh contemporary Indian wellness editorial style.',
        'Any people are fictional adults, with natural limbs and features. No needles in skin, visible wounds, measurements or implied results.',
        *(f'{position}: {subject}.' for position, (_, subject) in zip(names, batch)),
    ])
    if stronger:
        prompt = 'A photographic contact sheet: four separate camera exposures, two columns and two rows, exact equal quadrants, no panel overlay. ' + prompt
    with tempfile.TemporaryDirectory(prefix='nurion-services-') as temp:
        sheet = Path(temp) / 'sheet.png'
        result = subprocess.run([
            'rork', 'ai', 'image', '--name', f'nurion_daylight_set_{batch_number:02}',
            '--size', '1536x2432', '--opaque', '-o', str(sheet), prompt,
        ], capture_output=True, text=True, check=False)
        print(result.stdout, end='', flush=True)
        if result.stderr:
            print(result.stderr, end='', file=sys.stderr, flush=True)
        if result.returncode != 0:
            return result.returncode
        saved = re.search(r'^Saved (.+) \(\d+×\d+,', result.stdout, re.M)
        if not saved:
            raise ValueError('The generator reported no saved path.')
        with Image.open(saved[1]) as image:
            width, height = image.width // 2, image.height // 2
            for index, (slug, _) in enumerate(batch):
                left, top = index % 2 * width, index // 2 * height
                # Inset the sheet boundaries, then use a consistent 5:8 portrait crop.
                inset = 20
                crop_width = min(width - 2 * inset, (height - 2 * inset) * 5 // 8)
                crop_height = crop_width * 8 // 5
                x, y = left + (width - crop_width) // 2, top + (height - crop_height) // 2
                portrait = image.crop((x, y, x + crop_width, y + crop_height)).convert('RGB')
                for target, suffix, quality in ((720, '', 86), (360, '-sm', 82)):
                    portrait.resize((target, target * 8 // 5), Image.Resampling.LANCZOS).save(
                        OUT / f'service-{slug}-{VERSION}{suffix}.webp', quality=quality, method=6,
                    )
    return 0


def write_metadata():
    entries = dict(item for batch in BATCHES for item in batch)
    assert len(entries) == 64
    extra_keys = ('iv-inquiry', 'facials-cover', 'movement-cover')
    rows = '\n'.join(f'  {json.dumps(slug)}: {json.dumps(shows, ensure_ascii=False)},'
                     for slug, shows in entries.items() if slug not in extra_keys)
    extras = '\n'.join(f'  {json.dumps(slug)}: photo({json.dumps(slug)}, {json.dumps(entries[slug], ensure_ascii=False)}),'
                       for slug in extra_keys)
    (ROOT / 'src/content/serviceCategoryMedia.ts').write_text(f'''// Generated by scripts/generate-daylight-service-photos.py --metadata.
import type {{ ServiceSlug }} from "./catalogue";
import type {{ ConceptImage }} from "./imagery";

const descriptions = {{
{rows}
}} satisfies Record<ServiceSlug, string>;

function photo(slug: string, shows: string): ConceptImage {{
  return {{ file: `service-${{slug}}-{VERSION}`, width: 720, height: 1152, smallWidth: 360, shows }};
}}

/** Every public service has an individual AI-generated concept photograph. */
export function servicePhoto(slug: ServiceSlug): ConceptImage {{
  return photo(slug, descriptions[slug]);
}}

export const additionalServiceMedia = {{
{extras}
}};
''', encoding='utf-8')


if __name__ == '__main__':
    if sys.argv[1:] == ['--metadata']:
        write_metadata()
    else:
        raise SystemExit(generate(int(sys.argv[1]), '--retry' in sys.argv[2:]))
