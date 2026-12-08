/**
 * NURION brand content.
 *
 * Every line here comes from the client brief or the brand deck, word for word. Nothing is invented:
 * where neither gives copy, the field is left out and the interface does not render it. Details the
 * lounge has not confirmed are listed in `pending` and shown with a dagger.
 *
 * The name is spelt as the brand deck spells it and as the logo draws it: NURION, without an accent.
 */

export const brand = {
  name: "NURION",
  descriptor: "Beauty & Longevity Lounge",
  location: "Dwarka, New Delhi",
  tagline: "The Beauty of Feeling Well.",
  positioning: "A more considered way to look after yourself.",
  campaign: "Come Back to Yourself.",
  essence: "Considered Care.",
  values: ["Individuality", "Integrity", "Expertise", "Respect", "Continuity", "Thoughtfulness"],
} as const;

const phoneNumber = "+918920869034";
const instagramUrl = "https://www.instagram.com/nurionlife?hvrq=MWsxZG1zdzI0cXFxbQ%3D%3D&utm_source=qr";

export const loungeDetails = {
  address: "NO.58, SECOND FLOOR\nSECTOR-12-B, DWARKA, NEW DELHI",
  phoneDisplay: "+91 89208 69034",
  phoneHref: `tel:${phoneNumber}`,
  whatsAppHref: `https://wa.me/${phoneNumber.slice(1)}`,
  email: "hello@nurionlife.com",
  emailHref: "mailto:hello@nurionlife.com",
  social: [
    { label: "Instagram", href: instagramUrl },
    { label: "Facebook", href: instagramUrl },
  ],
};

export const navigation = [
  { label: "Explore", href: "#explore" },
  { label: "Our Philosophy", href: "#philosophy" },
  { label: "Experiences", href: "#experiences" },
  { label: "Contact", href: "#contact" },
] as const;

export const bookLabel = "Book a consultation";

export const hero = {
  title: ["The Beauty of", "Feeling Well."],
  filmCopy: [
    "Your wellbeing has a seat waiting.",
    "The appointment to yourself is booked",
    "Be on time for yourself.",
    "The pioneers of Modern Wellness",
    "Redefining Modern Wellness.",
  ],
  primaryCta: "Explore the Experience",
  secondaryCta: "Book a Consultation",
} as const;

/** The symbol: Saisei, written with the characters for "again" and "life". */
export const symbol = {
  label: "The symbol",
  name: "Saisei",
  beats: [
    { glyph: "再", reading: "sai", word: "Again." },
    { glyph: "生", reading: "sei", word: "Life." },
    { glyph: "再生", reading: "saisei", word: "Renewal." },
  ],
} as const;

export const philosophy = {
  label: "Our Philosophy",
  title: ["Beauty and wellbeing", "belong together."],
  manifesto: [
    "We spend our lives doing, achieving, caring. Looking after ourselves becomes one more thing on the list.",
    "We believe it should feel different.",
    "Natural. Considered. Like you.",
  ],
} as const;

export const ideas = [
  { index: "01", name: "Wholeness", line: "Everything connects; nothing is oversold." },
  { index: "02", name: "Individuality", line: "Listening before recommending." },
  { index: "03", name: "Renewal", line: "An emotional promise, not a medical one." },
] as const;

export const categories = [
  { name: "Beauty", line: "How I look" },
  { name: "Recovery", line: "How I feel" },
  { name: "Movement", line: "How I move" },
  { name: "Longevity", line: "How I age" },
] as const;

export type DoorId = "move" | "pause" | "expert-care";
export type InterestId = DoorId | "longevity" | "unsure";

export interface Door {
  id: DoorId;
  index: string;
  /** As the brief sets it, in capitals. Used where the door is a form value. */
  label: string;
  /** As a heading. */
  name: string;
  line: string;
  /** What stands behind the door. */
  services: readonly string[];
  /** A condition stated wherever the door is opened. */
  note?: string;
}

/** The three doors into NURION. */
export const doors: readonly Door[] = [
  {
    id: "move",
    index: "01",
    label: "MOVE",
    name: "Move",
    line: "Activity, strength and energy.",
    services: [
      "Gym and strength",
      "Pilates",
      "Yoga",
      "EMS-assisted training",
      "Prenatal and postnatal movement",
    ],
  },
  {
    id: "pause",
    index: "02",
    label: "PAUSE",
    name: "Pause",
    line: "Rest, recover, reset.",
    services: [
      "FIR sauna cabin",
      "Ice cold plunge",
      "Korean hair spa",
      "Ayurveda and relaxation",
      "Ballancer lymphatic care",
    ],
  },
  {
    id: "expert-care",
    index: "03",
    label: "EXPERT CARE",
    name: "Expert Care",
    line: "Assessed, practitioner-led care.",
    services: [
      "Skin and facial aesthetics",
      "HydraFacial",
      "HIFU",
      "MNRF",
      "Laser treatments",
      "Body contouring",
      "Haguihara® Lymphatic Drainage",
      "Specialist consultations",
    ],
    note: "Expert Care starts with assessment; medical care stays separate.",
  },
];

