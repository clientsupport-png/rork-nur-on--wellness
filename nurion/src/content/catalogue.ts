import type { InterestId } from "@/content/brand";
import { gateways } from "@/content/home";
import type { ConceptImage } from "@/content/imagery";
import { servicePhoto } from "@/content/serviceCategoryMedia";
import { serviceCopy } from "@/content/serviceCopy";

/** The four ways in. "Not sure" is an answer on the booking form, not a door. */
export type GatewayId = Exclude<InterestId, "unsure">;
export type AreaLetter = "A" | "B" | "C" | "D" | "E" | "F";
export type CategoryId = (typeof serviceCopy)[number]["id"];
export type ServiceSlug = (typeof serviceCopy)[number]["services"][number]["slug"];

export const CLINICIAN_LED = "Clinician-led";

interface CatalogueItem {
  slug: ServiceSlug;
  title: string;
  tagline: string;
  intro: string;
  sections: readonly { heading: string; text: string }[];
  duration?: string;
}

interface CategoryPresentation {
  letter: AreaLetter;
  door: GatewayId;
  consultation: string;
  cover?: ConceptImage;
}

export interface CatalogueArea extends CategoryPresentation {
  id: CategoryId;
  name: string;
  tagline: string;
  intro: string;
  services: readonly CatalogueItem[];
}

const presentation: Record<CategoryId, CategoryPresentation> = {
  "facials-peels": { letter: "A", door: "expert-care", consultation: "Book a skin consultation" },
  "advanced-aesthetics": { letter: "A", door: "expert-care", consultation: "Book an aesthetics consultation", cover: servicePhoto("pico-laser") },
  "laser-hair-reduction": { letter: "A", door: "expert-care", consultation: "Request a Laser Consultation", cover: servicePhoto("laser-hair-reduction") },
  "hair-scalp": { letter: "C", door: "longevity", consultation: "Book a hair & scalp consultation" },
  "body-performance": { letter: "B", door: "expert-care", consultation: "Book a body consultation" },
  "wellness-restoration": { letter: "D", door: "pause", consultation: "Book a recovery consultation" },
  "ayurveda-holistic": { letter: "F", door: "longevity", consultation: "Book a wellness consultation" },
  "movement-recovery": { letter: "E", door: "move", consultation: "Book a movement consultation" },
};

/** Public sections in the PDF's order, with imagery and enquiry destinations kept separate from the copy. */
export const catalogue: CatalogueArea[] = serviceCopy.map((category) => ({ ...category, ...presentation[category.id] }));

export const categoryHref = (id: CategoryId) => `/services/category/${id}`;

/** The homepage's six editorial panels still use their existing CMS slots. */
export const homepageCategories: Record<AreaLetter, CategoryId> = {
  A: "facials-peels", B: "body-performance", C: "hair-scalp",
  D: "wellness-restoration", E: "movement-recovery", F: "ayurveda-holistic",
};

/** Default destinations for old categories. An anchored service can move to a different category. */
export const legacyCategories = {
  skin: "facials-peels", body: "body-performance", hair: "hair-scalp",
  recovery: "wellness-restoration", movement: "movement-recovery", holistic: "ayurveda-holistic",
} satisfies Record<string, CategoryId>;

const serviceAliases: Readonly<Record<string, ServiceSlug>> = {
  "korean-hair-spa": "keralight",
  "chemical-peels": "lactic-peel",
  "prenatal-postnatal-care": "prenatal-wellness",
  compression: "ballancer",
};

export const serviceAnchorAliases = (slug: ServiceSlug) => Object.keys(serviceAliases).filter((alias) => serviceAliases[alias] === slug);

export function serviceHref(slug: string) {
  if (slug === "holistic-relaxation") return categoryHref("ayurveda-holistic");
  const anchor = Object.prototype.hasOwnProperty.call(serviceAliases, slug) ? serviceAliases[slug] : slug;
  const area = catalogue.find((entry) => entry.services.some((service) => service.slug === anchor));
  return area ? `${categoryHref(area.id)}#${anchor}` : undefined;
}

export interface Goal {
  door: GatewayId;
  label: string;
  sub: string;
  /** The door's name, as it reads in "Book a Beauty consultation". */
  area: string;
  picks: { slug: ServiceSlug; name: string; area: string }[];
}

/** "Help me choose": one question, with services to explore for each answer. */
export const goals: Goal[] = [
  {
    door: "expert-care", label: "How I look", sub: "Skin, face, body", area: "Beauty",
    picks: [
      { slug: "hydrafacial", name: "HydraFacial Signature", area: "Facials & Peels" },
      { slug: "body-composition-analysis", name: "Body Composition Analysis", area: "Body Performance" },
    ],
  },
  {
    door: "pause", label: "How I feel", sub: "Rest and recovery", area: "Recovery",
    picks: [
      { slug: "cold-plunge", name: "Cold Plunge", area: "Wellness & Restoration" },
      { slug: "ballancer", name: "Ballancer Compression", area: "Movement & Recovery" },
      { slug: "shirodhara", name: "Shirodhara", area: "Ayurveda & Holistic" },
    ],
  },
  {
    door: "move", label: "How I move", sub: "Strength and mobility", area: "Movement",
    picks: [
      { slug: "pilates", name: "Reformer Pilates – Group", area: "Movement & Recovery" },
      { slug: "ems-training", name: "EMS Suit Training", area: "Body Performance" },
      { slug: "gym-strength", name: "Gym Membership", area: "Movement & Recovery" },
    ],
  },
  {
    door: "longevity", label: "How I age", sub: "Long-term wellbeing", area: "Longevity",
    picks: [
      { slug: "scalp-analysis", name: "Scalp Analysis", area: "Hair & Scalp" },
      { slug: "ayurveda", name: "Ayurveda Consultation", area: "Ayurveda & Holistic" },
    ],
  },
];

const GATEWAY_IDS: readonly string[] = goals.map((goal) => goal.door);

export const isGatewayId = (id: unknown): id is GatewayId => typeof id === "string" && GATEWAY_IDS.includes(id);

/** The door's own name, number and line, as the homepage words them. */
export const gatewayOf = (id: GatewayId) => gateways.find((door) => door.id === id) ?? gateways[0];

export const areasOf = (id: GatewayId): CatalogueArea[] => catalogue.filter((area) => area.door === id);
