import { catalogue, categoryHref } from "@/content/catalogue";
import { serviceVisuals } from "@/content/home";
import { aboutImage, environmentImages, type ConceptImage } from "@/content/imagery";
import { journalCover, journalPage, journalPosts } from "@/content/journal";
import { loungePage, philosophyPage, servicesPage } from "@/content/pages";

export interface NavDestination {
  label: string;
  href: string;
}

export interface NavGroup {
  links: readonly NavDestination[];
  feature: {
    image: ConceptImage;
    slot?: "about" | "services" | "recovery";
    title: string;
    description?: string;
    action?: string;
  };
}

const groups: Readonly<Partial<Record<string, NavGroup>>> = {
  "/about": {
    links: [
      { label: "The Brand", href: "/about#philosophy" },
      { label: "Founders", href: "/about#founders" },
      { label: "Locations", href: "/about#locations" },
      { label: "Contact", href: "/contact" },
    ],
    feature: { image: aboutImage, slot: "about", title: philosophyPage.title },
  },
  "/services": {
    links: catalogue.map(({ id, name }) => ({ label: name, href: categoryHref(id) })),
    feature: {
      image: serviceVisuals.A.image, slot: "services", title: servicesPage.title,
      description: servicesPage.lead, action: "View all services",
    },
  },
  "/lounge": {
    links: [
      { label: loungePage.hour.label, href: "/lounge#hour-title" },
      { label: loungePage.plan.title, href: "/lounge#plan-title" },
    ],
    feature: { image: environmentImages.recovery, slot: "recovery", title: loungePage.title, action: "Explore the lounge" },
  },
  "/blogs": {
    links: journalPosts.map(({ slug, title }) => ({ label: title, href: `/blogs/${slug}` })),
    feature: { image: journalCover, title: journalPage.title, action: "Read the journal" },
  },
};

export const navGroup = (href: string): NavGroup | undefined => groups[href];
