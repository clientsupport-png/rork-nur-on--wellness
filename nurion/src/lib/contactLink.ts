import type { InterestId } from "@/content/brand";
import type { ServiceSlug } from "@/content/catalogue";

export const CONTACT_FORM_ID = "contact-form";
export const CONTACT_FORM_HASH = `#${CONTACT_FORM_ID}`;

/** A general availability inquiry, not a published IV formulation or a treatment in the catalogue. */
export const ivDripInquiry = { slug: "iv-drips", title: "IV Drip" } as const;

export function contactLink(interest?: InterestId): string {
  return interest ? `/?interest=${encodeURIComponent(interest)}${CONTACT_FORM_HASH}` : CONTACT_FORM_HASH;
}

/** The consultation page, with the known interest and exact experience carried over. */
export function bookLink(interest?: InterestId, service?: ServiceSlug | typeof ivDripInquiry.slug): string {
  const query = new URLSearchParams();
  if (interest && interest !== "unsure") query.set("interest", interest);
  if (service) query.set("service", service);
  const search = query.toString();
  return search ? `/book?${search}` : "/book";
}

export function contactInterest(search: string): InterestId {
  const interest = new URLSearchParams(search).get("interest");
  switch (interest) {
    case "move":
    case "pause":
    case "expert-care":
    case "longevity":
      return interest;
    default:
      return "unsure";
  }
}
