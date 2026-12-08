// Builds src/content/servicePages.ts from scripts/service-pages.source.json.
//
//   bun scripts/build-service-pages.mjs        (from the nurion folder)
//
// The source is the service data of the site's wireframe, one record per service page. The wireframe
// marks everything the lounge has not confirmed with square brackets: prices, session lengths and
// counts, the address, travel times, offers. None of that may reach a visitor as a fact, so this
// script removes it and records where an answer is still pending. It fails if a bracket survives.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const here = import.meta.dirname;
const source = JSON.parse(await readFile(path.join(here, "service-pages.source.json"), "utf8"));
const target = path.resolve(here, "..", "src", "content", "servicePages.ts");

/** The wireframe's page key for each service, and the address the page gets on the website. */
const slugs = {
  Cocoon: "cocoon-plunge",
  Haguihara: "haguihara-method",
  ServiceDetail: "hydrafacial",
  "s-ayurveda": "ayurveda",
  "s-ballancer": "ballancer",
  "s-bca": "body-composition-analysis",
  "s-body-hifu": "body-hifu",
  "s-bodysure": "body-contouring",
  "s-boosters": "botox-threads-skin-boosters",
  "s-compression": "compression",
  "s-ems": "ems-training",
  "s-facial-analyser": "facial-analyser",
  "s-fillers": "fillers",
  "s-gym": "gym-strength",
  "s-hair-mist": "hair-mist-therapy",
  "s-hair-spa": "korean-hair-spa",
  "s-hbot": "hbot",
  "s-hifu-face": "hifu-face",
  "s-iv": "iv-drips",
  "s-keralight": "keralight",
  "s-laser-hair": "laser-hair-reduction",
  "s-microneedling": "microneedling",
  "s-mnrf": "mnrf-microneedling",
  "s-nutrition": "nutrition-counselling",
  "s-pico": "pico-laser",
  "s-pilates": "pilates",
  "s-plunge": "cold-plunge",
  "s-prenatal": "prenatal-postnatal-care",
  "s-prp": "prp-growth-factor",
  "s-relaxation": "holistic-relaxation",
  "s-sauna": "fir-sauna",
  "s-scalp-analysis": "scalp-analysis",
  "s-treadmill": "bodyspace-vacuum-infrared-treadmill",
  "s-yoga": "yoga",
};

const areas = {
  "Skin & Face": { areaId: "skin", letter: "A" },
  "Body Care": { areaId: "body", letter: "B" },
  "Hair & Scalp": { areaId: "hair", letter: "C" },
  Recovery: { areaId: "recovery", letter: "D" },
  Movement: { areaId: "movement", letter: "E" },
  "Holistic Wellness": { areaId: "holistic", letter: "F" },
};

/** The four ways in, and the value the consultation form records for each. */
const interests = {
  "How I look": "expert-care",
  "How I feel": "pause",
  "How I move": "move",
  "How I age": "longevity",
};

const fail = (message) => {
  console.error(`build-service-pages: ${message}`);
  process.exit(1);
};

/** Notes to the lounge's own team that the wireframe left inside otherwise confirmed sentences. */
const notes = [" [Manufacturer details to confirm.]", " [Clinician to confirm]", " [clinician to confirm full list]"];
const clean = (text) => notes.reduce((value, note) => value.split(note).join(""), text).trim();

/** Keeps the sentences that state nothing unconfirmed. */
const confirmedSentences = (text) =>
  text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/[[\]]/.test(sentence))
    .join(" ")
    .trim();

function faqs(key, list) {
  if (list.length !== 7) fail(`${key} has ${list.length} questions, expected 7.`);
  return list.map((item, index) => {
    const q = clean(item.q);
    // How long a session takes: a number the lounge has not confirmed.
    if (index === 1) return { q, a: null };
    // What it costs: the price and the offers are unconfirmed; one sentence is not.
    if (index === 2) return { q, a: "Your plan is confirmed at your consultation.", pending: true };
    // Where the lounge is: only the district is confirmed.
    if (index === 5) return { q, a: "Our lounge is in Dwarka, New Delhi.", pending: true };
    const answer = clean(item.a);
    if (!/[[\]]/.test(answer)) return { q, a: answer };
    const kept = confirmedSentences(answer);
    return kept === "" ? { q, a: null } : { q, a: kept, pending: true };
  });
}

