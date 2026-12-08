import * as b from '@/content/brand';
import * as i from '@/content/imagery';
import * as h from '@/content/home';
import { popularCardIds, popularServices, type PopularServiceId } from '@/content/popularServices';
import { divisions, DETAIL_LABELS, menuNotes, type ServiceDetail } from '@/content/services';

const photo = (image: i.ConceptImage) => ({ url: '', alt: image.shows, focus: image.focus ?? '50% 50%', concept: image.concept !== false });
const photos = <K extends string>(images: Record<K, i.ConceptImage>) =>
  Object.fromEntries(Object.entries<i.ConceptImage>(images).map(([key, image]) => [key, photo(image)])) as Record<K, ReturnType<typeof photo>>;
const links = (labels: readonly string[]) => labels.map(label => ({ label, href: '' }));
const serviceFields = Object.keys(DETAIL_LABELS) as (keyof ServiceDetail)[];
const serviceTemplate = { name: '', descriptor: '', clinician: false, ...Object.fromEntries(serviceFields.map(key => [key, ''])) } as { name: string; descriptor: string; clinician: boolean } & Required<ServiceDetail>;

// Fixed scenes retain their number of beats, index, IDs and order. All values here are already on the site.
export const defaults = {
  hero: { ...b.hero, descriptor: b.brand.descriptor, positioning: b.brand.positioning, location: b.brand.location, scroll: 'Scroll', exploreHref: '#explore' },
  meaning: b.symbol,
  philosophy: b.philosophy,
  renewal: h.renewal,
  about: {
    title: 'About Us',
    copy: 'NURION is a beauty and longevity lounge in Dwarka, New Delhi. We bring aesthetic care, movement, recovery and wellness together under one roof, so you can explore what suits you without having to visit several different places. You might come in to ask about a skin concern, find a way to move that fits your routine, or simply make time to rest. A visit can start with a conversation about what matters to you and what you’ve already tried. From there, our team can talk you through the options, explain what each one involves and help you decide where to start.',
    image: photo(i.aboutImage),
  },
  founder: h.founder,
  'popular-services': { title: 'Popular Services', cards: Object.fromEntries(popularCardIds.map(id => {
    const { name, summary, image } = popularServices[id];
    return [id, { name, summary, image: photo(image) }];
  })) as Record<PopularServiceId, { name: string; summary: string; image: ReturnType<typeof photo> }> },
  team: h.team,
  gateways: { ...h.gatewayIntro, doors: h.gateways, images: photos(h.gatewayImages), reveal: h.sharedReveal, roomImage: photo(h.revealImage) },
  ideas: { ideas: b.ideas, categories: b.categories, ideasLabel: 'Three ideas', categoryLabel: 'Categories' },
  doors: { intro: b.doorsIntro, doors: b.doors.map(d => ({ ...d, note: d.note ?? '' })), images: photos(i.doorImages), hint: 'Choose a door', menuLabel: 'See the full menu' },
  menu: { divisions: divisions.map(d => ({ ...d, services: d.services.map(s => ({ ...serviceTemplate, ...s })) })), notes: menuNotes, label: 'Experiences', title: ['The menu', 'in six divisions.'] as const },
  'service-panels': { title: 'Services', cta: 'Explore Services', panels: {
    A: { ...h.serviceVisuals.A, image: photo(h.serviceVisuals.A.image) },
    B: { ...h.serviceVisuals.B, image: photo(h.serviceVisuals.B.image) },
    C: { ...h.serviceVisuals.C, image: photo(h.serviceVisuals.C.image) },
    D: { ...h.serviceVisuals.D, image: photo(h.serviceVisuals.D.image) },
    E: { ...h.serviceVisuals.E, image: photo(h.serviceVisuals.E.image) },
    F: { ...h.serviceVisuals.F, image: photo(h.serviceVisuals.F.image) },
  } },
  hour: { ...b.hour, images: photos(i.hourImages) },
  care: { care: b.care, values: b.values },
  people: { ...b.people, notice: b.pending.team, voiceLabel: 'Tone of voice', images: photos(i.peopleImages) },
  environment: { ...b.environment, images: photos(i.environmentImages) },
  journal: { ...b.journal, notice: b.pending.journal, images: photos({ water: i.journalImages.water }) },
  contact: { ...b.conversation, image: photo(i.contactImage) },
  finale: b.finale,
  'not-found': { title: 'This page', emphasis: "can't be found.", button: 'Return home' },
  navigation: { links: b.navigation.map(link => ({ ...link })), pages: h.mastheadLinks, bookLabel: b.bookLabel },
  footer: {
    tagline: b.brand.tagline, location: b.brand.location, navigateLabel: 'Navigate', visitLabel: 'Visit', contactLabel: 'Contact', followLabel: 'Follow', topLabel: 'Back to top',
    visit: b.pending.visit.map((label, index) => ({ label, value: index === 0 ? b.loungeDetails.address : '' })),
    contact: [{ label: 'Telephone', href: b.loungeDetails.phoneHref }, { label: 'WhatsApp', href: b.loungeDetails.whatsAppHref }, { label: 'Email', href: b.loungeDetails.emailHref }],
    follow: b.loungeDetails.social, legal: links(b.pending.legal),
  },
  notices: { imageryNotice: b.imageryNotice, pending: b.pending.footnote },
  seo: {
    title: 'NURION — Beauty & Longevity Lounge, Dwarka, New Delhi',
    description: 'The Beauty of Feeling Well. NURION is a beauty and longevity lounge in Dwarka, New Delhi — a more considered way to look after yourself.',
    socialTitle: 'NURION — The Beauty of Feeling Well.',
    socialDescription: 'A beauty and longevity lounge in Dwarka, New Delhi. A more considered way to look after yourself.',
    socialImage: '', canonical: '',
  },
};

