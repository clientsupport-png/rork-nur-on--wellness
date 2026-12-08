import type { ServiceSlug } from "./catalogue";
import type { ConceptImage } from "./imagery";

// Descriptions are written from the reviewed images, not from the generation briefs.
const descriptions = {
  "hydrafacial": "a transparent blue spiral-tip suction wand against a guest’s cheek",
  "hydrafacial-deluxe": "a guest holding a mirror during a skin check, with a spiral-tip hydrofacial wand docked beside them",
  "ayurvedic-face-therapy": "a practitioner massaging a guest’s cheeks with both hands, with a small dish of oil beside the bed",
  "red-light-facial": "an arch of red LEDs above a reclining guest wearing protective eyewear",
  "microdermabrasion": "a gloved practitioner using a dry metal-tipped exfoliation wand on a guest’s cheek",
  "skin-prp": "capped plasma tubes and a centrifuge in front of a clinician and guest reviewing a facial chart",
  "microneedling": "a slim microneedling pen and a sealed spare cartridge beside a guest’s cheek",
  "lactic-peel": "a clinician brushing a clear peel onto a guest’s cheek beside a bottle labelled Lactic Acid",
  "mandelic-peel": "a clinician assessing a guest’s cheek beside a bottle labelled Mandelic Acid",
  "salicylic-peel": "a clinician checking a reclining guest’s forehead beside a bottle labelled Salicylic Acid",
  "glycolic-peel": "a gloved practitioner holding a bottle labelled Glycolic Acid beside a glass dish and fan brush",
  "pico-laser": "a slender laser handpiece held near a pigmented area of the cheek, with protective eye shields in place",
  "fractional-erbium-resurfacing": "an idle fractional laser scanner with a square spacing tip above folded towels and protective eye shields",
  "mnrf-microneedling": "a cabled radiofrequency handpiece with a rectangular cartridge and a grid of small gold contacts",
  "hifu-targeted-area": "a narrow ultrasound cartridge in contact with a small area beneath the chin",
  "hifu-face": "a focused ultrasound handpiece against the lower cheek, with the jaw and side of the neck visible",
  "botox-threads-skin-boosters": "a clinician observing the forehead as a guest raises their brows",
  "fillers": "a clinician indicating cheekbone contour while a guest looks into a mirror",
  "skin-boosters": "a clinician showing a closed injectable ampoule to a guest during a consultation",
  "thread-lift": "a sealed lifting thread on a counter in front of a clinician indicating the cheek on a facial anatomy chart",
  "skin-tag-cautery": "a clinician examining a raised spot on the neck, with a cautery instrument on a tray",
  "laser-hair-reduction": "a broad laser handpiece against a guest’s lower leg, with protective eyewear visible behind",
  "keralight": "a practitioner working shampoo through a guest’s scalp at a basin beside a device with docked wands",
  "hair-mist-therapy": "a practitioner parting a seated guest’s hair and misting the roots with a handheld sprayer",
  "spa-mist-ritual": "a practitioner misting damp hair while supporting a guest’s head at a shampoo basin",
  "scalp-analysis": "a handheld scalp camera at the roots of a guest’s hair and a magnified image of hair shafts on a screen",
  "hair-styling-grooming": "a stylist trimming the ends of sectioned hair with shears and a cutting comb",
  "prp-growth-factor": "sealed tubes of pale plasma and a centrifuge beside a tablet showing the crown of a scalp",
  "haguihara-method": "a practitioner placing both open hands along a draped guest’s shoulder and upper arm",
  "body-contouring": "an upright contouring console with separate hoses, a broad roller head and a smaller round applicator",
  "body-hifu": "a practitioner positioning one broad ultrasound cartridge against gel on the outer thigh",
  "ems-training": "a coach guiding a squat beside a guest wearing a fitted EMS suit with a control pack",
  "body-composition-analysis": "a guest standing barefoot on a body-composition analyser and holding its wired hand grips",
  "nutrition-follow-up": "two people reviewing a meal plan and taking notes in an open notebook",
  "fir-sauna": "a cedar sauna bench in front of dark, flat infrared heating panels",
  "cold-plunge": "a guest seated chest-deep in a compact blue-tiled cold plunge",
  "contrast-ritual": "a blue-tiled plunge tub beside a cedar sauna visible through its glass door",
  "shirodhara": "a fine stream of oil falling from a suspended brass vessel onto a reclining guest’s forehead",
  "abhyanga": "a practitioner gliding both palms along an oiled calf, with a brass oil dish nearby",
  "shiroabhyanga": "a practitioner massaging a seated guest’s scalp with their fingertips",
  "pottli-therapy": "a practitioner pressing a tied cloth poultice against the forearm, with a second bundle beside it",
  "marma-therapy": "a practitioner supporting a guest’s hand and applying gentle thumb pressure at one point near the wrist",
  "udwarthanam": "a practitioner rubbing a fine herbal powder along a guest’s forearm",
  "bamboo-therapy": "a practitioner rolling a smooth bamboo rod across a guest’s upper back",
  "padam-abhyanga": "a practitioner massaging the oiled sole of a foot beside a small brass dish",
  "localised-basti": "a ring of dough holding a pool of oil on one area of the lower back",
  "lymphatic-drainage-therapy": "a practitioner using light finger contact along a guest’s supported forearm",
  "herbal-body-wrap": "a practitioner folding a sheet around a leg with a thin botanical preparation on the exposed skin",
  "ayurveda": "two people discussing daily routines over an open notebook with sun and moon symbols",
  "pilates": "an instructor guiding a small group through footwork on parallel Pilates reformers",
  "pilates-8-class-pack": "two guests practising footwork on separate reformers while an instructor watches",
  "pilates-12-class-pack": "two guests seated on spring reformers pulling their straps as an instructor observes",
  "private-pilates": "one instructor guiding a guest’s foot placement on a single reformer",
  "yoga": "a small group following a seated side stretch on individual yoga mats",
  "gym-strength": "a guest curling a dumbbell near a weights rack, with an exercise bike behind",
  "prenatal-wellness": "a pregnant guest seated on a stability ball following a coach’s arm movement",
  "postnatal-recovery": "a coach demonstrating relaxed breathing beside a guest lying on a mat with knees bent",
  "physiotherapy-assessment": "a physiotherapist observing a seated guest extend one leg to assess knee movement",
  "physiotherapy-session": "a physiotherapist coaching a guest through a seated resistance-band exercise",
  "ballancer": "a reclining guest wearing a zippered, chambered compression garment connected to a pneumatic unit",
  "percussion-therapy": "a practitioner holding a rounded percussion massage device against a clothed thigh",
} satisfies Record<ServiceSlug, string>;

