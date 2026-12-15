/**
 * Copy for the pages beyond the homepage. Anything the studio has not confirmed yet is left out,
 * or marked as pending where a reader would look for it; nothing here is a placeholder shown as fact.
 */

/** Until the studio has a WhatsApp or phone line to link to, "ask us" goes to the question form. */
export const ASK_HREF = "/contact#question";
export const ASK_LABEL = "Ask a question";

export interface RowItem {
  mark: string;
  title: string;
  detail?: string;
}

export interface Faq {
  q: string;
  a?: string | null;
  pending?: boolean | string;
}

/** A term and its value. With `pending`, the value is still to be confirmed and only its name is shown. */
export interface Fact {
  term: string;
  value?: string;
  href?: string;
  pending?: string;
}

export interface CardItem {
  href: string;
  label?: string;
  title: string;
  line?: string;
  flags?: string[];
  action?: string;
}

export const philosophyPage = {
  label: "Our philosophy",
  title: "Come back to yourself.",
  lead: "NURION is a beauty and longevity lounge in Dwarka, New Delhi. We bring aesthetic care, movement, recovery and wellness together under one roof, so you can explore what suits you without visiting several different places.",
  symbol: {
    label: "The symbol · Saisei",
    title: "Sai, again. Sei, life.",
    copy: "Saisei means renewal. NURION began with a simple idea: looking after yourself should feel like coming back to yourself. Renewal is at the heart of the lounge, from the care on offer to the space in which it happens.",
  },
  beliefs: {
    title: "What we believe",
    items: [
      { mark: "I", title: "Renewal is the philosophy.", detail: "Care for how you look, feel, move and age, as one practice." },
      { mark: "II", title: "Considered care is the difference.", detail: "We listen first, assess before treating, and explain every option." },
      { mark: "III", title: "Feeling well is the promise.", detail: "A calm space you want to come back to, not a clinic you rush through." },
    ] as RowItem[],
  },
  care: {
    title: "How we care",
    items: [
      { mark: "01", title: "Listen", detail: "A visit starts with a conversation about what matters to you and what you’ve already tried." },
      { mark: "02", title: "Assess", detail: "Clinician-led treatments are offered only after an individual assessment." },
      { mark: "03", title: "Plan", detail: "Our team explains what each option involves and helps you decide where to start." },
    ] as RowItem[],
  },
  close: { title: "Start with a conversation.", book: "Book a consultation", team: "Meet the founders" },
};

export const teamPage = {
  label: "Our team",
  title: "The people behind your care.",
  foundersLabel: "Our founders",
  foundersLead: "Clinical experience, hospitality and an athlete's understanding of recovery, brought together in one lounge.",
  founders: [
    {
      role: "Founder", name: "Dr. Ujala Roy", focus: "Skin and facial aesthetics",
      copy: [
        "Dr. Ujala Roy holds a Bachelor of Dental Surgery (BDS) and is registered with the Bihar State Dental Council. She completed a Diploma in Facial Aesthetics with an A grade at the International Academy of Aesthetics & Medicine in 2023.",
        "She previously served as Clinic Head at Rejové Clinique, Delhi, and worked with VLCC from August 2022 to May 2024. Her experience includes skin consultations, injectables such as Botox and fillers, PRP, skin resurfacing and clinical management.",
      ],
    },
    {
      role: "Co-founder", name: "Rajeev Roushan", focus: "Space, hospitality and operations",
      copy: [
        "An engineer and law graduate by education and an entrepreneur by passion, Rajeev has built and runs his own café brand.",
        "At NURION he brings design, legal structure and hospitality together to create a warm, well-run space where people feel welcome.",
      ],
    },
    {
      role: "Co-founder", name: "Rahul Ratn", focus: "Recovery and everyday wellbeing",
      copy: [
        "Rahul represented Patna in age-group cricket and Bihar in the U19 Vinoo Mankad and Cooch Behar trophies.",
        "His sporting journey shapes his belief in recovery. His vision is to make recovery and wellness part of everyday life.",
      ],
    },
  ],
  team: {
    title: "Considered care",
    lead: "Our clinical and wellness team, bringing together aesthetic care, movement, recovery and Ayurveda under one roof.",
    roles: ["Medical lead", "Skin therapist", "Physiotherapist", "Pilates & movement lead"],
  },
  close: { title: "Meet us in person.", cta: "Book a consultation" },
};

export const loungePage = {
  label: "The lounge · Dwarka",
  title: "A space made for calm.",
  cta: "Book a visit",
  hour: {
    label: "The NURION hour",
    title: "An hour that belongs to you.",
    steps: [
      { mark: "1", title: "Arrive", detail: "Leave the outside world behind." },
      { mark: "2", title: "Talk", detail: "A short conversation about today." },
      { mark: "3", title: "Care", detail: "Your treatment or session, unhurried." },
      { mark: "4", title: "Rest", detail: "Time in the lounge, a warm drink." },
      { mark: "5", title: "Step back out", detail: "Leave feeling renewed." },
    ] as RowItem[],
  },
  plan: {
    title: "Plan your visit",
    bring: { term: "What to bring", value: "Nothing. Robes and towels provided." } as Fact,
  },
};

/** The Recovery door has its own words; the other three are drawn from the catalogue. */
export const recoveryDoor = {
  lead: "Take a moment to slow down and explore ways to rest and recover.",
  ways: {
    title: "Ways to recover",
    lead: "Explore heat, cold and pressure-based sessions. We'll check suitability first.",
  },
  visit: {
    title: "A recovery visit",
    steps: [
      { mark: "Arrive", title: "Leave the outside world behind", detail: "Change, settle in, a warm drink." },
      { mark: "Talk", title: "A short check-in", detail: "We confirm what suits you today." },
      { mark: "Recover", title: "Your session", detail: "Heat, cold or pressure, guided by our team." },
      { mark: "Rest", title: "Step back out", detail: "Time in the lounge before you leave." },
    ] as RowItem[],
  },
};

export const doorPage = { others: "Other ways in" };

export const servicesPage = {
  title: "Services",
  lead: "Explore the services at the NURÍON lounge in Dwarka.",
  footnote: "Pre-launch list; availability to confirm. Clinician-led treatments are offered only after an individual assessment, and are subject to the required approvals."
};
