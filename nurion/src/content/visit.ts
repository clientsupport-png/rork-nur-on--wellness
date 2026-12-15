import type { MediaSlot, SiteContent } from "@/cms/registry";
import { loungeDetails, type InterestId } from "@/content/brand";
import type { ConceptImage } from "@/content/imagery";
import type { CardItem, Fact, Faq } from "@/content/pages";

type FooterContent = SiteContent["footer"];

/** A slot for a picture the studio does not manage from its editor: it always draws the bundled image. */
export const localSlot = (image: ConceptImage): MediaSlot => ({
  url: "", alt: image.shows, focus: image.focus ?? "50% 50%", concept: true,
});

/** Where and when, from the studio's own footer details. What it has not filled in yet is named, never guessed. */
export function visitFacts(footer: FooterContent): Fact[] {
  const facts: Fact[] = footer.visit.map(({ label, value }, index) => {
    if (value) return { term: label, value };
    // Until the full address is in, the first line still says which part of the city.
    return index === 0 ? { term: label, value: footer.location, pending: label } : { term: label, pending: label };
  });
  return [...facts, { term: "Getting here", pending: "Nearest metro and parking" }];
}

export function contactLinkValue(href: string) {
  if (href === loungeDetails.phoneHref || href === loungeDetails.whatsAppHref) return loungeDetails.phoneDisplay;
  return href.replace(/^(tel:|mailto:|https?:\/\/)/i, "");
}

/** The studio's telephone, WhatsApp and email. A line without a destination yet is shown as pending. */
export function contactFacts(footer: FooterContent): Fact[] {
  return footer.contact.map(({ label, href }) => (href
    ? { term: label, value: contactLinkValue(href), href }
    : { term: label, pending: label }));
}

/** The words every service page shares. Each service's own copy lives in servicePages.ts. */
export const servicePage = {
  book: "Book a visit to the lounge",
  trust: ["Dr. Ujala Roy · BDS, Facial Aesthetics", "Assessment first · every treatment"],
  clinician: "This treatment is clinician-led. It is offered only after an individual assessment, and is subject to the required approvals and availability.",
  facts: { session: "Session", from: "From", where: "Where" },
  steps: "Your visit, step by step",
  chosen: "Often chosen by guests who",
  talk: "Talk to us first if you",
  deciding: { label: "Still deciding?", title: "Start with a conversation.", book: "Book a consultation" },
  related: "Often paired with",
};

export const bookPage = {
  title: "NURION – Book a consultation",
  close: "Close",
  aside: {
    label: "Your consultation",
    title: "Begin with a conversation.",
    interest: "Interest",
    when: "When",
    what: "What happens",
    happens: [
      "A one-to-one chat about your goals",
      "A skin, scalp or body scan where it helps",
      "A personal plan with prices, no obligation",
    ],
  },
  steps: [
    { name: "Interest", title: "What brings you in?" },
    { name: "Day and time", title: "When suits you?" },
    { name: "Your details", title: "Your details" },
  ],
  interests: [
    { id: "expert-care", index: "01", label: "Beauty", tag: "How I look" },
    { id: "pause", index: "02", label: "Recovery", tag: "How I feel" },
    { id: "move", index: "03", label: "Movement", tag: "How I move" },
    { id: "longevity", index: "04", label: "Longevity", tag: "How I age" },
    { id: "unsure", index: "05", label: "Not sure yet", tag: "Help me choose" },
  ] as { id: InterestId; index: string; label: string; tag: string }[],
  day: { label: "Day", any: "Any day" },
  time: {
    label: "Time",
    options: [
      { id: "morning", label: "Morning" },
      { id: "afternoon", label: "Afternoon" },
      { id: "evening", label: "Evening" },
      { id: "flexible", label: "Flexible" },
    ] as { id: "morning" | "afternoon" | "evening" | "flexible"; label: string }[],
  },
  /** There are no live slots yet, so the page says what the choice really is. */
  whenNote: "This is the time you would prefer, not a fixed appointment. The lounge confirms the exact time with you.",
  fields: {
    name: "Name",
    phone: "WhatsApp number",
    phonePlaceholder: "+91",
    email: "Email (optional)",
    updates: "Send my confirmation and reminders on WhatsApp",
  },
  back: "Back",
  next: "Continue",
  confirm: "Confirm my consultation",
  sending: "Sending…",
  sent: {
    label: "Request sent",
    title: "Thank you. Your request is with the lounge.",
    home: "Back to home",
  },
};

export const contactPage = {
  label: "Contact",
  title: "Begin with a conversation.",
  lead: "Book online, or message us. Whichever suits you.",
  cards: [
    { href: "/book", label: "Fastest", title: "Book a consultation", line: "Pick a time in under a minute.", action: "Book now" },
    { href: "#question", label: "Message", title: "Ask a question", line: "Questions, prices, rescheduling.", action: "Write to us" },
  ] as CardItem[],
  visit: { title: "Visit the lounge" },
  faqs: {
    title: "Common questions",
    items: [
      { q: "Do I need a consultation before a treatment?", a: "For clinician-led treatments, yes. For others we still recommend a short chat first." },
      { q: "Are treatments safe for me?", a: "Clinician-led treatments are offered only after an individual assessment." },
      { q: "Can I come in for more than one thing?", a: "Yes. Many guests combine skin, recovery and movement in one visit." },
      { q: "Is the consultation charged separately?", a: "Our team shares consultation and treatment pricing transparently when you book, before you commit to any session." },
      { q: "How do I reschedule?", a: "Message us on WhatsApp or call the lounge ahead of your appointment and we will move your slot." },
      { q: "How do I pay?", a: "We accept UPI, major credit and debit cards, and bank transfers at the lounge." },
      { q: "Is there parking?", a: "Yes. Convenient parking is available outside Sector 12B, Dwarka, with directions shared upon confirmation." },
    ] as Faq[],
  },
  question: {
    title: "How can we help?",
    lead: ["Ask us about a service or send a general question. For bookings, use ", "Book a consultation", "."],
    fields: { name: "Name", phone: "WhatsApp number", message: "Your question" },
    send: "Send",
    sending: "Sending…",
    sent: "Thank you. Your question is with the lounge.",
    again: "Ask another question",
  },
};