export const doorsIntro = {
  label: "Explore",
  title: ["Three doors", "into NURION."],
} as const;

/** The NURION Hour. */
export const hour = {
  label: "The NURION Hour",
  title: ["An hour that", "belongs to you."],
  stages: [
    { id: "arrive", index: "01", name: "Arrive", line: "Leave the outside world behind." },
    { id: "reset", index: "02", name: "Reset", line: "Settle into your chosen ritual." },
    { id: "experience", index: "03", name: "Experience", line: "Enjoy considered, personal care." },
    { id: "return", index: "04", name: "Return", line: "Leave feeling renewed." },
  ],
} as const;

export const care = {
  label: "Considered Care",
  title: ["Care that", "understands you."],
  lead: "NURION makes premium self-care easier to choose, easier to experience and easier to keep.",
  steps: [
    { index: "01", name: "Understand", line: "Goals and suitability." },
    { index: "02", name: "Guide", line: "Options, price and risks." },
    { index: "03", name: "Experience", line: "Trained hands and thoughtful care." },
    { index: "04", name: "Reflect", line: "How did it feel?" },
    { index: "05", name: "Continue", line: "An optional next step." },
  ],
  highlights: ["Honest consultations", "Transparent information", "Protected appointment time", "Continuity"],
  /** Operating promises from the brand deck. Shown with a dagger until the lounge signs them off. */
  promises: [
    { name: "Easier to choose", line: "Three doors, honest consultation, prices shown upfront." },
    { name: "Easier to experience", line: "On-time starts, practitioner-led, privately paced." },
    { name: "Easier to keep", line: "A reserved routine, remembered by name." },
  ],
} as const;

export const values = {
  label: "Values",
  title: ["Considered Care,", "Personal to You."],
  items: [
    { name: "Individuality", line: "Person before service" },
    { name: "Integrity", line: "The truth on cost and limits" },
    { name: "Expertise", line: "Qualified people, proper protocols" },
    { name: "Respect", line: "Privacy, dignity, consent" },
    { name: "Continuity", line: "Consistent, visit after visit" },
    { name: "Thoughtfulness", line: "Every detail intended" },
  ],
} as const;

export const people = {
  label: "People",
  title: ["Expert hands.", "Human understanding."],
  voice: "It's your first visit. We'll explain everything before we begin.",
  /** What each profile will carry once the lounge supplies its team. */
  profile: ["Name", "Role", "Verified qualifications", "Areas of expertise", "Approach to care"],
} as const;

export const environment = {
  label: "The Lounge",
} as const;

export const journal = {
  label: "Journal",
  categories: [
    { name: "Rituals and Recovery", line: "Hot. Cold. Repeat." },
    { name: "Sensory Care", line: "Pressure points, pure calm." },
    { name: "Myth vs Fact", line: "Playful formats, a serious point." },
    { name: "Skin Science, Simply", line: "Explain the why, beautifully." },
    { name: "Technology, Demystified", line: "“Wait… what are those?”" },
    { name: "Practitioners and Real Results", line: "Faces you'll come to trust." },
    { name: "Evidence You Can Read", line: "Show what people actually notice." },
    { name: "Community and Moments", line: "Ritual as an event, not a service." },
  ],
} as const;

export const conversation = {
  title: ["Begin with a", "conversation."],
  line: "Find your way to feeling well.",
} as const;

export const finale = {
  title: ["Come Back", "to Yourself."],
  cta: "Begin Your NURION Experience",
  closing: [
    "Renewal is the philosophy.",
    "Considered care is the difference.",
    "The beauty of feeling well is the promise.",
  ],
} as const;

/**
 * Stated wherever a visitor can ask about treatments. Injectables, hyperbaric oxygen and IV therapies
 * are clinician-led and never offered without assessment.
 */
export const careNotice =
  "Some treatments are clinician-led. They are offered only after an individual assessment, and are subject to the required approvals and availability.";

export const imageryNotice =
  "Concept imagery includes AI-generated illustrations and references from the NURION brand deck. These are not verified photos of the lounge, its team, clients, equipment or treatment results.";

/** Details the client still has to supply. Shown with a dagger and never guessed. */
export const pending = {
  footnote: "To be confirmed before launch.",
  team: "Team profiles",
  journal: "First entries",
  visit: ["Full address", "Opening hours"],
  contact: ["Telephone", "WhatsApp", "Email"],
  follow: ["Social channels"],
  legal: ["Privacy policy", "Terms"],
} as const;
