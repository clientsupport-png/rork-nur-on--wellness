import { brand } from "@/content/brand";
import {
  catalogue,
  type CatalogueArea,
  type CategoryId,
  type GatewayId,
  type ServiceSlug,
} from "@/content/catalogue";
import { serviceVisuals } from "@/content/home";
import type { ConceptImage } from "@/content/imagery";
import { popularServices } from "@/content/popularServices";
import { isServiceSlug, servicePages, type ServicePage } from "@/content/servicePages";
import {
  e3ServiceCopyOverrides,
  type E3ServiceCopyOverride,
} from "./e3ServiceCopyOverrides";
import {
  e3CategoryCovers,
  e3PopularImages,
  e3ServicePhoto,
  type E3PopularServiceId,
} from "./e3ServiceMedia";

const E3_CATEGORY_NAMES: Partial<Record<CategoryId, string>> = {
  "facials-peels": "Facials & peel",
  "advanced-aesthetics": "Advanced Aesthetics",
  "hair-scalp": "Hair and scalp",
  "body-performance": "Body Performance",
  "wellness-restoration": "Wellness and Restoration",
  "ayurveda-holistic": "Ayurvedic Holistics",
  "movement-recovery": "Movement And Recovery",
};

const laserHairArea = catalogue.find((area) => area.id === "laser-hair-reduction");

/** Edition 3 consolidates Laser Hair Reduction into Advanced Aesthetics (7 categories total). */
export const e3Catalogue: CatalogueArea[] = catalogue
  .filter((area) => area.id !== "laser-hair-reduction")
  .map((area) => {
    const rawServices =
      area.id === "advanced-aesthetics" && laserHairArea
        ? [...area.services, ...laserHairArea.services]
        : area.services;
    return {
      ...area,
      name: E3_CATEGORY_NAMES[area.id] ?? area.name,
      services: rawServices.map((svc) => {
        const override = e3ServiceCopyOverrides[svc.slug];
        if (!override?.intro) return svc;
        return {
          ...svc,
          intro: override.intro,
        };
      }),
    };
  });

export function e3AreasOf(door: GatewayId): CatalogueArea[] {
  return e3Catalogue.filter((area) => area.door === door);
}

export const E3_CATEGORY_HERO_BANNERS: Partial<Record<CategoryId, { src: string; focus: string }>> = {
  "facials-peels": { src: "/images/services-hero-facial.jpg", focus: "50% 45%" },
  "movement-recovery": { src: "/images/services-hero-movement.jpg", focus: "50% 42%" },
  "hair-scalp": { src: "/images/services-hero-hair.jpg", focus: "50% 50%" },
  "advanced-aesthetics": { src: "/images/services-hero-aesthetics.jpg", focus: "50% 48%" },
  "wellness-restoration": { src: "/images/services-hero-wellness.jpg", focus: "50% 50%" },
  "ayurveda-holistic": { src: "/images/services-hero-ayurveda.jpg", focus: "50% 46%" },
  "body-performance": { src: "/images/services-hero-body.jpg", focus: "50% 45%" },
};

export function categoryHeroBanner(id: CategoryId): { src: string; focus: string } | undefined {
  return E3_CATEGORY_HERO_BANNERS[id];
}

export function categoryCoverImage(area: CatalogueArea): ConceptImage {
  return e3CategoryCovers[area.id] ?? area.cover ?? serviceVisuals[area.letter].image;
}

/** Services no longer have a page each: a service is its card on the category page. */
export function e3ServiceHref(categoryId: CategoryId, slug: string) {
  return `/services/category/${categoryId}#${slug}`;
}

export function findServiceEntry(slug: string | undefined): {
  area: CatalogueArea;
  item: CatalogueArea["services"][number];
  rich?: ServicePage;
  override?: E3ServiceCopyOverride;
} | null {
  if (!slug) return null;
  for (const area of e3Catalogue) {
    const item = area.services.find((s) => s.slug === slug);
    if (item) {
      const baseRich = isServiceSlug(slug) ? servicePages[slug] : undefined;
      const override = e3ServiceCopyOverrides[slug];
      const rich: ServicePage | undefined =
        baseRich && override
          ? {
              ...baseRich,
              chosen: override.chosen ? [...override.chosen] : baseRich.chosen,
              talk: override.talk ? [...override.talk] : baseRich.talk,
            }
          : baseRich;
      return { area, item, rich, override };
    }
  }
  return null;
}

export interface FeaturedServiceCard {
  slug: string;
  name: string;
  summary: string;
  categoryId: CategoryId;
  categoryName: string;
  image: ConceptImage;
  chips: readonly string[];
  href: string;
}

const FEATURED_SLUGS: readonly E3PopularServiceId[] = [
  "hydrafacial",
  "laser-hair-reduction",
  "pico-laser",
  "pilates",
  "keralight",
  "cold-plunge",
];

export function getFeaturedPopularServices(): FeaturedServiceCard[] {
  return FEATURED_SLUGS.map((key) => {
    const card = popularServices[key];
    const match = findServiceEntry(key);
    const categoryId: CategoryId = match?.area.id ?? "facials-peels";
    const categoryName = match?.area.name ?? "Facials & peel";
    const isClinician = Boolean(match?.rich?.clinicianLed) || categoryId === "advanced-aesthetics" || categoryId === "laser-hair-reduction";
    const chips = isClinician
      ? ["Assessment first", "Clinician-led"]
      : ["Assessment first", "Personalised plan"];

    return {
      slug: key,
      name: card.name,
      summary: card.summary,
      categoryId,
      categoryName,
      image: e3PopularImages[key],
      chips,
      href: match ? e3ServiceHref(categoryId, match.item.slug) : "/services",
    };
  });
}