type Widen<T> = T extends string ? string extends T ? string : T extends 'move' | 'pause' | 'expert-care' | 'longevity' | keyof typeof i.hourImages | 'wellness' | 'cosmetic' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' ? T : string : T extends boolean ? boolean : T extends object ? { [K in keyof T]: Widen<T[K]> } : T;
export type SiteContent = Widen<typeof defaults>;
export type ContentKey = keyof SiteContent;
export type SectionGroup = 'pages' | 'services' | 'other' | 'global' | 'seo';
export type Value = string | boolean | Value[] | { [field: string]: Value };
export type Doc = Record<string, Value>;
export type MediaSlot = ReturnType<typeof photo>;
export interface Descriptor { title: string; group: SectionGroup; description: string; anchor?: string; lists?: Record<string, { item: Value; label: string; max: number }>; locked?: string[]; optional?: string[]; archived?: boolean; hidden?: string[] }
const list = (item: Value, label: string, max = 24) => ({ item, label, max });
export const catalog: Record<ContentKey, Descriptor> = {
  hero: { title: 'Opening scene', group: 'pages', anchor: '#top', description: 'Edit the copy over the opening film and the headline below it.', hidden: ['scroll'] },
  meaning: { title: 'The symbol', group: 'pages', anchor: '#meaning', description: 'Saisei and its three meanings. The artwork and glyphs stay fixed.', locked: ['beats.*.glyph'] },
  philosophy: { title: 'Philosophy (archived)', group: 'pages', archived: true, description: 'Previous manifesto, no longer shown on the homepage.' },
  renewal: { title: 'Our philosophy', group: 'pages', anchor: '#philosophy', description: 'Edit the introduction to NURION and the copy above the services marquee.' },
  about: { title: 'About NURION image', group: 'pages', description: 'Edit the façade image on the About Us page and in its navigation menu.', hidden: ['title', 'copy'] },
  'popular-services': { title: 'Popular Services', group: 'services', anchor: '#explore', description: 'Edit the featured cards and their images. IV Drip opens an availability inquiry; the other cards link to the service catalogue. The prenatal and facial microneedling images are used only in the catalogue.', locked: ['cards.iv-drips.name', 'cards.iv-drips.summary'] },
  founder: { title: 'Founder portraits', group: 'pages', description: 'Edit the founder portraits used on the About Us page.', hidden: ['heading', 'profiles.*.name', 'profiles.*.role', 'profiles.*.copy'] },
  team: { title: 'Considered Care team (archived)', group: 'pages', archived: true, description: 'Former homepage team section, no longer shown.', lists: { profiles: list(h.teamProfile, 'Profile', 12) }, optional: ['profiles.*.name', 'profiles.*.role', 'profiles.*.experience'] },
  gateways: { title: 'Four doors (archived)', group: 'pages', archived: true, description: 'Previous homepage cards, replaced by Popular Services.', hidden: ['reveal.lines', 'roomImage'] },
  ideas: { title: 'Ideas & categories (archived)', group: 'pages', archived: true, description: 'No longer shown on the homepage.' },
  doors: { title: 'Three doors (archived)', group: 'pages', archived: true, description: 'Previous doors, replaced by Four doors.', lists: { 'doors.*.services': list('', 'Offering') }, optional: ['doors.*.note'] },
  menu: { title: 'Service availability notice', group: 'services', anchor: '#services', description: 'Edit the availability note below the homepage service categories. Descriptions now appear on the category pages.', locked: ['notes.clinician'], hidden: ['divisions', 'label', 'title', 'notes.clinician', 'notes.detail'], lists: { 'divisions.*.services': list(serviceTemplate, 'Service', 40) }, optional: ['divisions.*.services.*.descriptor', ...serviceFields.map(f => `divisions.*.services.*.${f}`)] },
  'service-panels': { title: 'Services accordion', group: 'services', anchor: '#services', description: 'Edit the short descriptions and arched images for the six panels. Category names follow the NURÍON service menu.', hidden: ['panels.*.name'] },
  hour: { title: 'The NURION Hour', group: 'pages', description: 'The four stages, their copy and their thumbnail images. The homepage also shows a separate concept film.' },
  care: { title: 'Care & values (archived)', group: 'other', archived: true, description: 'Previous care journey and values, no longer shown.', lists: { 'care.highlights': list('', 'Highlight', 8) } },
  people: { title: 'People (archived)', group: 'other', archived: true, description: 'Previous People section, replaced by profiles in Considered Care.' },
  environment: { title: 'Lounge gallery', group: 'pages', anchor: '#gallery', description: 'The six photos in the horizontal lounge gallery.' },
  journal: { title: 'Journal introduction', group: 'other', anchor: '#journal', description: 'The heading and image that introduce the Blogs page on the homepage.', hidden: ['categories', 'notice'], lists: { categories: list({ name: '', line: '' }, 'Topic', 16) } },
  contact: { title: 'Begin a conversation', group: 'pages', anchor: '#contact', description: 'The invitation shared by the contact section and booking drawer, and the contact image.' },
  finale: { title: 'Closing scene', group: 'pages', description: 'Closing words and the final invitation to book.' },
  'not-found': { title: 'Page not found', group: 'pages', description: 'The message and return link for missing pages.' },
  navigation: { title: 'Navigation & booking', group: 'global', description: 'Page names shared by the desktop, mobile and footer menus. Booking opens the booking page.', hidden: ['links'], locked: ['pages.*.href'], lists: { links: list({ label: '', href: '#contact' }, 'Link', 4) } },
  footer: { title: 'Footer & contact details', group: 'global', description: 'Add verified contact and social links. Blank destinations are not shown.', hidden: ['tagline'], lists: { follow: list({ label: '', href: '' }, 'Channel', 6), legal: list({ label: '', href: '' }, 'Legal link', 4) }, optional: ['visit.*.value', 'contact.*.href', 'follow.*.href', 'legal.*.href'] },
  notices: { title: 'Shared notices', group: 'other', description: 'Concept imagery and pre-launch notes. Clinical safety notices stay in the public source.' },
  seo: { title: 'Search & social', group: 'seo', description: 'Page title, description and browser metadata. Some crawlers use the original HTML metadata until it is updated at the host.', optional: ['socialImage', 'canonical'] },
};

