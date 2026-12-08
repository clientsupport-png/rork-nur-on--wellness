/**
 * The menu, by division, as the pre-launch brief lists it.
 *
 * A service carries only what the lounge has supplied. The six detail fields are optional: the interface
 * renders the ones that are present and nothing in place of the ones that are not. No durations, prices,
 * outcomes or claims are written here until the lounge provides them.
 */

/** How a line of the menu is delivered. `medical` lines are clinician-led and follow an assessment. */
export type CareKind = "cosmetic" | "wellness" | "medical";

export interface ServiceDetail {
  /** What the service involves. */
  involves?: string;
  /** What it is for. */
  purpose?: string;
  /** What to expect on the day. */
  expect?: string;
  /** Who it may suit. */
  suits?: string;
  /** What must happen before it is offered. */
  consultation?: string;
  /** Who carries it out. */
  practitioner?: string;
}

export interface Service extends ServiceDetail {
  name: string;
  /** The brief's one-line descriptor. */
  descriptor?: string;
  /** Clinician-led: offered only after an individual assessment. Marked with an asterisk. */
  clinician?: boolean;
}

export interface Division {
  letter: "A" | "B" | "C" | "D" | "E" | "F";
  name: string;
  /** The division's general character. Individual lines marked `clinician` are medical-led regardless. */
  kind: Exclude<CareKind, "medical">;
  services: readonly Service[];
}

export const DETAIL_LABELS: Record<keyof ServiceDetail, string> = {
  involves: "What it involves",
  purpose: "Purpose",
  expect: "What to expect",
  suits: "Who it may suit",
  consultation: "Consultation",
  practitioner: "Practitioner",
};

export const KIND_LABELS: Record<CareKind, string> = {
  cosmetic: "Cosmetic",
  wellness: "Wellness",
  medical: "Medical-led",
};

export const divisions: readonly Division[] = [
  {
    letter: "A",
    name: "Skin and face",
    kind: "cosmetic",
    services: [
      { name: "HydraFacial", descriptor: "Cleanse, exfoliate, hydrate" },
      { name: "Diode laser hair reduction", descriptor: "Long-term hair reduction" },
      { name: "HIFU face", descriptor: "Non-invasive skin tightening" },
      { name: "MNRF microneedling", descriptor: "Texture and scarring concerns" },
      { name: "Pico laser, Er:YAG resurfacing", descriptor: "Pigmentation and resurfacing" },
      { name: "Face contouring" },
      {
        name: "Injectables",
        descriptor: "Botox, fillers, threads, boosters",
        clinician: true,
        consultation: "Facial analyser assessment first.",
        practitioner: "Clinician-administered only.",
      },
      { name: "Facial analyser" },
    ],
  },
  {
    letter: "B",
    name: "Body contouring",
    kind: "cosmetic",
    services: [
      { name: "BodySure contouring" },
      { name: "Cavitation and vacuum", descriptor: "Focused cavitation + pulsed vacuum" },
      { name: "RF, roller and infrared", descriptor: "RF, roller massage + infrared" },
      { name: "Body HIFU", descriptor: "Selected body applications" },
      { name: "Haguihara® Lymphatic Drainage", descriptor: "Touch-led bodywork" },
      { name: "Ballancer lymphatic care, BCA body analysis", descriptor: "Lymphatic care; measure progress" },
      { name: "EMS suit" },
    ],
  },
  {
    letter: "C",
    name: "Hair and scalp",
    kind: "cosmetic",
    services: [
      { name: "Scalp analysis", descriptor: "Magnified scalp assessment" },
      { name: "Keralight Korean Hair Spa", descriptor: "Cleansing, massage and scalp care" },
      { name: "Hair Mist, Salon services", descriptor: "Finishing and everyday care" },
    ],
  },
  {
    letter: "D",
    name: "Recovery",
    kind: "wellness",
    services: [
      { name: "Far-Infrared Sauna", descriptor: "Controlled warmth and time to rest" },
      { name: "Cold Plunge", descriptor: "Guided cold-water immersion" },
      { name: "Contrast Ritual", descriptor: "Guided warmth and cold exposure" },
    ],
  },
  {
    letter: "E",
    name: "Fitness and movement",
    kind: "wellness",
    services: [
      { name: "Gym and strength, Pilates, Yoga", descriptor: "Strength, control, flexibility" },
      { name: "EMS-assisted training", descriptor: "Supervised muscle stimulation" },
      { name: "Personal programmes", descriptor: "Goal-led, across all divisions" },
    ],
  },
  {
    letter: "F",
    name: "Holistic and women's wellness",
    kind: "wellness",
    services: [
      { name: "Ayurveda", descriptor: "Consultations and therapies" },
      { name: "Holistic relaxation" },
      { name: "Prenatal care, Postnatal care", descriptor: "Programmes after screening" },
      { name: "Personal programmes" },
    ],
  },
];

export const menuNotes = {
  status: "Pre-launch list; availability to confirm.",
  detail: "Details are confirmed at consultation.",
  clinician: "Offered only by a clinician, after an individual assessment.",
} as const;
