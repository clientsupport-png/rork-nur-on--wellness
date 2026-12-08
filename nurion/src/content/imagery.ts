/**
 * Concept imagery.
 *
 * The `deck-*` images come from the supplied NURION brand deck (scripts/extract-deck-images.py).
 * The remaining `_warm` images are original illustrative placeholders (scripts/regrade-images.py).
 * Neither set is presented as verified photography of the finished lounge, its team or its clients.
 */

export interface ConceptImage {
  /** File name in /public/images, without its extension. A `-sm` variant sits beside each. */
  file: string;
  width: number;
  height: number;
  /** Width of the `-sm` variant. */
  smallWidth: number;
  /** What the picture shows. Rendered after "Concept image: " for concept imagery. */
  shows: string;
  /** Supplied photography can opt out of the concept label. */
  concept?: false;
  /** Where to hold the picture when its frame crops it, as a CSS `object-position`. */
  focus?: string;
}

const landscape = { width: 1536, height: 1024, smallWidth: 900 } as const;
const portrait = { width: 1152, height: 1536, smallWidth: 676 } as const;

export const hourImages: Record<"arrive" | "reset" | "experience" | "return", ConceptImage> = {
  arrive: {
    file: "hour_arrive_warm",
    ...landscape,
    shows: "a folded linen robe and a bowl of tea on a stone bench, with an arched passage beyond.",
    focus: "56% 50%",
  },
  reset: {
    file: "hour_reset_warm",
    ...landscape,
    shows: "a person sitting cross-legged on a floor cushion, facing sheer curtains in soft light.",
    focus: "54% 50%",
  },
  experience: {
    file: "hour_experience_warm",
    ...landscape,
    shows: "a pair of hands resting on the back of a person lying under linen.",
    focus: "58% 50%",
  },
  return: {
    file: "hour_return_warm",
    ...landscape,
    shows: "a person in a long robe walking out through an arched doorway into daylight.",
    focus: "60% 50%",
  },
};

export const peopleImages: Record<"hands" | "consult", ConceptImage> = {
  hands: {
    file: "people_hands_warm",
    ...portrait,
    shows: "a person in a linen robe warming their hands.",
    focus: "42% 50%",
  },
  consult: {
    file: "people_consult_warm",
    ...landscape,
    shows: "two people at a small stone table, one of them taking notes.",
    focus: "50% 70%",
  },
};

export const founderImages: readonly ConceptImage[] = [
  { file: "founder-ujala-roy-v1", width: 960, height: 1280, smallWidth: 480, shows: "Dr. Ujala Roy", focus: "50% 24%", concept: false },
  { file: "founder-rajeev-roushan-v1", width: 960, height: 1200, smallWidth: 480, shows: "Rajeev Roushan", concept: false },
  { file: "founder-rahul-ratn-v1", width: 960, height: 1200, smallWidth: 480, shows: "Rahul Ratn", concept: false },
];

export const aboutImage: ConceptImage = {
  file: "about-nurion-facade-portrait-v2",
  width: 1024,
  height: 1280,
  smallWidth: 512,
  shows: "AI-assisted portrait rendering of the NURION Beauty & Longevity Lounge facade, with illuminated signage above the entrance.",
};

const arrival: ConceptImage = {
  file: "deck-facade",
  width: 1600,
  height: 820,
  smallWidth: 900,
  shows: "the brand deck’s exterior reference, with illuminated NURION signage above a balcony.",
  focus: "55% 20%",
};
const corridor: ConceptImage = {
  file: "deck-treatment-single",
  width: 1179,
  height: 1081,
  smallWidth: 676,
  shows: "a proposed treatment room with a single bed, a lit mirror and botanical artwork.",
  focus: "24% 50%",
};
const studio: ConceptImage = {
  file: "deck-mat",
  width: 1121,
  height: 1403,
  smallWidth: 676,
  shows: "a brand mockup of a dark green exercise mat with the NURION wordmark beside a person stretching.",
  focus: "50% 56%",
};
const recovery: ConceptImage = {
  file: "deck-treatment-blush",
  width: 1446,
  height: 1087,
  smallWidth: 676,
  shows: "a proposed blush-pink treatment room with two beds and illuminated wall reliefs.",
  focus: "56% 50%",
};
const treatment: ConceptImage = {
  file: "deck-treatment-twin",
  width: 1446,
  height: 1087,
  smallWidth: 900,
  shows: "a proposed treatment room with two beds, three arched wall panels and framed botanical art.",
};
const detail: ConceptImage = {
  file: "deck-bottle",
  width: 1122,
  height: 1402,
  smallWidth: 540,
  shows: "a brand mockup of a ribbed bottle with a pink cap and the circular NURION monogram.",
};

/**
 * The rooms of the environment passage. Each has a picture for wide screens and one for tall screens,
 * so neither has to be cut down to the other's shape.
 */
export const environmentRooms: readonly { wide: ConceptImage; tall: ConceptImage }[] = [
  { wide: arrival, tall: corridor },
  { wide: studio, tall: recovery },
  { wide: treatment, tall: { ...treatment, focus: "82% 50%" } },
  { wide: { ...detail, focus: "50% 84%" }, tall: detail },
];

const square = { width: 1536, height: 1536, smallWidth: 900 } as const;

/** What stands behind each door when the water cannot be drawn. */
export const doorImages: Record<"move" | "pause" | "expert-care", ConceptImage> = {
  move: {
    file: "deck-movement",
    width: 736,
    height: 981,
    smallWidth: 460,
    shows: "people seated on exercise mats with their arms raised, from the brand deck’s movement imagery.",
    focus: "50% 55%",
  },
  pause: {
    file: "door_pause_warm",
    ...square,
    shows: "a person resting on a low daybed in a deep brown room.",
    focus: "44% 50%",
  },
  "expert-care": {
    file: "door_care_warm",
    ...square,
    shows: "a pair of gloved hands resting lightly at a person's jaw.",
    focus: "62% 40%",
  },
};

export const conversationImage: ConceptImage = {
  file: "begin_conversation_warm",
  ...portrait,
  shows: "two armchairs at a small round table set with two cups, beside a curtained window.",
};

export const contactImage: ConceptImage = { ...peopleImages.consult, focus: "55% 54%" };

export const journalImages: Record<"hand" | "petal" | "water", ConceptImage> = {
  hand: {
    file: "journal_hand_warm",
    width: 1280,
    height: 1280,
    smallWidth: 900,
    shows: "a hand reaching into a beam of light against a deep brown wall.",
  },
  petal: {
    file: "journal_petal_warm",
    ...portrait,
    shows: "a ceramic bowl of water on a linen-covered table in window light.",
  },
  water: {
    file: "editorial-journal-v1",
    width: 960,
    height: 960,
    smallWidth: 480,
    shows: "fine green leaves and their shadows against sunlit stone.",
  },
};

/** The six pictures of the environment collage, in the order they are hung. */
export const environmentImages = { arrival, corridor, studio, recovery, treatment, detail };

/** The attributes every bundled editorial `<img>` shares. Give the element its `sizes` before spreading these. */
export function conceptSources(image: ConceptImage): {
  srcSet: string;
  src: string;
  width: number;
  height: number;
  alt: string;
} {
  const base = `/images/${image.file}`;
  return {
    // The candidates come before `src`, so no browser starts on the fallback first.
    srcSet: `${base}-sm.webp ${image.smallWidth}w, ${base}.webp ${image.width}w`,
    src: `${base}-sm.webp`,
    width: image.width,
    height: image.height,
    alt: image.concept === false ? image.shows : `Concept image: ${image.shows}`,
  };
}
