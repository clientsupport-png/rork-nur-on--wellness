import { conceptSources, doorImages, environmentImages, journalImages, peopleImages, type ConceptImage } from "./imagery";

export interface JournalBlock {
  kind: "p" | "h" | "aside" | "note";
  text: string;
  label?: string;
  cta?: string;
}

interface JournalPost {
  slug: string;
  topic: string;
  title: string;
  dek: string;
  lead?: string;
  image: ConceptImage;
  body: JournalBlock[];
  clinicianDraft?: true;
}

const paragraphs = (...texts: string[]): JournalBlock[] => texts.map((text) => ({ kind: "p", text }));

export const journalPage = {
  title: "The NURION Journal",
  breadcrumb: "Blogs",
  draft: "Draft for clinician review.",
  editorial: "AI-assisted editorial. For general information, not personal medical advice.",
};

export const journalCover: ConceptImage = {
  file: "nurion-journal-cover-v1", width: 1920, height: 1024, smallWidth: 900,
  shows: "four women stretching on terracotta mats on a lawn beside the water.",
};

export const journalMedia = (image: ConceptImage) => ({
  ...conceptSources(image),
  style: image.focus ? { objectPosition: image.focus } : undefined,
});

export const journalPosts: readonly JournalPost[] = [
  {
    slug: "your-first-consultation",
    topic: "First visit",
    title: "Your first consultation: what to ask",
    dek: "Three questions to bring when you aren’t sure where to start.",
    image: peopleImages.consult,
    body: paragraphs(
      "A good first conversation doesn’t begin with the name of a treatment. It begins with a sentence you can say without looking at a menu: I want to move with more confidence. I’m curious about my skin. I don’t know what I need yet. All three are useful starting points.",
      "Before you go, write down one goal and anything you would like the practitioner to know. That could be previous treatments, an injury, a medication, or a concern you haven’t found the right words for. You can bring notes rather than relying on your memory when someone asks.",
      "Start with: what are my options, including doing nothing for now? Then ask what a first session would involve and which risks or side effects apply to you. Finally, ask what the full cost would be and how much time to leave for the visit and any aftercare.",
      "If something isn’t clear, ask for it in plain language. It’s fine to take the information home, think it over, or seek another opinion. You can leave a consultation with more clarity without booking anything that day.",
    ),
  },
  {
    slug: "far-infrared-sauna",
    topic: "Recovery",
    title: "Far-infrared sauna: before your first visit",
    dek: "What to ask before you try an unfamiliar kind of heat.",
    image: { file: "env_recovery_warm", width: 1152, height: 1536, smallWidth: 676, shows: "a linen daybed in a softly lit room.", focus: "50% 60%" },
    body: paragraphs(
      "‘Infrared’ describes how the sauna delivers heat, not a promise about what it will do for you. Instead of choosing by the name alone, ask how the cabin is used, what conditions to expect, and who is available if you need help.",
      "Ask how to pause or end the session before you start. You don’t need to match someone else’s tolerance or stay until a timer finishes. If you feel unwell, leave the heat and tell someone rather than trying to sit it out.",
      "Share any relevant health conditions, medications or pregnancy with your clinician before trying heat exposure if you are unsure whether it is appropriate. A sauna isn’t a substitute for medical care, and it’s reasonable to decide that it’s not right for you.",
      "A warm shower and a few quiet minutes may be more practical on days when the idea of a session feels like another appointment. Rest doesn’t have to come with a booking or a piece of equipment.",
    ),
  },
  {
    slug: "pilates-or-ems",
    topic: "Movement",
    title: "Pilates or EMS: two different ways to move",
    dek: "How the sessions differ, and what to ask before choosing either one.",
    image: { file: "env_studio_warm", width: 1536, height: 1024, smallWidth: 900, shows: "Pilates reformers arranged in a sunlit studio." },
    body: paragraphs(
      "Pilates is a movement practice. A class might use a mat, a machine called a reformer, or both. You’ll generally repeat a set of guided movements and adjust how you perform them with input from the instructor.",
      "EMS stands for electrical muscle stimulation. In an exercise setting, a device delivers electrical impulses to the muscles while you work with an instructor. That makes it a different experience, not a shorter version of Pilates. Ask the provider how they screen participants and whether EMS is appropriate for you before trying it.",
      "If you’re choosing between the two, think about what you’d like the first session to feel like. Do you want time to learn a movement and repeat it? Would you rather watch a demonstration before joining in? How much individual instruction will you have? You can ask these questions without committing to a package.",
      "Make a note afterwards about the things that don’t show up on a brochure: whether the pace suited you, whether you felt comfortable asking for a change, and whether you could realistically come back. Those answers may be more useful than any side-by-side list.",
    ),
  },
  {
    slug: "bridal-skin-and-hair-timeline",
    topic: "Skin",
    title: "A calmer skin and hair plan before a wedding",
    dek: "From three months out to the week of, make space for the routines you already trust.",
    image: environmentImages.treatment,
    body: paragraphs(
      "Three months out, make a list of what already works for you and what you’d like help with. If you’re considering a treatment, bring the wedding date to your appointment and ask about timing, possible reactions and aftercare. You don’t need to fit in a treatment just because someone recommended it.",
      "About a month out, if you’re doing a hair or makeup trial, take a picture near a window. Wear it for part of the day if you can. How it feels after a few hours can tell you as much as how it looks when you first leave the chair.",
      "In the final week, give yourself fewer decisions. Set aside products you already know you tolerate, and don’t feel obliged to experiment just before the event. If you’re dealing with a new skin or scalp concern, ask a qualified professional rather than guessing at a quick fix.",
      "On the day, put the things you actually reach for in one small bag and hand it to someone you trust. That is one fewer detail to hold in your head when you’d rather be in the room with everyone else.",
    ),
  },
  {
    slug: "what-the-facial-analyser-shows",
    topic: "Skin",
    title: "What a facial analyser can—and can’t—show",
    dek: "How to read a skin image without mistaking it for a diagnosis.",
    image: doorImages["expert-care"],
    body: paragraphs(
      "A facial analyser captures images of skin under particular lighting conditions. Depending on the device, a practitioner might use those images to discuss visible features such as texture or uneven tone. The image is a starting point for questions, not a verdict about the health of your skin.",
      "If a display uses coloured overlays or scores, ask what those colours and numbers represent. Ask whether the image is showing something the camera captured directly or an estimate made by software. The distinction matters more than how dramatic the display looks.",
      "For a follow-up comparison, ask whether the images were taken under similar lighting, with similar settings and skin preparation. You can also ask who can see your photos, how long they’re kept, and whether you can opt out. These are ordinary questions when someone is capturing a close-up image of your face.",
      "If your concern is a new or changing spot, a rash, or a persistent symptom, bring it to a qualified clinician. A cosmetic image cannot replace a medical examination.",
    ),
  },
  {
    slug: "small-habits",
    topic: "Longevity",
    title: "Small habits that fit a busy week",
    dek: "Start with something you can still do on a day that doesn’t go to plan.",
    image: { file: "journal_water_warm", width: 1536, height: 1024, smallWidth: 900, shows: "an open notebook and a glass of water in late afternoon light." },
    body: paragraphs(
      "Start with something that happens anyway. You put on the kettle, reach the end of a meeting, or arrive home. That ordinary moment can remind you to do one small thing you’ve been meaning to make time for.",
      "Choose an action you can describe in a line. ‘When I close my laptop, I’ll step outside for a moment’ is easier to remember than ‘I’ll look after myself after work.’ If you don’t have a place to go outside, pick a version that suits where you are. The point is to make the first step obvious.",
      "Look at what stopped you on your busiest day. Maybe your walking shoes were in the wrong bag, or you always remembered when it was already dark. Change that one detail before assuming you need more discipline.",
      "Try it for a week without buying anything to track it. At the end, ask whether the habit was useful and whether you want to keep it. If it wasn’t a fit, changing it is a better use of your time than chasing a perfect streak.",
    ),
  },
  {
    slug: "cold-plunge-or-sauna",
    topic: "Recovery",
    title: "Cold plunge or sauna: what each one is",
    dek: "Heat and cold, in plain words: what happens in each, and how to choose your first session.",
    lead: "Heat and cold, in plain words, and how to choose your first session.",
    image: journalImages.petal,
    clinicianDraft: true,
    body: [
      { kind: "p", text: "Heat and cold are two of the oldest ways people have used to rest and reset. Far-infrared sauna and cold-water immersion offer two very different experiences." },
      { kind: "h", text: "The sauna: gentle, steady warmth" },
      { kind: "p", text: "A far-infrared session warms the body gradually. Many guests use it to unwind at the end of a long day. Sessions are short, and you can step out at any time." },
      { kind: "h", text: "The plunge: short and bracing" },
      { kind: "p", text: "Cold-water immersion lasts only minutes and is always guided. Our team checks your health history first, because cold exposure isn't right for everyone." },
      { kind: "aside", label: "Try both in one visit", text: "Not sure which suits you? Ask at a Recovery consultation.", cta: "Book a Recovery consultation" },
      { kind: "h", text: "Which should you start with?" },
      { kind: "p", text: "If you're new to both, most people start with heat. Your consultation is the place to talk it through: we'll ask about your routine and any health conditions, then suggest a first session." },
      { kind: "note", text: "This article describes experiences, not medical outcomes. Speak to your doctor if you have a heart condition, are pregnant, or have any concerns." },
    ],
  },
];

export const journalPost = (slug: string | undefined) => journalPosts.find((post) => post.slug === slug);