// Retain the distinguishing detail in the wide service-page crop.
const focus: Partial<Record<ServiceSlug, string>> = {
  "red-light-facial": "50% 30%",
  "lactic-peel": "50% 74%",
  "mandelic-peel": "50% 64%",
  "salicylic-peel": "50% 65%",
  "fractional-erbium-resurfacing": "50% 65%",
  "thread-lift": "50% 77%",
  "skin-tag-cautery": "50% 77%",
  "hair-styling-grooming": "50% 72%",
  "body-contouring": "50% 23%",
  "shirodhara": "50% 22%",
  "ayurveda": "50% 63%",
  "prenatal-wellness": "50% 40%",
  "percussion-therapy": "50% 61%",
};

function photo(slug: string, shows: string, options?: { focus?: string; version?: "daylight-v1" }): ConceptImage {
  return {
    file: `service-${slug}-${options?.version ?? "treatment-v2"}`,
    width: 720,
    height: 1152,
    smallWidth: 360,
    shows,
    focus: options?.focus,
  };
}

/** Each published service has a reviewed, treatment-specific AI illustration. */
export function servicePhoto(slug: ServiceSlug): ConceptImage {
  return photo(slug, descriptions[slug], { focus: focus[slug] });
}

export const additionalServiceMedia = {
  "iv-inquiry": photo("iv-inquiry", "an IV fluid bag on a stand beside an empty blush recliner in a light-filled consultation room", { version: "daylight-v1" }),
  "chemical-peels-cover": photo("chemical-peels-cover", "a clinician setting out a peel applicator and a dish of clear solution beside a treatment bed", { focus: "50% 66%" }),
  "facials-cover": photo("facials-cover", "a practitioner gently cleansing a reclining guest’s cheek with a pad"),
  "movement-cover": photo("movement-cover", "a spring reformer in front of a guest practising standing movement on a mat"),
};
