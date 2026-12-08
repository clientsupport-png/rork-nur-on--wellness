import type { ConceptImage } from "./imagery";
import { additionalServiceMedia, servicePhoto } from "./serviceCategoryMedia";
import type { ServiceSlug } from "./catalogue";
import { ivDripInquiry } from "@/lib/contactLink";

interface Card {
  name: string;
  summary: string;
  image: ConceptImage;
}

// The ten ranked picks, followed by the four additional picks from the shortlist.
const shortlist = {
  "laser-hair-reduction": {
    name: "Laser Hair Reduction",
    summary: "Laser targets hair follicles to reduce regrowth over time. Suitability depends on your skin tone, hair and treatment area.",
    image: servicePhoto("laser-hair-reduction"),
  },
  hydrafacial: {
    name: "HydraFacial Signature",
    summary: "A device-led facial that cleanses, exfoliates and hydrates the skin.",
    image: servicePhoto("hydrafacial"),
  },
  "chemical-peels": {
    name: "Chemical Peels",
    summary: "Explore clinician-selected peels for concerns such as uneven tone and texture. Your skin is assessed first.",
    image: additionalServiceMedia["chemical-peels-cover"],
  },
  "prp-growth-factor": {
    name: "Hair PRP",
    summary: "A clinician-led scalp treatment using platelet-rich plasma from your own blood. Assessment comes first.",
    image: servicePhoto("prp-growth-factor"),
  },
  "botox-threads-skin-boosters": {
    name: "Botulinum Toxin",
    summary: "A clinician assesses whether this injectable treatment is suitable for softening selected expression lines.",
    image: servicePhoto("botox-threads-skin-boosters"),
  },
  fillers: {
    name: "Dermal Fillers",
    summary: "A clinician assesses whether dermal fillers are suitable for adding volume or defining selected areas of the face.",
    image: servicePhoto("fillers"),
  },
  "mnrf-microneedling": {
    name: "MNRF Microneedling",
    summary: "A treatment combining microneedling and radiofrequency, considered for concerns such as acne scars and uneven texture.",
    image: servicePhoto("mnrf-microneedling"),
  },
  "pico-laser": {
    name: "Pico Laser — Pigmentation",
    summary: "A clinician assesses the type of pigmentation and whether a picosecond laser is appropriate for it.",
    image: servicePhoto("pico-laser"),
  },
  pilates: {
    name: "Reformer Pilates",
    summary: "Small-group classes use adjustable spring resistance for guided work on coordination, mobility and strength.",
    image: servicePhoto("pilates"),
  },
  "body-contouring": {
    name: "BodySure Contouring",
    summary: "Non-surgical body care for the appearance of targeted areas. It is not a weight-loss treatment.",
    image: servicePhoto("body-contouring"),
  },
  keralight: {
    name: "Keralight Korean Hair Spa",
    summary: "A Korean-inspired scalp ritual that combines cleansing, massage and device-assisted care.",
    image: servicePhoto("keralight"),
  },
  "haguihara-method": {
    name: "Haguihara Lymphatic Drainage",
    summary: "Structured, hands-on bodywork focused on comfort. It is not a treatment for a medical lymphatic condition.",
    image: servicePhoto("haguihara-method"),
  },
  "cold-plunge": {
    name: "Cold Plunge / Contrast Ritual",
    summary: "Explore guided cold-water immersion or a ritual alternating warmth and cold, with suitability checked first.",
    image: servicePhoto("contrast-ritual"),
  },
  [ivDripInquiry.slug]: {
    name: ivDripInquiry.title,
    summary: "Availability isn’t confirmed. Ask the team about clinician assessment and required approvals.",
    image: additionalServiceMedia["iv-inquiry"],
  },
} satisfies Partial<Record<ServiceSlug | "chemical-peels" | typeof ivDripInquiry.slug, Card>>;

// Retain media slots used by the category pages even when the cards aren’t in the homepage carousel.
export const popularServices = {
  ...shortlist,
  "prenatal-postnatal-care": {
    name: "Prenatal & Postnatal Care",
    summary: "Wellness programmes adapted to pregnancy and the months after birth, with screening before you begin.",
    image: servicePhoto("prenatal-wellness"),
  },
  microneedling: {
    name: "Microneedling",
    summary: "Fine needles create tiny punctures in the skin. The treatment can help improve uneven texture and the appearance of some scars.",
    image: servicePhoto("microneedling"),
  },
} satisfies Record<string, Card>;

export type PopularServiceId = keyof typeof popularServices;
export const popularServiceIds = Object.keys(shortlist) as (keyof typeof shortlist)[];
export const popularCardIds = Object.keys(popularServices) as PopularServiceId[];
