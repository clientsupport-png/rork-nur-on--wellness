import { useMemo, type ReactNode } from "react";

import { EditionProvider, useContent, type Edition, type Snapshots } from "@/cms/public";
import { defaults, type Doc } from "@/cms/registry";

/**
 * Wraps Edition 3 routes inside PublishedEdition so shared Edition 1 chrome
 * (`<Nav />`, `<Metadata />`, and Edition 1 homepage sections) displays
 * Edition 2's verbatim copy while leaving Edition 1 and Edition 2 untouched.
 */
export function E3ContentProvider({ children }: { children: ReactNode }) {
  const hero = useContent("hero");
  const meaning = useContent("meaning");
  const philosophy = useContent("philosophy");
  const renewal = useContent("renewal");
  const about = useContent("about");
  const founder = useContent("founder");
  const popularServices = useContent("popular-services");
  const team = useContent("team");
  const gateways = useContent("gateways");
  const ideas = useContent("ideas");
  const doors = useContent("doors");
  const menu = useContent("menu");
  const servicePanels = useContent("service-panels");
  const hour = useContent("hour");
  const care = useContent("care");
  const people = useContent("people");
  const environment = useContent("environment");
  const journal = useContent("journal");
  const contact = useContent("contact");
  const finale = useContent("finale");
  const notFound = useContent("not-found");
  const navigation = useContent("navigation");
  const footer = useContent("footer");
  const notices = useContent("notices");
  const seo = useContent("seo");

  const edition = useMemo<Edition>(() => {
    const content: Snapshots = {
      hero: {
        ...hero,
        title: ["Beauty &", "Longevity"],
        filmCopy: [
          "Redefining Modern Wellness.",
          "NURÍON Beauty & Longevity Lounge · Dwarka, New Delhi",
        ],
        primaryCta: "Explore Services",
        secondaryCta: "Book a Consultation",
      } as unknown as Doc,
      meaning: meaning as unknown as Doc,
      philosophy: philosophy as unknown as Doc,
      renewal: {
        ...renewal,
        label: "Beauty & Longevity",
        copy: [
          "Step into NURÍON, a space where beauty, wellness and longevity come together. Discover a more considered approach to caring for how you look, how you feel, how you move and how you age.",
          "We spend our lives doing, achieving, caring. Looking after ourselves becomes one more thing on the list. We believe it should feel different — natural, considered, like you.",
          "From advanced aesthetics and hair care to body sculpting, Pilates, recovery and Ayurveda, every element is thoughtfully guided under one roof in Dwarka, New Delhi.",
        ].join("\n\n"),
        startHeading: "Considered Care",
        startCopy:
          "A visit starts with a conversation about what matters to you and what you have already tried. Our team listens first, assesses suitability before treating, explains every option clearly, and protects your appointment time.",
      } as unknown as Doc,
      about: about as unknown as Doc,
      founder: founder as unknown as Doc,
      "popular-services": {
        ...popularServices,
        cards: {
          ...popularServices.cards,
          "iv-drips": {
            ...popularServices.cards["iv-drips"],
            name: "IV Drips",
            summary:
              "Clinically Supervised Nutrient IV Therapy — Vitamins, Minerals And Amino Acids Delivered Intravenously To Support Energy, Recovery, And Metabolic Wellness.",
          },
        },
      } as unknown as Doc,
      team: team as unknown as Doc,
      gateways: gateways as unknown as Doc,
      ideas: ideas as unknown as Doc,
      doors: doors as unknown as Doc,
      menu: menu as unknown as Doc,
      "service-panels": {
        ...servicePanels,
        title: "Experiences",
        cta: "Explore Services",
        panels: {
          ...servicePanels.panels,
          A: {
            ...servicePanels.panels.A,
            line: "From HydraFacial, Pico Laser and facial aesthetics to considered care tailored to your routine.",
          },
          B: {
            ...servicePanels.panels.B,
            line: "Body composition analysis, non-surgical contouring and Ballancer lymphatic care.",
          },
          C: {
            ...servicePanels.panels.C,
            line: "Scalp diagnostics, Keralight Korean Hair Spa and clinician-guided hair care.",
          },
          D: {
            ...servicePanels.panels.D,
            line: "Heat, cold, gentle compression and restorative stillness at an unhurried pace.",
          },
          E: {
            ...servicePanels.panels.E,
            line: "Build strength, mobility and everyday resilience in a calm, attentively coached studio.",
          },
          F: {
            ...servicePanels.panels.F,
            line: "Classical Ayurvedic therapies — Shirodhara, Abhyanga and Marma — at an unhurried pace.",
          },
        },
      } as unknown as Doc,
      hour: {
        ...hour,
        label: "The NURÍON Hour",
        title: ["An hour that", "belongs to you."],
      } as unknown as Doc,
      care: care as unknown as Doc,
      people: people as unknown as Doc,
      environment: {
        ...environment,
        label: "Inside NURÍON",
      } as unknown as Doc,
      journal: {
        ...journal,
        label: "The NURÍON Journal",
      } as unknown as Doc,
      contact: {
        ...contact,
        title: ["Begin with a", "conversation."],
        line: "Pick your interest and preferred time in under a minute.",
      } as unknown as Doc,
      finale: {
        ...finale,
        title: ["Come Back", "to Yourself."],
        cta: "Book a Consultation",
        closing: defaults.finale.closing,
      } as unknown as Doc,
      "not-found": {
        ...notFound,
        title: "Page Not Found",
        emphasis: "",
        button: "Back to Home",
      } as unknown as Doc,
      navigation: {
        ...navigation,
        bookLabel: "Book a Consultation",
        pages: [
          { label: "About Us", href: "/about" },
          { label: "Services", href: "/services" },
          { label: "The Lounge", href: "/lounge" },
          { label: "The NURÍON Journal", href: "/blogs" },
          { label: "Contact", href: "/contact" },
        ],
      } as unknown as Doc,
      footer: footer as unknown as Doc,
      notices: notices as unknown as Doc,
      seo: {
        ...seo,
        title: "NURÍON — Beauty & Longevity Lounge · Dwarka, New Delhi",
        description:
          "Step into NURÍON, a space where beauty, wellness and longevity come together. Discover a more considered approach to caring for how you look, how you feel, how you move and how you age.",
        socialTitle: "NURÍON — The Beauty of Feeling Well.",
        socialDescription:
          "Step into NURÍON, a space where beauty, wellness and longevity come together in Dwarka, New Delhi.",
      } as unknown as Doc,
    };

    return { content, assets: {} };
  }, [
    hero,
    meaning,
    philosophy,
    renewal,
    about,
    founder,
    popularServices,
    team,
    gateways,
    ideas,
    doors,
    menu,
    servicePanels,
    hour,
    care,
    people,
    environment,
    journal,
    contact,
    finale,
    notFound,
    navigation,
    footer,
    notices,
    seo,
  ]);

  return <EditionProvider edition={edition}>{children}</EditionProvider>;
}
