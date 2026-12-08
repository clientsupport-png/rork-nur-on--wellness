import { doorImages, hourImages, type ConceptImage } from "./imagery";
import { additionalServiceMedia, servicePhoto } from "./serviceCategoryMedia";

export const renewal = {
  label: "Our philosophy",
  copy: [
    "Step into NURÍON, a space where beauty, wellness and longevity come together.",
    "Discover a more considered approach to caring for",
    "How You Look | How You Feel",
    "How You Move | How You Age",
    "All designed to bring you back to yourself.",
  ].join("\n"),
  startHeading: "Choose the right point to start",
  startCopy: "From advanced aesthetics and hair care to body sculpting, Pilates, recovery and Ayurveda, explore NURÍON's experiences and discover the care that feels right for you.",
};

const portrait = (alt: string) => ({ url: "", alt, focus: "50% 50%", concept: false });

export const founder = {
  heading: "Our Founders",
  profiles: [
    {
      name: "Dr. Ujala Roy",
      role: "Founder",
      image: { ...portrait("Dr. Ujala Roy"), focus: "50% 24%" },
      copy: "Dr. Ujala Roy holds a Bachelor of Dental Surgery (BDS) degree and is registered with the Bihar State Dental Council. She completed a Diploma in Facial Aesthetic with an A grade at the International Academy of Aesthetics & Medicine by Dr. Akanksha Singh in 2023.\n\nShe previously served as Clinic Head at Rejové Clinique, Delhi, and worked with VLCC from August 2022 to May 2024. Her experience includes skin consultations, injectable treatments such as Botox and fillers, PRP, skin resurfacing, and clinical management.",
    },
    {
      name: "Rajeev Roushan",
      role: "Co-founder",
      image: portrait("Rajeev Roushan"),
      copy: "An engineer and law graduate by education and an entrepreneur by passion, Rajeev Roushan has built and successfully runs his own café brand. At Nurion, he combines his grounding in design and legal structure with experience in hospitality and business operations to create a warm, thoughtfully managed space where people feel welcome and cared for.",
    },
    {
      name: "Rahul Ratn",
      role: "Co-founder",
      image: portrait("Rahul Ratn"),
      copy: "Rahul Ratn, co-founder of Nurion, has represented Patna across age-group cricket and Bihar in the U19 Vinoo Mankad and Cooch Behar trophies. His sporting journey shapes his belief in the importance of recovery and wellbeing—a perspective he brings to Nurion’s wellness and recovery offerings.\n\nHis vision for Nurion is to make recovery and wellness part of everyday life, helping people feel better, move better, and stay active.",
    },
  ],
};

export const teamProfile = { name: "", role: "", experience: "", image: portrait("NURION team portrait") };
export const team = {
  label: "The team",
  title: "Considered Care",
  profiles: Array.from({ length: 4 }, () => ({ ...teamProfile, image: { ...teamProfile.image } })),
};

// Existing consultation interest values for the first three areas are kept for delivery compatibility.
export const gateways = [
  { id: "expert-care", index: "01", name: "Beauty", line: "How I look" },
  { id: "pause", index: "02", name: "Recovery", line: "How I feel" },
  { id: "move", index: "03", name: "Movement", line: "How I move" },
  { id: "longevity", index: "04", name: "Longevity", line: "How I age" },
] as const;

export const gatewayImages = { ...doorImages, longevity: hourImages.reset };
export const revealImage = hourImages.arrive;
export const gatewayIntro = { label: "Explore NURION", title: "Four ways in.", hint: "Choose a door" };
export const sharedReveal = { name: "NURÍON", lines: ["One reason to", "choose, trust and", "return"], menuLabel: "Explore services" };

// Used to recognise unedited image slots in older Studio editions.
export const previousServicePanelImages = {
  A: additionalServiceMedia["facials-cover"],
  B: servicePhoto("ems-training"),
  C: servicePhoto("keralight"),
  D: servicePhoto("contrast-ritual"),
  E: additionalServiceMedia["movement-cover"],
  F: servicePhoto("shirodhara"),
};

const categoryCover = (slug: string, width: number, height: number, smallWidth: number, focus: string, shows: string): ConceptImage => ({
  file: `category-${slug}-client-v1`, width, height, smallWidth, focus, shows, concept: false,
});

export const serviceVisuals = {
  A: { name: "Facials & Peels", line: "Explore facials, peels and skin care.", image: categoryCover("facials", 736, 1313, 480, "50% 41%", "A facial mask being brushed onto a guest’s cheek") },
  B: { name: "Body Performance", line: "Body contouring and care.", image: categoryCover("body", 736, 1054, 480, "50% 54%", "A woman in a deep lunge with one arm extended overhead") },
  C: { name: "Hair & Scalp", line: "Scalp and hair care.", image: categoryCover("hair", 736, 1051, 480, "50% 53%", "A practitioner applying oil to a guest’s scalp with a dropper") },
  D: { name: "Wellness & Restoration", line: "Space to rest and recover.", image: categoryCover("wellness", 1199, 685, 600, "57% 56%", "A guest resting in a sunlit wood-panelled sauna") },
  E: { name: "Movement & Recovery", line: "Strength, Pilates and yoga.", image: categoryCover("movement", 1200, 1755, 600, "53% 63%", "A Pilates class stretching sideways on reformers") },
  F: { name: "Ayurveda & Holistic", line: "Explore traditional rituals and body care.", image: categoryCover("ayurveda", 736, 1102, 480, "61% 59%", "A Shirodhara vessel pouring oil onto a guest’s forehead") },
};

export const mastheadLinks = [
  { label: "About Us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "The Lounge", href: "/lounge" },
  { label: "Journal", href: "/blogs" },
  { label: "Contact", href: "/contact" },
];
