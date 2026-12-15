import * as b from '@/content/brand';
import * as i from '@/content/imagery';
import * as h from '@/content/home';
import { journalPage, journalPosts, type JournalBlock } from '@/content/journal';
import { loungePage, philosophyPage, servicesPage, teamPage } from '@/content/pages';
import { popularCardIds, popularServices, type PopularServiceId } from '@/content/popularServices';
import { divisions, DETAIL_LABELS, menuNotes, type ServiceDetail } from '@/content/services';
import { contactPage } from '@/content/visit';
import { CONCERN_GROUPS, e3Catalogue, MARQUEE_ITEMS } from '@/edition3/data';
import { e3AboutSymbolBackdrop, e3CategoryCovers, e3JournalHeroImage, e3PopularImages, e3ServicePhoto } from '@/edition3/e3ServiceMedia';
import type { CategoryId, ServiceSlug } from '@/content/catalogue';

const photo = (image: i.ConceptImage) => ({ url: '', alt: image.shows, focus: image.focus ?? '50% 50%', concept: image.concept !== false });
const rawPhoto = (alt: string, focus = '50% 50%', concept = false) => ({ url: '', alt, focus, concept });
const photos = <K extends string>(images: Record<K, i.ConceptImage>) =>
  Object.fromEntries(Object.entries<i.ConceptImage>(images).map(([key, image]) => [key, photo(image)])) as Record<K, ReturnType<typeof photo>>;
const links = (labels: readonly string[]) => labels.map(label => ({ label, href: '' }));
const serviceFields = Object.keys(DETAIL_LABELS) as (keyof ServiceDetail)[];
const serviceTemplate = { name: '', descriptor: '', clinician: false, ...Object.fromEntries(serviceFields.map(key => [key, ''])) } as { name: string; descriptor: string; clinician: boolean } & Required<ServiceDetail>;

export function journalBlocksToText(blocks: readonly JournalBlock[]): string {
  return blocks
    .map(block => {
      if (block.kind === 'h') return `## ${block.text}`;
      if (block.kind === 'note') return `> ${block.text}`;
      if (block.kind === 'aside') return `> ${block.label ? `${block.label}: ` : ''}${block.text}`;
      return block.text;
    })
    .join('\n\n');
}

const defaultStoryCards = [
  { title: 'Arrival', image: rawPhoto('A silhouetted figure enters a softly lit room.', '50% 50%', true), videoUrl: '' },
  { title: 'Treatment Suite', image: rawPhoto('A person holding a cup beside sheer curtains.', '42% 50%', true), videoUrl: '' },
  { title: 'Recovery Sanctuary', image: rawPhoto('A proposed treatment room in blush tones.', '61% 50%', true), videoUrl: '' },
  { title: 'Movement Studio', image: rawPhoto('A hand on a stone ledge, reflected in still water.', '50% 50%', true), videoUrl: '' },
  { title: 'Quiet Suite', image: rawPhoto('Daylight beyond an arched doorway.', '50% 50%', true), videoUrl: '' },
  { title: 'Considered Details', image: rawPhoto('Two armchairs beside a curtained window.', '50% 50%', true), videoUrl: '' },
];

const defaultFounderProfiles = h.founder.profiles.map((profile, idx) => ({
  ...profile,
  focus: teamPage.founders[idx]?.focus ?? '',
}));

const defaultServiceCategories = e3Catalogue.map(area => ({
  id: area.id as CategoryId,
  name: area.name,
  tagline: area.tagline,
  intro: area.intro,
  consultation: area.consultation ?? '',
  cover: photo(e3CategoryCovers[area.id]),
  services: area.services.map(svc => ({
    slug: svc.slug as ServiceSlug,
    title: svc.title,
    tagline: svc.tagline,
    intro: svc.intro,
    duration: svc.duration ?? '',
    image: photo(e3ServicePhoto(svc.slug)),
  })),
}));

const defaultConcernGroups = CONCERN_GROUPS.map(group => ({
  id: group.id,
  eyebrow: group.eyebrow,
  title: group.title,
  subtitle: group.subtitle,
  concerns: group.concerns.map(item => ({
    title: item.title,
    detail: item.detail,
    categoryId: item.categoryId as CategoryId,
    slug: (item.slug ?? '') as string,
    image: photo(item.image),
  })),
}));

const defaultJournalPosts = journalPosts.map(post => ({
  slug: post.slug,
  topic: post.topic,
  title: post.title,
  dek: post.dek,
  bodyText: journalBlocksToText(post.body),
  image: photo(post.image),
}));

const defaultContactFaqs = contactPage.faqs.items.map(item => ({
  q: item.q,
  a: item.a ?? '',
}));

