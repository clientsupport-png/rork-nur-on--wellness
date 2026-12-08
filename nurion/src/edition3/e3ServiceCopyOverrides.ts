export interface E3ServiceSectionCopy {
  readonly heading: string;
  readonly paragraphs?: readonly {
    readonly text: string;
    readonly italic?: boolean;
  }[];
  readonly bullets?: readonly string[];
}

export interface E3ServiceCopyOverride {
  readonly introLead?: string;
  readonly intro?: string;
  readonly sections?: readonly E3ServiceSectionCopy[];
  readonly careNote?: string;
  readonly suitabilityHeading?: string;
  readonly chosen?: readonly string[];
  readonly beforeYouBookHeading?: string;
  readonly talk?: readonly string[];
}

/**
 * Edition 3 service copy overrides.
 * Kept scoped to Edition 3 so Edition 1 and Edition 2 copy stays untouched.
 */
export const e3ServiceCopyOverrides: Readonly<Record<string, E3ServiceCopyOverride>> = {
  hydrafacial: {
    suitabilityHeading: "Ideal for individuals who:",
    chosen: [
      "Want a quick skin refresh before an event or after a busy week",
      "Have dull, tired or congested skin",
      "Prefer a gentle, non-invasive, no-needle facial",
    ],
    beforeYouBookHeading: "Consult our team if you:",
    talk: [
      "Have active acne breakouts, rashes or very sensitive skin",
      "Have recently undergone a peel, laser treatment or used retinoids",
      "Are pregnant or currently undergoing any medical skin treatment",
    ],
  },
  "ayurvedic-face-therapy": {
    intro:
      "A traditional, touch-led facial ritual designed to calm the senses, gently nourish the skin and offer a deeply restorative break from device-based treatments.",
    sections: [
      {
        heading: "Understanding the Experience",
        paragraphs: [
          {
            text: "Ayurvedic Face Therapy blends gentle cleansing, therapeutic facial massage and herbal formulations tailored to your skin. Rooted in traditional wellness practices, it focuses on relaxation, circulation and restoring natural balance to both skin and mind.",
          },
        ],
      },
      {
        heading: "Your NURÍON Visit",
        paragraphs: [
          {
            text: "Each session is personalised based on your skin type, sensitivities and comfort with botanical oils and herbs. Performed in a calm, unhurried setting, the experience allows you to slow down while giving your skin thoughtful, nurturing care.",
          },
        ],
      },
    ],
    careNote:
      "Each experience is shaped by an individual skin assessment and clinician-led guidance.",
  },
  "red-light-facial": {
    intro:
      "A gentle, light-based facial designed to support skin renewal, calm inflammation and enhance overall radiance without heat or downtime.",
    sections: [
      {
        heading: "Understanding the Experience",
        paragraphs: [
          {
            text: "Red Light Facial uses low-level red and near-infrared light to gently energise skin cells and support natural repair processes. Known for promoting a healthier, more refreshed appearance, it works quietly beneath the surface while remaining completely non-invasive and comfortable.",
          },
        ],
      },
      {
        heading: "Your NURÍON Experience",
        paragraphs: [
          {
            text: "During the session, light panels are carefully positioned over the skin while you rest comfortably with protective eyewear.",
          },
          {
            text: "Warm, soothing and effortless, the treatment requires no recovery time and can be enjoyed on its own or paired with other facials for enhanced skin care.",
          },
        ],
      },
    ],
    careNote: "Each session is tailored to your skin's needs following an individual assessment.",
  },
  microdermabrasion: {
    introLead: "Reveal smoother, brighter and naturally radiant skin.",
    intro:
      "Microdermabrasion is a gentle, non-invasive skin resurfacing treatment that delicately exfoliates the outermost layer of dull, dead skin cells — helping restore freshness, clarity and a refined texture.",
    sections: [
      {
        heading: "The Science Behind It",
        paragraphs: [
          {
            text: "Over time, environmental stress, sun exposure and natural cellular slowdown leave dead cells sitting on the skin's surface. Using precision diamond-tip exfoliation paired with controlled gentle suction, microdermabrasion lifts away this build-up while stimulating microcirculation and encouraging natural cellular renewal.",
          },
        ],
      },
      {
        heading: "Benefits for Your Skin",
        bullets: [
          "Softens rough and uneven skin texture",
          "Brightens dull, tired-looking skin",
          "Refines the appearance of enlarged pores",
          "Helps smooth mild fine lines and surface marks",
          "Enhances absorption of nourishing serums and skincare",
        ],
      },
      {
        heading: "Your NURÍON Experience",
        paragraphs: [
          {
            text: "Every session begins with a personalised skin evaluation to tailor exfoliation depth and care to your skin's exact needs. The treatment is comfortable, quick and followed by soothing hydration and sun protection — leaving your skin instantly fresher, softer and visibly renewed with minimal to no downtime.",
          },
          {
            text: "Let science bring out the natural beauty of your skin.",
            italic: true,
          },
          {
            text: "Book your personalised consultation at NURÍON today.",
          },
        ],
      },
    ],
  },
};