export const MARQUEE_ITEMS: readonly string[] = [
  "HydraFacial Signature",
  "Pico Laser — Pigmentation",
  "Laser Hair Reduction",
  "Reformer Pilates",
  "Keralight Korean Hair Spa",
  "Far-Infrared Sauna",
  "Cold Plunge & Contrast Ritual",
  "MNRF Microneedling",
  "Haguihara® Lymphatic Drainage",
  "Shirodhara & Ayurveda",
  "Ballancer Compression",
  "BodySure Contouring",
  "EMS Suit Training",
  "Considered Care",
];

export interface ConcernGroup {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  concerns: readonly {
    title: string;
    detail: string;
    categoryId: CategoryId;
    slug?: ServiceSlug;
    image: ConceptImage;
  }[];
}

export const CONCERN_GROUPS: readonly ConcernGroup[] = [
  {
    id: "skin",
    eyebrow: "Skin & Facial Aesthetics",
    title: "How Your Skin Looks & Feels",
    subtitle: "From surface congestion and uneven tone to clinician-assessed texture, laxity and facial aesthetics.",
    concerns: [
      {
        title: "Congestion, Dullness & Hydration",
        detail: "Structured surface cleansing, exfoliation and gentle hydration rituals tailored to your current skin condition.",
        categoryId: "facials-peels",
        slug: "hydrafacial",
        image: e3ServicePhoto("hydrafacial"),
      },
      {
        title: "Pigmentation & Uneven Tone",
        detail: "Clinician-selected chemical peels and picosecond laser assessment for targeted tone concerns.",
        categoryId: "advanced-aesthetics",
        slug: "pico-laser",
        image: e3ServicePhoto("pico-laser"),
      },
      {
        title: "Acne Scars & Skin Texture",
        detail: "Microneedling, MNRF radiofrequency and resurfacing options considered only after skin assessment.",
        categoryId: "advanced-aesthetics",
        slug: "mnrf-microneedling",
        image: e3ServicePhoto("mnrf-microneedling"),
      },
      {
        title: "Unwanted Hair",
        detail: "Long-term laser hair reduction calibrated to skin tone, hair type and treatment area.",
        categoryId: "advanced-aesthetics",
        slug: "laser-hair-reduction",
        image: e3ServicePhoto("laser-hair-reduction"),
      },
    ],
  },
  {
    id: "hair",
    eyebrow: "Hair & Scalp",
    title: "Scalp Clarity & Hair Longevity",
    subtitle: "Assessment-led scalp analysis paired with restorative Korean rituals and clinician-guided options.",
    concerns: [
      {
        title: "Scalp Build-Up & Stress",
        detail: "Keralight Korean Hair Spa and mist rituals combining cleansing, massage and device-assisted care.",
        categoryId: "hair-scalp",
        slug: "keralight",
        image: e3ServicePhoto("keralight"),
      },
      {
        title: "Thinning & Density Concerns",
        detail: "Magnified scalp analysis and clinician-assessed Hair PRP options based on individual suitability.",
        categoryId: "hair-scalp",
        slug: "prp-growth-factor",
        image: e3ServicePhoto("prp-growth-factor"),
      },
    ],
  },
  {
    id: "body-movement",
    eyebrow: "Movement & Body Performance",
    title: "Strength, Mobility & Body Care",
    subtitle: "Guided movement practices and non-surgical body contouring built for sustainable energy.",
    concerns: [
      {
        title: "Core Strength & Posture",
        detail: "Small-group and private Reformer Pilates alongside guided Yoga and strength training.",
        categoryId: "movement-recovery",
        slug: "pilates",
        image: e3ServicePhoto("pilates"),
      },
      {
        title: "Targeted Body Contouring",
        detail: "Body Composition Analysis, BodySure Contouring and EMS training paired with nutrition follow-up.",
        categoryId: "body-performance",
        slug: "body-contouring",
        image: e3ServicePhoto("body-contouring"),
      },
      {
        title: "Prenatal & Postnatal Support",
        detail: "Screened, thoughtfully adapted movement and recovery care for pregnancy and postpartum months.",
        categoryId: "movement-recovery",
        slug: "prenatal-wellness",
        image: e3ServicePhoto("prenatal-wellness"),
      },
    ],
  },
  {
    id: "recovery-ayurveda",
    eyebrow: "Recovery & Ayurveda",
    title: "Rest, Reset & Nervous-System Calm",
    subtitle: "Thermal contrast, lymphatic comfort and traditional Ayurvedic touch rituals in unhurried privacy.",
    concerns: [
      {
        title: "Fatigue, Tension & Thermal Reset",
        detail: "Far-Infrared Sauna, guided Cold Plunge and Contrast Rituals with suitability checked beforehand.",
        categoryId: "wellness-restoration",
        slug: "contrast-ritual",
        image: e3ServicePhoto("contrast-ritual"),
      },
      {
        title: "Heaviness & Lymphatic Comfort",
        detail: "Ballancer pneumatic compression and Haguihara® Lymphatic Drainage bodywork.",
        categoryId: "body-performance",
        slug: "haguihara-method",
        image: e3ServicePhoto("haguihara-method"),
      },
      {
        title: "Traditional Restorative Rituals",
        detail: "Shirodhara, Abhyanga, Pottli and Marma therapies guided by an Ayurvedic consultation.",
        categoryId: "ayurveda-holistic",
        slug: "shirodhara",
        image: e3ServicePhoto("shirodhara"),
      },
    ],
  },
];

export const BRAND_DESCRIPTOR = `${brand.name} · ${brand.descriptor}`;