// Fixed scenes retain their number of beats, index, IDs and order. All values here are already on the site.
export const defaults = {
  hero: {
    ...b.hero,
    title: ['Beauty &', 'Longevity'] as const,
    filmCopy: [
      'Redefining Modern Wellness.',
      'Nurion Beauty & Longevity Lounge · Dwarka, New Delhi',
    ] as const,
    primaryCta: 'Explore services',
    secondaryCta: 'Book a consultation',
    descriptor: b.brand.descriptor,
    positioning: b.brand.positioning,
    location: b.brand.location,
    scroll: 'Scroll',
    exploreHref: '#explore',
    videoUrl: '',
    poster: rawPhoto('Nurion Beauty & Longevity Lounge opening scene', '50% 50%', false),
  },
  meaning: b.symbol,
  philosophy: b.philosophy,
  renewal: {
    ...h.renewal,
    label: 'Beauty & Longevity',
    copy: [
      'Step into Nurion, a space where beauty, wellness and longevity come together. Discover a more considered approach to caring for how you look, how you feel, how you move and how you age.',
      'We spend our lives doing, achieving, caring. Looking after ourselves becomes one more thing on the list. We believe it should feel different — natural, considered, like you.',
      'From advanced aesthetics and hair care to body sculpting, Pilates, recovery and Ayurveda, every element is thoughtfully guided under one roof in Dwarka, New Delhi.',
    ].join('\n\n'),
    startHeading: 'Considered Care',
    startCopy:
      'A visit starts with a conversation about what matters to you and what you have already tried. Our team listens first, assesses suitability before treating, explains every option clearly, and protects your appointment time.',
    marqueeItems: [...MARQUEE_ITEMS],
  },
  about: {
    title: 'About Us',
    copy: 'Nurion is a beauty and longevity lounge in Dwarka, New Delhi. We bring aesthetic care, movement, recovery and wellness together under one roof, so you can explore what suits you without having to visit several different places. You might come in to ask about a skin concern, find a way to move that fits your routine, or simply make time to rest. A visit can start with a conversation about what matters to you and what you’ve already tried. From there, our team can talk you through the options, explain what each one involves and help you decide where to start.',
    image: photo(i.aboutImage),
  },
  founder: {
    heading: h.founder.heading,
    profiles: defaultFounderProfiles,
  },
  'popular-services': {
    title: 'Popular Services',
    cards: Object.fromEntries(popularCardIds.map(id => {
      const { name, summary, image } = popularServices[id];
      const e3Img = (e3PopularImages as Partial<Record<PopularServiceId, i.ConceptImage>>)[id] ?? image;
      const e3Name = id === 'iv-drips' ? 'IV Drips' : name;
      const e3Summary = id === 'iv-drips'
        ? 'Clinically Supervised Nutrient IV Therapy — Vitamins, Minerals And Amino Acids Delivered Intravenously To Support Energy, Recovery, And Metabolic Wellness.'
        : summary;
      return [id, { name: e3Name, summary: e3Summary, image: photo(e3Img) }];
    })) as Record<PopularServiceId, { name: string; summary: string; image: ReturnType<typeof photo> }>,
  },
  team: h.team,
  gateways: { ...h.gatewayIntro, doors: h.gateways, images: photos(h.gatewayImages), reveal: h.sharedReveal, roomImage: photo(h.revealImage) },
  ideas: { ideas: b.ideas, categories: b.categories, ideasLabel: 'Three ideas', categoryLabel: 'Categories' },
  doors: { intro: b.doorsIntro, doors: b.doors.map(d => ({ ...d, note: d.note ?? '' })), images: photos(i.doorImages), hint: 'Choose a door', menuLabel: 'See the full menu' },
  menu: { divisions: divisions.map(d => ({ ...d, services: d.services.map(s => ({ ...serviceTemplate, ...s })) })), notes: menuNotes, label: 'Experiences', title: ['The menu', 'in six divisions.'] as const },
  'service-panels': {
    title: 'Experiences',
    cta: 'Explore services',
    exploreAllCta: 'Explore Full Service Menu',
    panels: {
      A: {
        ...h.serviceVisuals.A,
        name: 'Facials & Peels',
        line: 'From HydraFacial, Pico Laser and facial aesthetics to considered care tailored to your routine.',
        image: photo(e3CategoryCovers['facials-peels']),
      },
      B: {
        ...h.serviceVisuals.B,
        name: 'Body Performance',
        line: 'Body composition analysis, non-surgical contouring and Ballancer lymphatic care.',
        image: photo(e3CategoryCovers['body-performance']),
      },
      C: {
        ...h.serviceVisuals.C,
        name: 'Hair & Scalp',
        line: 'Scalp diagnostics, Keralight Korean Hair Spa and clinician-guided hair care.',
        image: photo(e3CategoryCovers['hair-scalp']),
      },
      D: {
        ...h.serviceVisuals.D,
        name: 'Wellness & Restoration',
        line: 'Heat, cold, gentle compression and restorative stillness at an unhurried pace.',
        image: photo(e3CategoryCovers['wellness-restoration']),
      },
      E: {
        ...h.serviceVisuals.E,
        name: 'Movement & Recovery',
        line: 'Build strength, mobility and everyday resilience in a calm, attentively coached studio.',
        image: photo(e3CategoryCovers['movement-recovery']),
      },
      F: {
        ...h.serviceVisuals.F,
        name: 'Ayurveda & Holistic',
        line: 'Classical Ayurvedic therapies — Shirodhara, Abhyanga and Marma — at an unhurried pace.',
        image: photo(e3CategoryCovers['ayurveda-holistic']),
      },
    },
  },
  hour: {
    ...b.hour,
    label: 'The Nurion Hour',
    title: ['An hour that', 'belongs to you.'] as const,
    videoUrl: '',
    poster: rawPhoto('The Nurion Hour lounge film', '50% 50%', false),
    images: photos(i.hourImages),
  },
  care: { care: b.care, values: b.values },
  people: { ...b.people, notice: b.pending.team, voiceLabel: 'Tone of voice', images: photos(i.peopleImages) },
  environment: {
    ...b.environment,
    label: 'Inside Nurion',
    exploreCta: 'Explore the Lounge',
    images: photos(i.environmentImages),
  },
  stories: {
    label: 'Dwarka, New Delhi',
    heading: 'Assessed, Practitioner-Led Care Under One Roof',
    cards: defaultStoryCards,
  },
  journal: {
    ...b.journal,
    label: 'The Nurion Journal',
    eyebrow: 'The Nurion Journal',
    lead: 'Plain-spoken guides on skin, movement, recovery and what to ask before your first visit.',
    cta: 'Read The Nurion Journal',
    notice: b.pending.journal,
    images: photos({ water: e3JournalHeroImage }),
  },
  contact: {
    ...b.conversation,
    eyebrow: 'Begin with a Conversation',
    title: ['Begin with a', 'conversation.'] as const,
    line: 'Pick your interest and preferred time in under a minute.',
    cta: 'Book a consultation',
    image: photo(i.contactImage),
  },
  finale: {
    ...b.finale,
    title: ['Come back', 'to yourself.'] as const,
    cta: 'Book a consultation',
  },
  'not-found': {
    eyebrow: '404',
    title: 'Page Not Found',
    emphasis: '',
    button: 'Back to Home',
    secondaryCta: 'Explore services',
  },
  navigation: {
    links: b.navigation.map(link => ({ ...link })),
    pages: [
      { label: 'About Us', href: '/about' },
      { label: 'Services', href: '/services' },
      { label: 'The Lounge', href: '/lounge' },
      { label: 'The Nurion Journal', href: '/blogs' },
      { label: 'Contact', href: '/contact' },
    ],
    bookLabel: 'Book a consultation',
    enquireLabel: 'Enquire',
    appointmentLabel: 'Book appointment',
  },
  footer: {
    tagline: b.brand.tagline,
    blurb: 'A calm space in Dwarka, New Delhi where beauty, movement, recovery and longevity come together.',
    location: b.brand.location,
    navigateLabel: 'Navigate',
    linksHeading: 'Quick links',
    loungeHeading: 'The Lounge',
    visitLabel: 'Visit',
    contactLabel: 'Contact',
    followLabel: 'Follow',
    topLabel: 'Back to top',
    phoneDisplay: b.loungeDetails.phoneDisplay,
    email: b.loungeDetails.email,
    whatsAppLabel: 'Message on WhatsApp',
    mapCta: 'Open in Maps',
    visit: b.pending.visit.map((label, index) => ({ label, value: index === 0 ? b.loungeDetails.address : '' })),
    contact: [
      { label: 'Telephone', href: b.loungeDetails.phoneHref },
      { label: 'WhatsApp', href: b.loungeDetails.whatsAppHref },
      { label: 'Email', href: b.loungeDetails.emailHref },
    ],
    follow: b.loungeDetails.social,
    legal: links(b.pending.legal),
  },
  notices: { imageryNotice: b.imageryNotice, pending: b.pending.footnote },
  seo: {
    title: 'Nurion — Beauty & Longevity Lounge · Dwarka, New Delhi',
    description: 'Step into Nurion, a space where beauty, wellness and longevity come together. Discover a more considered approach to caring for how you look, how you feel, how you move and how you age.',
    socialTitle: 'Nurion — The Beauty of Feeling Well.',
    socialDescription: 'Step into Nurion, a space where beauty, wellness and longevity come together in Dwarka, New Delhi.',
    socialImage: '',
    canonical: '',
  },

  // Inner pages (full editorial + image control across all Edition 3 subpages)
  'about-page': {
    heroLabel: 'About Nurion',
    heroTitle: philosophyPage.title,
    heroLead: philosophyPage.lead,
    heroImage: photo(i.aboutImage),
    symbolLabel: philosophyPage.symbol.label,
    symbolTitle: philosophyPage.symbol.title,
    symbolCopy: philosophyPage.symbol.copy,
    symbolImage: photo(e3AboutSymbolBackdrop),
    ethosLabel: 'Philosophy',
    ethosHeading: 'The Ethos',
    ethosCopy:
      'We spend our lives doing, achieving, caring. Looking after ourselves becomes one more thing on the list. At Nurion, aesthetic care, movement, recovery and Ayurveda live together under one roof — so a visit feels like coming back to yourself.',
    beliefsTitle: philosophyPage.beliefs.title,
    beliefs: philosophyPage.beliefs.items.map(item => ({ mark: item.mark, title: item.title, detail: item.detail ?? '' })),
    careTitle: philosophyPage.care.title,
    careSteps: philosophyPage.care.items.map(item => ({ mark: item.mark, title: item.title, detail: item.detail ?? '' })),
    principlesEyebrow: 'How We Work',
    principlesTitle: 'Our Principles',
    foundersEyebrow: 'Leadership',
    foundersLead: teamPage.foundersLead,
    scatterLabel: b.values.label,
    scatterTitle: [...b.values.title] as [string, string],
    scatterBody: `${b.philosophy.manifesto[0]} ${b.philosophy.manifesto[1]}`,
    scatterAside: b.philosophy.manifesto[2],
    scatterImage: photo(i.journalImages.petal),
    scatterNotes: [...b.values.items, b.ideas[0], b.ideas[2]].map(item => ({ name: item.name, line: item.line })),
    locationEyebrow: 'Find Us',
    locationHeading: 'Our Dwarka lounge.',
    closeEyebrow: 'Begin Your Visit',
    closeTitle: philosophyPage.close.title,
    closeCta: philosophyPage.close.book,
    closeSecondaryCta: 'Explore services',
  },

  'services-page': {
    eyebrow: 'Experiences',
    title: servicesPage.title,
    lead: servicesPage.lead,
    heroImage: photo(e3CategoryCovers['facials-peels']),
    footnote: servicesPage.footnote,
    bannerEyebrow: 'Individual Guidance',
    bannerTitle: 'Not sure where to begin?',
    bannerBody:
      'Start with a short consultation. Our team listens to what matters to you, assesses suitability and walks you through what each experience involves.',
    bannerCta: 'Book a consultation',
    categories: defaultServiceCategories,
  },

  'concerns-page': {
    eyebrow: 'Start With What You Notice',
    title: 'Explore By Concern',
    allLabel: 'All Concerns',
    cardCta: 'Explore starting point',
    heroImage: photo(i.hourImages.experience),
    groups: defaultConcernGroups,
    footerEyebrow: 'Not sure where to start?',
    footerTitle: 'Begin with a conversation.',
    footerCta: 'Book a consultation',
  },

  'lounge-page': {
    eyebrow: loungePage.label,
    title: loungePage.title,
    primaryCta: loungePage.cta,
    whatsAppCta: 'Message on WhatsApp',
    heroImage: photo(i.environmentImages.recovery),
    hourLabel: loungePage.hour.label,
    hourTitle: loungePage.hour.title,
    hourLead:
      'Every visit follows an unhurried rhythm: arrive without rush, confirm what suits you today, experience attentive practitioner-led care, and rest before returning to your day.',
    stepsEyebrow: 'Your Visit, Step by Step',
    stepsTitle: 'Five Quiet Moments',
    steps: loungePage.hour.steps.map(step => ({ mark: step.mark, title: step.title, detail: step.detail ?? '' })),
    filmLocation: 'Dwarka · New Delhi',
    galleryEyebrow: 'Spaces & Atmosphere',
    galleryTitle: 'Inside Nurion',
    gallery: [
      { key: 'arrival', title: 'Arrival', image: photo(i.environmentImages.arrival) },
      { key: 'treatment', title: 'Treatment Suite', image: photo(i.environmentImages.treatment) },
      { key: 'recovery', title: 'Recovery Sanctuary', image: photo(i.environmentImages.recovery) },
      { key: 'studio', title: 'Movement Studio', image: photo(i.environmentImages.studio) },
      { key: 'corridor', title: 'Quiet Suite', image: photo(i.environmentImages.corridor) },
      { key: 'detail', title: 'Considered Details', image: photo(i.environmentImages.detail) },
    ],
    visitEyebrow: 'Practical Details',
    visitTitle: loungePage.plan.title,
    bringTerm: loungePage.plan.bring.term,
    bringValue: loungePage.plan.bring.value ?? 'Nothing. Robes and towels provided.',
    visitPrimaryCta: 'Book a consultation',
    visitSecondaryCta: 'Explore services',
  },

  'journal-page': {
    eyebrow: 'Editorial Guides',
    title: journalPage.title,
    heroImage: photo(e3JournalHeroImage),
    featuredCta: 'Read Article',
    cardCta: 'Read',
    editorialNote: journalPage.editorial,
    draftNote: journalPage.draft,
    moreEyebrow: 'Continue Reading',
    moreTitle: 'More from The Nurion Journal',
    posts: defaultJournalPosts,
  },

  'contact-page': {
    eyebrow: contactPage.label,
    title: contactPage.title,
    heroImage: photo(i.peopleImages.consult),
    cards: [
      { eyebrow: 'Fastest', title: 'Book a consultation', body: 'Pick your interest and preferred time in under a minute.', cta: 'Book now' },
      { eyebrow: 'Telephone', title: 'Speak with the lounge', body: 'Call our Dwarka lounge directly during opening hours.', cta: b.loungeDetails.phoneDisplay },
      { eyebrow: 'WhatsApp', title: 'Message us', body: 'Questions, service options or rescheduling on WhatsApp.', cta: 'Open WhatsApp' },
      { eyebrow: 'Email', title: 'Write to us', body: 'Send inquiries, partnerships or concierge notes by email.', cta: b.loungeDetails.email },
    ],
    formEyebrow: 'Write to us',
    formTitle: contactPage.question.title,
    formLeadPrefix: contactPage.question.lead[0],
    formLeadLink: contactPage.question.lead[1],
    formLeadSuffix: contactPage.question.lead[2],
    formSendLabel: contactPage.question.send,
    formSentTitle: contactPage.question.sent,
    formAgainLabel: contactPage.question.again,
    formBackdrop: photo(i.peopleImages.consult),
    faqsEyebrow: 'Guidance',
    faqsTitle: contactPage.faqs.title,
    faqs: defaultContactFaqs,
    locationEyebrow: 'Locations',
    locationTitle: 'Dwarka, New Delhi',
  },
};