const pages = {};
for (const [key, record] of Object.entries(source)) {
  const slug = slugs[key];
  if (slug === undefined) fail(`No address is set for "${key}".`);
  const area = areas[record.area];
  if (area === undefined) fail(`${key} is in an unknown area "${record.area}".`);
  const interest = interests[record.door];
  if (interest === undefined) fail(`${key} has an unknown door "${record.door}".`);

  let badge = record.badge ? clean(record.badge) : null;
  // A session length, which is not confirmed.
  if (key === "s-ems") badge = null;
  if (key === "Haguihara") badge = "New in India · from Brazil";

  let why = record.why;
  // "Among the first in Delhi NCR", and training with the Brazilian team: both still to be confirmed.
  if (key === "Haguihara") why = why.filter((_, index) => index !== 1);

  pages[slug] = {
    slug,
    name: record.name,
    short: record.short,
    tagline: record.tagline,
    badge,
    area: record.area,
    areaId: area.areaId,
    letter: area.letter,
    door: record.door,
    interest,
    clinicianLed: record.med === true,
    quick: record.quick.map(clean),
    why: why.map((item) => ({ title: clean(item.t), detail: clean(item.d) })),
    steps: record.steps.map((item) => ({ title: clean(item.t), detail: clean(item.d) })),
    chosen: record.chosen.map(clean),
    talk: record.talk.map(clean),
    faqs: faqs(key, record.faqs),
    related: record.related.map((item) => {
      const relatedSlug = slugs[item.href.replace(/\.dc\.html$/, "")];
      if (relatedSlug === undefined) fail(`${key} is paired with an unknown page "${item.href}".`);
      return { slug: relatedSlug, name: item.name, area: item.cat };
    }),
  };
}

const order = Object.keys(pages).sort();
if (order.length !== 34) fail(`Expected 34 service pages, built ${order.length}.`);
if (new Set(Object.values(slugs)).size !== Object.keys(slugs).length) fail("Two services share an address.");

// Every string of every page is read once more: nothing unconfirmed, no pictographs, nothing empty.
for (const page of Object.values(pages)) {
  const strings = [];
  const collect = (value) => {
    if (typeof value === "string") strings.push(value);
    else if (Array.isArray(value)) value.forEach(collect);
    else if (value !== null && typeof value === "object") Object.values(value).forEach(collect);
  };
  collect(page);
  for (const value of strings) {
    if (/[[\]]/.test(value)) fail(`${page.slug} still shows an unconfirmed value: "${value}"`);
    if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(value)) fail(`${page.slug} contains a pictograph: "${value}"`);
    if (value !== value.trim() || value === "") fail(`${page.slug} has an empty or untrimmed value.`);
  }
  if (page.quick.length !== 3 || page.steps.length !== 5 || page.related.length !== 3 || page.chosen.length !== 3 || page.talk.length !== 3)
    fail(`${page.slug} does not have the expected number of entries.`);
  for (const item of page.related) if (pages[item.slug] === undefined) fail(`${page.slug} is paired with a missing page "${item.slug}".`);
}

const sorted = Object.fromEntries(order.map((slug) => [slug, pages[slug]]));
const output = `// Generated by scripts/build-service-pages.mjs from scripts/service-pages.source.json. Do not edit by hand:
// change the source or the script, then run \`bun scripts/build-service-pages.mjs\`.
import type { InterestId } from "./brand";

export type ServiceAreaId = "skin" | "body" | "hair" | "recovery" | "movement" | "holistic";

export type ServiceSlug =
${order.map((slug) => `  | ${JSON.stringify(slug)}`).join("\n")};

export interface ServiceFaq {
  q: string;
  /** \`null\`: the lounge has not confirmed the answer yet. */
  a: string | null;
  /** Part of the answer is still to be confirmed. */
  pending?: boolean;
}

export interface ServicePage {
  slug: ServiceSlug;
  name: string;
  /** The name as it reads in the middle of a sentence. */
  short: string;
  tagline: string;
  badge: string | null;
  area: string;
  areaId: ServiceAreaId;
  letter: "A" | "B" | "C" | "D" | "E" | "F";
  /** The way in this service belongs to, such as "How I feel". */
  door: string;
  interest: InterestId;
  /** Offered only after an individual assessment by a clinician. */
  clinicianLed: boolean;
  quick: string[];
  why: { title: string; detail: string }[];
  steps: { title: string; detail: string }[];
  chosen: string[];
  talk: string[];
  faqs: ServiceFaq[];
  related: { slug: ServiceSlug; name: string; area: string }[];
}

export const servicePages: Record<ServiceSlug, ServicePage> = ${JSON.stringify(sorted, null, 2)};

export const isServiceSlug = (value: string): value is ServiceSlug =>
  Object.prototype.hasOwnProperty.call(servicePages, value);
`;

await writeFile(target, output);
console.log(`Wrote ${order.length} service pages to ${path.relative(path.resolve(here, ".."), target)}.`);