export const anchors = ['#top', '#meaning', '#philosophy', '#about', '#founder', '#explore', '#services', '#experiences', '#team', '#gallery', '#journal', '#contact', '#main'];
export const assetPath = /^cms-media:(images|videos)\/[a-f0-9-]+\.(webp|jpg|png|avif|gif|mp4|webm)$/;
export const wildcard = (path: string) => path.replace(/(^|\.)\d+(?=\.|$)/g, '$1*');
export const isKey = (key: string): key is ContentKey => Object.prototype.hasOwnProperty.call(catalog, key);
export const isLocked = (key: ContentKey, path: string) => /(^|\.)(id|index|letter|kind)$/.test(path) || catalog[key].locked?.includes(wildcard(path));
export const isOptional = (key: ContentKey, path: string) => /(^|\.)url$/.test(path) || catalog[key].optional?.includes(wildcard(path));
export const fieldLimit = (path: string) => /(?:href|url|canonical|socialImage|exploreHref)$/.test(path) ? 4096 : /(?:label|name|heading|title(?:\.\d+)?|cta|Cta|emphasis)$/.test(path) ? 150 : 1600;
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
  if (field === 'href') return validLink(value);
  if (field === 'exploreHref') return anchors.includes(value);
  if (field === 'canonical' || field === 'socialImage') return httpsUrl(value);
  if (field === 'focus') return /^(100|[1-9]?\d)% (100|[1-9]?\d)%$/.test(value);
  return true;
}
export const defaultDoc = (key: ContentKey): Doc => structuredClone(defaults[key]) as unknown as Doc;

// Update stored defaults without replacing custom Studio copy.
const oldRenewalCopy = 'NURION is a beauty and longevity lounge built around the idea of renewal. A place to care for how you look, how you feel, how you move and how you age, and to come back to yourself.';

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