type Widen<T> = T extends string
  ? string extends T
    ? string
    : T extends
        | 'move'
        | 'pause'
        | 'expert-care'
        | 'longevity'
        | keyof typeof i.hourImages
        | 'wellness'
        | 'cosmetic'
        | 'A'
        | 'B'
        | 'C'
        | 'D'
        | 'E'
        | 'F'
        | CategoryId
        | ServiceSlug
      ? T
      : string
  : T extends boolean
    ? boolean
    : T extends object
      ? { [K in keyof T]: Widen<T[K]> }
      : T;

export type SiteContent = Widen<typeof defaults>;
export type ContentKey = keyof SiteContent;
export type SectionGroup = 'pages' | 'inner' | 'services' | 'other' | 'global' | 'seo';
export type Value = string | boolean | Value[] | { [field: string]: Value };
export type Doc = Record<string, Value>;
export type MediaSlot = ReturnType<typeof photo>;
export interface Descriptor {
  title: string;
  group: SectionGroup;
  description: string;
  anchor?: string;
  lists?: Record<string, { item: Value; label: string; max: number }>;
  locked?: string[];
  optional?: string[];
  archived?: boolean;
  hidden?: string[];
}
const list = (item: Value, label: string, max = 24) => ({ item, label, max });
export const catalog: Record<ContentKey, Descriptor> = {
  hero: {
    title: 'Opening scene & hero video',
    group: 'pages',
    anchor: '#top',
    description: 'Edit the opening film video, poster image, headline, subtitle and primary calls to action.',
    hidden: ['scroll'],
  },
  meaning: {
    title: 'The symbol',
    group: 'pages',
    anchor: '#meaning',
    description: 'Saisei and its three meanings. The artwork and glyphs stay fixed.',
    locked: ['beats.*.glyph'],
  },
  philosophy: {
    title: 'Philosophy (archived)',
    group: 'pages',
    archived: true,
    description: 'Previous manifesto, no longer shown on the homepage.',
  },
  renewal: {
    title: 'Our philosophy & marquee',
    group: 'pages',
    anchor: '#philosophy',
    description: 'Edit the introduction to Nurion, Considered Care copy and scrolling service marquee items.',
    lists: { marqueeItems: list('', 'Marquee item', 30) },
  },
  about: {
    title: 'About Nurion façade image',
    group: 'pages',
    description: 'Edit the façade image and short summary used on the About Us page and navigation preview.',
  },
  'popular-services': {
    title: 'Popular Services',
    group: 'services',
    anchor: '#explore',
    description: 'Edit all featured Popular Services cards, descriptions and photos.',
  },
  founder: {
    title: 'Founders & portraits',
    group: 'inner',
    description: 'Edit founder names, roles, focus areas, biographies and portraits on the About Us page.',
    optional: ['profiles.*.focus'],
  },
  team: {
    title: 'Considered Care team (archived)',
    group: 'pages',
    archived: true,
    description: 'Former homepage team section, no longer shown.',
    lists: { profiles: list(h.teamProfile, 'Profile', 12) },
    optional: ['profiles.*.name', 'profiles.*.role', 'profiles.*.experience'],
  },
  gateways: {
    title: 'Four doors (archived)',
    group: 'pages',
    archived: true,
    description: 'Previous homepage cards, replaced by Popular Services.',
    hidden: ['reveal.lines', 'roomImage'],
  },
  ideas: {
    title: 'Ideas & categories (archived)',
    group: 'pages',
    archived: true,
    description: 'No longer shown on the homepage.',
  },
  doors: {
    title: 'Three doors (archived)',
    group: 'pages',
    archived: true,
    description: 'Previous doors, replaced by Four doors.',
    lists: { 'doors.*.services': list('', 'Offering') },
    optional: ['doors.*.note'],
  },
  menu: {
    title: 'Service availability notice',
    group: 'services',
    anchor: '#services',
    description: 'Edit the availability note below the homepage service categories.',
    locked: ['notes.clinician'],
    hidden: ['divisions', 'label', 'title', 'notes.clinician', 'notes.detail'],
    lists: { 'divisions.*.services': list(serviceTemplate, 'Service', 40) },
    optional: ['divisions.*.services.*.descriptor', ...serviceFields.map(f => `divisions.*.services.*.${f}`)],
  },
  'service-panels': {
    title: 'Homepage experiences accordion',
    group: 'services',
    anchor: '#services',
    description: 'Edit the heading, descriptions, button labels and arched images for the six homepage experience panels.',
  },
  hour: {
    title: 'The Nurion Hour film',
    group: 'pages',
    description: 'Edit The Nurion Hour film video, poster image, heading and four stages shown on the homepage and Lounge page.',
  },
  care: {
    title: 'Care & values (archived)',
    group: 'other',
    archived: true,
    description: 'Previous care journey and values, no longer shown.',
    lists: { 'care.highlights': list('', 'Highlight', 8) },
  },
  people: {
    title: 'People (archived)',
    group: 'other',
    archived: true,
    description: 'Previous People section, replaced by profiles in Considered Care.',
  },
  environment: {
    title: 'Inside Nurion gallery',
    group: 'pages',
    anchor: '#gallery',
    description: 'Edit the heading, button label and six photos in the horizontal homepage gallery.',
  },
  stories: {
    title: 'Spaces & atmosphere carousel',
    group: 'pages',
    anchor: '#client-stories',
    description: 'Edit the six preview cards, titles, poster images and optional custom video clips in the homepage carousel.',
  },
  journal: {
    title: 'Homepage journal teaser',
    group: 'pages',
    anchor: '#journal',
    description: 'Edit the heading, intro copy, button label and photo introducing The Nurion Journal on the homepage.',
    hidden: ['categories', 'notice'],
    lists: { categories: list({ name: '', line: '' }, 'Topic', 16) },
  },
  contact: {
    title: 'Begin a conversation',
    group: 'pages',
    anchor: '#contact',
    description: 'Edit the homepage contact section, invitation copy, CTA and photo.',
  },
  finale: {
    title: 'Closing scene',
    group: 'pages',
    description: 'Closing words and the final invitation to book.',
  },
  'not-found': {
    title: 'Page not found (404)',
    group: 'pages',
    description: 'The heading and return links shown when a page address is missing.',
    optional: ['emphasis'],
  },
  navigation: {
    title: 'Navigation & booking buttons',
    group: 'global',
    description: 'Page names and booking button labels shared by the header, mobile menu and footer.',
    hidden: ['links'],
    locked: ['pages.*.href'],
    lists: { links: list({ label: '', href: '#contact' }, 'Link', 4) },
  },
  footer: {
    title: 'Footer & contact details',
    group: 'global',
    description: 'Edit address, phone, WhatsApp, email, tagline, social channels and legal links across the entire website.',
    hidden: ['tagline'],
    lists: { follow: list({ label: '', href: '' }, 'Channel', 6), legal: list({ label: '', href: '' }, 'Legal link', 4) },
    optional: ['visit.*.value', 'contact.*.href', 'follow.*.href', 'legal.*.href'],
  },
  notices: {
    title: 'Shared notices',
    group: 'other',
    description: 'Concept imagery and pre-launch notes. Clinical safety notices stay in the public source.',
  },
  seo: {
    title: 'Search & social metadata',
    group: 'seo',
    description: 'Page title, description, canonical URL and social share metadata.',
    optional: ['socialImage', 'canonical'],
  },

  // Inner pages
  'about-page': {
    title: 'About Us page',
    group: 'inner',
    description: 'Edit all sections, beliefs, care steps, manifesto, scatter notes and photos on /about.',
    locked: ['beliefs.*.mark', 'careSteps.*.mark'],
  },
  'services-page': {
    title: 'Services directory & detail pages',
    group: 'services',
    description: 'Edit all 7 service categories, category cover photos, and all 61 service titles, descriptions, durations and images.',
    locked: ['categories.*.id', 'categories.*.services.*.slug'],
    optional: ['categories.*.consultation', 'categories.*.services.*.duration'],
  },
  'concerns-page': {
    title: 'Explore by Concern page',
    group: 'inner',
    description: 'Edit the concern groups, descriptions, linked services and photos on /concerns.',
    locked: ['groups.*.id', 'groups.*.concerns.*.categoryId', 'groups.*.concerns.*.slug'],
  },
  'lounge-page': {
    title: 'The Lounge page',
    group: 'inner',
    description: 'Edit the hero, 5 visit moments, spaces gallery photos and practical visit details on /lounge.',
    locked: ['steps.*.mark', 'gallery.*.key'],
  },
  'journal-page': {
    title: 'Journal & articles',
    group: 'inner',
    description: 'Edit the Journal landing page and every article headline, summary, body copy and cover photo on /blogs.',
    locked: ['posts.*.slug'],
    lists: {
      posts: list(
        {
          slug: 'new-article',
          topic: 'Wellness',
          title: 'New Article Title',
          dek: 'Short editorial summary for the article card.',
          bodyText: 'Write your article paragraphs here.\n\n## Section Heading\n\nSeparate paragraphs with blank lines.',
          image: photo(e3JournalHeroImage),
        },
        'Article',
        40,
      ),
    },
  },
  'contact-page': {
    title: 'Contact and FAQs page',
    group: 'inner',
    description: 'Edit the 4 contact cards, inquiry form headings, backdrop image and FAQ accordion on /contact.',
    lists: { faqs: list({ q: '', a: '' }, 'FAQ', 20) },
    optional: ['faqs.*.a', 'formLeadSuffix'],
  },
};

