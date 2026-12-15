import type { CategoryId, GatewayId, ServiceSlug } from "@/content/catalogue";

export interface EditorialServiceCard {
  slug: ServiceSlug;
  badge: string;
  title: string;
  description: string;
  /** Text-only card variant (e.g. Cautery · Skin tags in Advanced aesthetics). */
  variant?: "photo" | "text";
}

export interface EditorialCalloutCard {
  eyebrow: string;
  headingLead: string;
  headingItalic: string;
  body: string;
  ctaLabel: string;
}

export interface EditorialServiceGroup {
  number: string;
  headingLead: string;
  headingItalic: string;
  subtitle: string;
  columns: 3 | 4;
  cards: readonly EditorialServiceCard[];
  callout?: EditorialCalloutCard;
}

export interface BeforeStep {
  number: string;
  title: string;
  description: string;
}

export interface BeforeTreatmentSection {
  eyebrow: string;
  headingLead: string;
  headingItalic: string;
  steps: readonly BeforeStep[];
  disclaimer: string;
}

export interface CategoryEditorialLayout {
  categoryId: Exclude<CategoryId, "laser-hair-reduction">;
  door: GatewayId;
  groups: readonly EditorialServiceGroup[];
  before: BeforeTreatmentSection;
  conversation: {
    ctaLabel: string;
    subtitle: string;
  };
}

const STANDARD_DISCLAIMER =
  "Everyone responds differently, and results are not guaranteed. Some treatments wait during pregnancy or with certain health conditions.";

const STANDARD_BEFORE: BeforeTreatmentSection = {
  eyebrow: "Before any treatment",
  headingLead: "A conversation first.",
  headingItalic: "Always.",
  steps: [
    {
      number: "01",
      title: "Conversation",
      description: "We ask what you would like help with, and what you have already tried.",
    },
    {
      number: "02",
      title: "Assessment",
      description: "Where a treatment calls for it, we look at your skin, scalp, body or movement first.",
    },
    {
      number: "03",
      title: "Your choice",
      description: "You hear what each option involves, and decide where to start.",
    },
    {
      number: "04",
      title: "Aftercare",
      description: "You leave knowing what to do next, and how to reach us.",
    },
  ],
  disclaimer: STANDARD_DISCLAIMER,
};

const DOCTOR_LED_BEFORE: BeforeTreatmentSection = {
  eyebrow: "Before any procedure",
  headingLead: "Assessment first.",
  headingItalic: "Always.",
  steps: [
    {
      number: "01",
      title: "Assessment",
      description: "Your skin, history, medication and the area itself are reviewed before a treatment is named.",
    },
    {
      number: "02",
      title: "Explanation",
      description: "You hear what the procedure does, how it feels, the likely downtime and the risks.",
    },
    {
      number: "03",
      title: "Your decision",
      description: "You choose in your own time. Deciding to wait, or not to treat, is always an option.",
    },
    {
      number: "04",
      title: "Aftercare",
      description: "You leave with written care instructions and a way to reach us.",
    },
  ],
  disclaimer: STANDARD_DISCLAIMER,
};

export const SERVICE_CATEGORY_LAYOUTS: Record<
  Exclude<CategoryId, "laser-hair-reduction">,
  CategoryEditorialLayout