export const anchors = ['#top', '#meaning', '#philosophy', '#about', '#founder', '#explore', '#services', '#experiences', '#team', '#gallery', '#client-stories', '#journal', '#contact', '#main'];
export const assetPath = /^cms-media:(images|videos)\/[a-f0-9-]+\.(webp|jpg|png|avif|gif|mp4|webm)$/;
export const wildcard = (path: string) => path.replace(/(^|\.)\d+(?=\.|$)/g, '$1*');
export const isKey = (key: string): key is ContentKey => Object.prototype.hasOwnProperty.call(catalog, key);
export const isLocked = (key: ContentKey, path: string) => /(^|\.)(id|index|letter|kind|key)$/.test(path) || catalog[key].locked?.includes(wildcard(path));
export const isOptional = (key: ContentKey, path: string) => /(^|\.)(url|videoUrl)$/.test(path) || catalog[key].optional?.includes(wildcard(path));
export const fieldLimit = (path: string) => {
  if (/(?:href|url|videoUrl|canonical|socialImage|exploreHref)$/.test(path)) return 4096;
  if (/(?:bodyText|body|copy|bio|text|answer|detail|summary|intro|dek|blurb|footnote|lead|subtitle|paragraphs|manifesto|ethosCopy|symbolCopy|bannerBody|hourLead|scatterBody)$/.test(path)) return 12000;
  if (/(?:label|name|heading|title(?:\.\d+)?|cta|Cta|emphasis|eyebrow|topic|mark|duration)$/.test(path)) return 180;
  return 2400;
};
export function httpsUrl(value: string): boolean {
  try { const url = new URL(value); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password && !/[\s\\]/.test(value); } catch { return false; }
}
/** A page of this site: one leading slash, so a protocol-relative address never passes. */
const sitePath = /^\/(?!\/)[\w\-./#?=&%]*$/;
export function validLink(value: string): boolean {
  return anchors.includes(value) || sitePath.test(value) || httpsUrl(value) || /^mailto:[^\s@?]+@[^\s@?]+$/i.test(value) || /^tel:\+?[\d().-]{5,25}$/i.test(value);
}
export function validField(key: ContentKey, path: string, value: string): boolean {
  const field = path.split('.').pop();
  if (!value.trim()) return !!isOptional(key, path);
  if (value.length > fieldLimit(path)) return false;
  if (field === 'url') return (assetPath.test(value) && value.startsWith('cms-media:images/')) || httpsUrl(value);
  if (field === 'videoUrl') return (assetPath.test(value) && value.startsWith('cms-media:videos/')) || httpsUrl(value);
  if (field === 'href') return validLink(value);
  if (field === 'exploreHref') return anchors.includes(value);
  if (field === 'canonical' || field === 'socialImage') return httpsUrl(value);
  if (field === 'focus') return /^(100|[1-9]?\d)% (100|[1-9]?\d)%$/.test(value);
  return true;
}
export const defaultDoc = (key: ContentKey): Doc => structuredClone(defaults[key]) as unknown as Doc;

// Update stored defaults without replacing custom Studio copy.
const oldRenewalCopy = 'Nurion is a beauty and longevity lounge built around the idea of renewal. A place to care for how you look, how you feel, how you move and how you age, and to come back to yourself.';

// Update stored defaults from the previous carousel without replacing custom card names.
const oldPopularNames: Readonly<Partial<Record<string, string>>> = {
  'cards.hydrafacial.name': 'HydraFacial',
  'cards.fillers.name': 'Fillers',
  'cards.body-contouring.name': 'Body Contouring',
  'cards.cold-plunge.name': 'Cold Plunge',
};

const oldPanelImages = photos(h.previousServicePanelImages);
const confirmedFooterFields = new Set(['visit.0.value', 'contact.0.href', 'contact.1.href']);

/** Shape errors fall back publicly and are blocked by the editor. Never copy unknown keys. */
export function inspect(key: ContentKey, input: unknown): { content: Doc; issues: string[] } {
  const issues: string[] = [];
  const visit = (base: Value, raw: unknown, path: string): Value => {
    if (isLocked(key, path) || raw === undefined || (key === 'popular-services' && raw === oldPopularNames[path]) ||
      (key === 'renewal' && path === 'copy' && raw === oldRenewalCopy) ||
      (key === 'footer' && confirmedFooterFields.has(path) && raw === '')) return base;
    if (key === 'service-panels') {
      if (path === 'cta' && raw === 'View services') return base;
      const letter = /^panels\.([A-F])\.image$/.exec(path)?.[1] as keyof typeof oldPanelImages | undefined;
      if (letter && signature(raw) === signature(oldPanelImages[letter])) return base;
    }
    if (typeof base === 'string') {
      if (typeof raw === 'string' && validField(key, path, raw)) return raw;
      issues.push(path); return base;
    }
    if (typeof base === 'boolean') return typeof raw === 'boolean' ? raw : (issues.push(path), base);
    if (Array.isArray(base)) {
      if (!Array.isArray(raw)) { issues.push(path); return base; }
      const repeat = catalog[key].lists?.[wildcard(path)];
      if (repeat) {
        if (raw.length > repeat.max) issues.push(path);
        return raw.slice(0, repeat.max).map((item, n) => visit(repeat.item, item, `${path}.${n}`));
      }
      if (raw.length !== base.length) issues.push(path);
      return base.map((item, n) => visit(item, raw[n], `${path}.${n}`));
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { issues.push(path); return base; }
    return Object.fromEntries(Object.entries(base).map(([field, value]) => [field, visit(value, Object.prototype.hasOwnProperty.call(raw, field) ? (raw as Record<string, unknown>)[field] : undefined, path ? `${path}.${field}` : field)]));
  };
  // Older published editions had two About links. Keep other edited labels by matching their URL, not their old index.
  if (key === 'navigation' && input && typeof input === 'object' && 'pages' in input && Array.isArray(input.pages)) {
    const pages = input.pages.filter((link): link is { href: string } => typeof link?.href === 'string');
    if (pages.some(link => link.href === '/our-philosophy' || link.href === '/team')) {
      input = { ...input, pages: defaults.navigation.pages.map(page => pages.find(link => link.href === page.href) ?? page) };
    }
  }
  // Older footer editions had no social destinations. Seed the named links without dropping custom channels.
  if (key === 'footer' && input && typeof input === 'object' && 'follow' in input && Array.isArray(input.follow)) {
    const hasLabel = (entry: unknown): entry is { label: string; href?: unknown } =>
      !!entry && typeof entry === 'object' && 'label' in entry && typeof entry.label === 'string';
    const follow: unknown[] = input.follow.filter((entry: unknown) =>
      !hasLabel(entry) || entry.label !== 'Social channels' || !!entry.href);
    const max = catalog.footer.lists?.follow.max ?? 6;
    for (const link of defaults.footer.follow) {
      const index = follow.findIndex(entry => hasLabel(entry) && entry.label.trim().toLowerCase() === link.label.toLowerCase());
      if (index < 0 && follow.length < max) follow.push(link);
      else if (index >= 0) {
        const entry = follow[index];
        if (hasLabel(entry) && !entry.href) follow[index] = { ...entry, href: link.href };
      }
    }
    input = { ...input, follow };
  }
  return { content: visit(defaultDoc(key), input, '') as Doc, issues };
}
export function signature(value: unknown): string {
  return JSON.stringify(value, (_key, current: unknown) => current && typeof current === 'object' && !Array.isArray(current) ?
    Object.fromEntries(Object.entries(current).sort(([a], [b]) => a.localeCompare(b))) : current);
}
export function assetRefs(value: unknown): string[] {
  if (typeof value === 'string') return assetPath.test(value) ? [value] : [];
  return value && typeof value === 'object' ? Object.values(value).flatMap(assetRefs) : [];
}