> = {
  "facials-peels": {
    categoryId: "facials-peels",
    door: "expert-care",
    groups: [
      {
        number: "01",
        headingLead: "Facials,",
        headingItalic: "chosen on the day.",
        subtitle:
          "Cleansing, hydration and touch-led rituals. Your therapist picks the steps after looking at your skin.",
        columns: 4,
        cards: [
          {
            slug: "hydrafacial",
            badge: "Facial",
            title: "HydraFacial Signature",
            description: "Cleansing and hydration in one structured, device-assisted facial.",
          },
          {
            slug: "hydrafacial-deluxe",
            badge: "Facial",
            title: "HydraFacial Deluxe",
            description: "The extended HydraFacial, with steps chosen for your skin on the day.",
          },
          {
            slug: "ayurvedic-face-therapy",
            badge: "Facial",
            title: "Ayurvedic face therapy",
            description: "A traditional, touch-led facial with a slower, restorative pace.",
          },
          {
            slug: "red-light-facial",
            badge: "Facial",
            title: "Red light facial",
            description: "A light-based, non-invasive addition to a skincare routine.",
          },
        ],
      },
      {
        number: "02",
        headingLead: "Peels,",
        headingItalic: "selected by a clinician.",
        subtitle: "The starting point is your skin, not the name of the peel.",
        columns: 4,
        cards: [
          {
            slug: "lactic-peel",
            badge: "Peel",
            title: "Lactic peel",
            description: "A peel selected for your skin by a clinician, not by its name.",
          },
          {
            slug: "mandelic-peel",
            badge: "Peel",
            title: "Mandelic peel",
            description: "A peel a clinician may select after looking at your skin and history.",
          },
          {
            slug: "salicylic-peel",
            badge: "Peel",
            title: "Salicylic peel",
            description: "A peel a clinician may consider for oil-prone or congested skin.",
          },
          {
            slug: "glycolic-peel",
            badge: "Peel",
            title: "Glycolic peel",
            description: "A peel chosen and applied under supervision, with clear aftercare.",
          },
        ],
      },
      {
        number: "03",
        headingLead: "Resurfacing and",
        headingItalic: "regenerative care.",
        subtitle: "Procedures beyond a conventional facial, offered after assessment.",
        columns: 3,
        cards: [
          {
            slug: "microdermabrasion",
            badge: "Procedure",
            title: "Microdermabrasion",
            description: "Mechanical exfoliation of the skin's outermost surface, for uneven texture.",
          },
          {
            slug: "microneedling",
            badge: "Procedure",
            title: "Microneedling · Face",
            description: "Considered for texture, certain acne scars and fine lines, before a laser.",
          },
          {
            slug: "skin-prp",
            badge: "Procedure",
            title: "Skin PRP",
            description: "A medical-aesthetic procedure, offered after assessment by our doctor.",
          },
        ],
      },
    ],
    before: STANDARD_BEFORE,
    conversation: {
      ctaLabel: "Book a skin consultation",
      subtitle:
        "Book a skin consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },

  "advanced-aesthetics": {
    categoryId: "advanced-aesthetics",
    door: "expert-care",
    groups: [
      {
        number: "01",
        headingLead: "Lasers and",
        headingItalic: "resurfacing.",
        subtitle:
          "Energy-based treatments for pigment, texture, scarring and hair reduction. The device and its settings are chosen for your skin tone and history.",
        columns: 4,
        cards: [
          {
            slug: "pico-laser",
            badge: "Laser",
            title: "Pico Laser · Pigmentation",
            description:
              "A short-pulse laser for selected pigment concerns, once we know what is causing them.",
          },
          {
            slug: "fractional-erbium-resurfacing",
            badge: "Laser",
            title: "Fractional Er:YAG",
            description:
              "Medical resurfacing for texture and scarring that surface treatments do not reach.",
          },
          {
            slug: "mnrf-microneedling",
            badge: "Radiofrequency",
            title: "MNRF",
            description:
              "Microneedling with radiofrequency, discussed for acne scarring and uneven texture.",
          },
          {
            slug: "laser-hair-reduction",
            badge: "Laser",
            title: "Laser hair reduction",
            description:
              "Gradual hair reduction over a planned course, from underarms and legs to selected facial areas.",
          },
        ],
      },
      {
        number: "02",
        headingLead: "Lifting and",
        headingItalic: "tightening.",
        subtitle:
          "Non-surgical options for laxity. They suit some faces and areas and not others, which is what the assessment is for.",
        columns: 3,
        cards: [
          {
            slug: "hifu-face",
            badge: "Ultrasound",
            title: "HIFU · Face and neck",
            description: "Focused ultrasound for the face and neck, guided by your anatomy.",
          },
          {
            slug: "hifu-targeted-area",
            badge: "Ultrasound",
            title: "HIFU · Targeted area",
            description:
              "Focused ultrasound for one selected area, after we examine the tissue beneath.",
          },
          {
            slug: "thread-lift",
            badge: "Threads",
            title: "Thread lift",
            description: "A non-surgical option for selected laxity. Expect modest, temporary change.",
          },
        ],
      },
      {
        number: "03",
        headingLead: "Injectables,",
        headingItalic: "explained.",
        subtitle:
          "Planned and given by our doctor. Sometimes the most considered decision is to leave an area untreated.",
        columns: 3,
        cards: [
          {
            slug: "botox-threads-skin-boosters",
            badge: "Injectable",
            title: "Botulinum toxin",
            description: "For softening selected expression lines, while keeping natural movement.",
          },
          {
            slug: "fillers",
            badge: "Injectable",
            title: "Dermal fillers",
            description:
              "For volume and balance in selected areas, in keeping with your own features.",
          },
          {
            slug: "skin-boosters",
            badge: "Injectable",
            title: "Skin boosters",
            description:
              "Injectable hydration, considered for skin texture more than a surface facial can offer.",
          },
        ],
      },
      {
        number: "04",
        headingLead: "Minor",
        headingItalic: "procedures.",
        subtitle: "Small things, looked at properly before anything is removed.",
        columns: 3,
        cards: [
          {
            slug: "skin-tag-cautery",
            badge: "Cautery",
            title: "Cautery · Skin tags",
            description:
              "Not every small growth is a skin tag. We identify it first, then remove it with care.",
            variant: "text",
          },
        ],
        callout: {
          eyebrow: "Not sure which one",
          headingLead: "You don't need to",
          headingItalic: "choose by name.",
          body: "Tell us the concern. Our doctor will explain which of these, if any, makes sense for you.",
          ctaLabel: "Book an aesthetics consultation",
        },
      },
    ],
    before: DOCTOR_LED_BEFORE,
    conversation: {
      ctaLabel: "Book an aesthetics consultation",
      subtitle:
        "Book an aesthetics consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },

  "hair-scalp": {
    categoryId: "hair-scalp",
    door: "longevity",
    groups: [
      {
        number: "01",
        headingLead: "Scalp",
        headingItalic: "rituals.",
        subtitle: "Korean-style spa care for how your scalp feels and how your hair looks.",
        columns: 3,
        cards: [
          {
            slug: "keralight",
            badge: "Ritual",
            title: "Keralight Korean hair spa",
            description:
              "A Korean hair spa, as much about how your scalp feels as how your hair looks.",
          },
          {
            slug: "hair-mist-therapy",
            badge: "Ritual",
            title: "Hair mist therapy",
            description: "A short, product-led scalp and hair treatment for dry scalp.",
          },
          {
            slug: "spa-mist-ritual",
            badge: "Ritual",
            title: "Spa and mist ritual",
            description: "The complete hair-spa experience: spa and mist in one visit.",
          },
        ],
      },
      {
        number: "02",
        headingLead: "Analysis, treatment",
        headingItalic: "and the salon.",
        subtitle: "A proper look at the scalp first, then doctor-led care or a senior stylist.",
        columns: 3,
        cards: [
          {
            slug: "scalp-analysis",
            badge: "Hair",
            title: "Scalp analysis",
            description:
              "A close look at the scalp, because thinning, oiliness and flaking have different causes.",
          },
          {
            slug: "prp-growth-factor",
            badge: "Hair",
            title: "Hair PRP",
            description: "A doctor-led option for thinning hair, discussed after a scalp assessment.",
          },
          {
            slug: "hair-styling-grooming",
            badge: "Hair",
            title: "Cuts, colour and styling",
            description: "Cuts, colour, styling and grooming from senior stylists.",
          },
        ],
      },
    ],
    before: STANDARD_BEFORE,
    conversation: {
      ctaLabel: "Book a hair and scalp consultation",
      subtitle:
        "Book a hair and scalp consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },

  "body-performance": {
    categoryId: "body-performance",
    door: "expert-care",
    groups: [
      {
        number: "01",
        headingLead: "Contouring and",
        headingItalic: "drainage.",
        subtitle: "Device-led and hands-on body care, planned over a course.",
        columns: 3,
        cards: [
          {
            slug: "body-contouring",
            badge: "Body",
            title: "BodySure contouring",
            description:
              "Radiofrequency, vacuum and cavitation in one system, planned over a course.",
          },
          {
            slug: "body-hifu",
            badge: "Body",
            title: "Body HIFU",
            description: "Focused ultrasound, explored as a non-surgical body contouring option.",
          },
          {
            slug: "haguihara-method",
            badge: "Body",
            title: "Haguihara lymphatic drainage",
            description:
              "A hands-on lymphatic drainage method centred on comfort and body awareness.",
          },
        ],
      },
      {
        number: "02",
        headingLead: "Strength and",
        headingItalic: "guidance.",
        subtitle: "Measured starting points, supervised training and regular follow-up.",
        columns: 3,
        cards: [
          {
            slug: "ems-training",
            badge: "Performance",
            title: "EMS suit training",
            description: "Electrical muscle stimulation added to a supervised exercise session.",
          },
          {
            slug: "body-composition-analysis",
            badge: "Performance",
            title: "Body composition analysis",
            description:
              "A consistent reference for fat, muscle and water as you change movement or nutrition.",
          },
          {
            slug: "nutrition-follow-up",
            badge: "Performance",
            title: "Nutrition follow-up",
            description: "Regular check-ins that adjust your eating plan as life changes.",
          },
        ],
      },
    ],
    before: STANDARD_BEFORE,
    conversation: {
      ctaLabel: "Book a body consultation",
      subtitle:
        "Book a body consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },

  "wellness-restoration": {
    categoryId: "wellness-restoration",
    door: "pause",
    groups: [
      {
        number: "01",
        headingLead: "Heat",
        headingItalic: "and cold.",
        subtitle: "Three ways to step out of your day. Each can be booked alone or as a sequence.",
        columns: 3,
        cards: [
          {
            slug: "fir-sauna",
            badge: "Recovery",
            title: "Far-infrared sauna",
            description: "Sit comfortably and experience far-infrared warmth in a controlled setting.",
          },
          {
            slug: "cold-plunge",
            badge: "Recovery",
            title: "Cold plunge",
            description: "A brief, deliberate immersion in cold water.",
          },
          {
            slug: "contrast-ritual",
            badge: "Recovery",
            title: "Contrast ritual",
            description: "Alternating periods of warmth and cold, in one guided sequence.",
          },
        ],
      },
    ],
    before: STANDARD_BEFORE,
    conversation: {
      ctaLabel: "Book a recovery consultation",
      subtitle:
        "Book a recovery consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },

  "ayurveda-holistic": {
    categoryId: "ayurveda-holistic",
    door: "longevity",
    groups: [
      {
        number: "01",
        headingLead: "Warm-oil",
        headingItalic: "therapies.",
        subtitle: "Slow, oil-based rituals for the head, body and feet.",
        columns: 4,
        cards: [
          {
            slug: "shirodhara",
            badge: "Oil",
            title: "Shirodhara",
            description:
              "A steady stream of warm liquid directed towards the forehead while you rest.",
          },
          {
            slug: "abhyanga",
            badge: "Oil",
            title: "Abhyanga",
            description: "A traditional warm-oil body massage with long, flowing strokes.",
          },
          {
            slug: "shiroabhyanga",
            badge: "Oil",
            title: "Shiroabhyanga",
            description: "Traditional oil massage for the head, scalp and neck.",
          },
          {
            slug: "padam-abhyanga",
            badge: "Oil",
            title: "Padam Abhyanga",
            description: "Oil massage for the feet, which carry you through the day.",
          },
        ],
      },
      {
        number: "02",
        headingLead: "Heat, herbs",
        headingItalic: "and pressure.",
        subtitle: "Traditional methods that use herbal bundles, powders, tools and focused touch.",
        columns: 4,
        cards: [
          {
            slug: "pottli-therapy",
            badge: "Therapy",
            title: "Pottli therapy",
            description:
              "Warm herbal bundles pressed along the body, also known as Pinda Sweda.",
          },
          {
            slug: "marma-therapy",
            badge: "Therapy",
            title: "Marma therapy",
            description: "Gentle work on specific points of the body, drawn from Ayurvedic tradition.",
          },
          {
            slug: "udwarthanam",
            badge: "Therapy",
            title: "Udwarthanam",
            description: "A body treatment using herbal powders or pastes with rhythmic massage.",
          },
          {
            slug: "bamboo-therapy",
            badge: "Therapy",
            title: "Bamboo therapy",
            description: "Massage with smooth bamboo tools, using rolling and pressing movements.",
          },
        ],
      },
      {
        number: "03",
        headingLead: "Focused care",
        headingItalic: "and guidance.",
        subtitle: "Treatments for one area, and a consultation to choose where to begin.",
        columns: 4,
        cards: [
          {
            slug: "localised-basti",
            badge: "Care",
            title: "Kati, Janu and Griva Basti",
            description: "Warm oil held over the lower back, knee or neck.",
          },
          {
            slug: "lymphatic-drainage-therapy",
            badge: "Care",
            title: "Lymphatic drainage therapy",
            description: "Gentle, rhythmic touch along selected areas of the body.",
          },
          {
            slug: "herbal-body-wrap",
            badge: "Care",
            title: "Herbal body wrap",
            description: "A herbal preparation wrapped around the body for a period of rest.",
          },
          {
            slug: "ayurveda",
            badge: "Care",
            title: "Ayurveda consultation",
            description: "A conversation about your habits and routines, before any therapy is chosen.",
          },
        ],
      },
    ],
    before: STANDARD_BEFORE,
    conversation: {
      ctaLabel: "Book a wellness consultation",
      subtitle:
        "Book a wellness consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },

  "movement-recovery": {
    categoryId: "movement-recovery",
    door: "move",
    groups: [
      {
        number: "01",
        headingLead: "Reformer",
        headingItalic: "Pilates.",
        subtitle: "Group classes, class packs and one-to-one sessions on the reformer.",
        columns: 4,
        cards: [
          {
            slug: "pilates",
            badge: "Pilates",
            title: "Reformer Pilates · Group",
            description:
              "Controlled movement on the reformer, with adjustable spring resistance, in a small group.",
          },
          {
            slug: "pilates-8-class-pack",
            badge: "Pilates",
            title: "Pilates 8-class pack",
            description: "Eight classes, for a routine you can return to.",
          },
          {
            slug: "pilates-12-class-pack",
            badge: "Pilates",
            title: "Pilates 12-class pack",
            description: "Twelve classes, for making reformer practice part of your week.",
          },
          {
            slug: "private-pilates",
            badge: "Pilates",
            title: "Private Pilates",
            description: "One-to-one reformer sessions, for learning at your own pace.",
          },
        ],
      },
      {
        number: "02",
        headingLead: "Yoga, strength",
        headingItalic: "and mother care.",
        subtitle:
          "Group practice, gym training and one-to-one sessions through pregnancy and after birth.",
        columns: 4,
        cards: [
          {
            slug: "yoga",
            badge: "Movement",
            title: "Yoga · Group",
            description: "Breath-led group practice, to reconnect with movement.",
          },
          {
            slug: "gym-strength",
            badge: "Movement",
            title: "Gym membership",
            description: "A strength routine you can keep returning to.",
          },
          {
            slug: "prenatal-wellness",
            badge: "Movement",
            title: "Prenatal wellness · 1:1",
            description: "One-to-one movement during pregnancy, adapted as your body changes.",
          },
          {
            slug: "postnatal-recovery",
            badge: "Movement",
            title: "Postnatal recovery · 1:1",
            description:
              "One-to-one sessions for returning to movement after childbirth, in your own time.",
          },
        ],
      },
      {
        number: "03",
        headingLead: "Physiotherapy",
        headingItalic: "and recovery.",
        subtitle: "Assessment and guided sessions with our physio, plus device-led recovery.",
        columns: 4,
        cards: [
          {
            slug: "physiotherapy-assessment",
            badge: "Recovery",
            title: "Physiotherapy assessment",
            description:
              "A physiotherapist looks at pain, stiffness or movement difficulty before any plan.",
          },
          {
            slug: "physiotherapy-session",
            badge: "Recovery",
            title: "Physiotherapy session",
            description: "Guided sessions built around your condition and daily life.",
          },
          {
            slug: "ballancer",
            badge: "Recovery",
            title: "Ballancer compression",
            description: "A compression garment that inflates in a slow wave.",
          },
          {
            slug: "percussion-therapy",
            badge: "Recovery",
            title: "Percussion therapy",
            description: "A handheld device that delivers repeated pulses to soft tissue.",
          },
        ],
      },
    ],
    before: STANDARD_BEFORE,
    conversation: {
      ctaLabel: "Book a movement consultation",
      subtitle:
        "Book a movement consultation, or ask us a question first. Either way, you decide what happens next.",
    },
  },
};

export function getServiceCategoryLayout(categoryId: CategoryId): CategoryEditorialLayout {
  if (categoryId === "laser-hair-reduction") {
    return SERVICE_CATEGORY_LAYOUTS["advanced-aesthetics"];
  }
  return SERVICE_CATEGORY_LAYOUTS[categoryId] ?? SERVICE_CATEGORY_LAYOUTS["facials-peels"];
}
