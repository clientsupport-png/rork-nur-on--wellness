import { cmsKey, cmsReady, cmsUrl } from "@/cms/config";
import type { InterestId } from "@/content/brand";

export type TimePreference = "morning" | "afternoon" | "evening" | "flexible";
/** `consultation`: a request to book. `question`: a general message from the Contact page. */
export type RequestKind = "consultation" | "question";

export interface ConsultationRequest {
  kind?: RequestKind;
  interest?: InterestId;
  name: string;
  phone: string;
  email?: string;
  time?: TimePreference;
  message?: string;
  /** The guest asked to hear back on WhatsApp. */
  whatsappUpdates?: boolean;
  /** The page the request was sent from, such as `/book`. */
  page?: string;
}

export type SubmitResult =
  /** Saved for the lounge team to read. */
  | { status: "sent" }
  /** Nothing is configured to receive it, so nothing left the browser. */
  | { status: "unconnected" }
  | { status: "failed" };

const TIMEOUT_MS = 12_000;

/** An empty answer is stored as "not answered", never as an empty string. */
const orNull = (value: string | undefined): string | null => {
  const text = value?.trim() ?? "";
  return text === "" ? null : text;
};

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<SubmitResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return response.ok ? { status: "sent" } : { status: "failed" };
  } catch {
    return { status: "failed" };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Sends a request to the lounge. It is saved in the website's own database, where the team reads it in
 * the studio under Requests. `VITE_CONSULTATION_ENDPOINT`, when set, receives it instead.
 * It never reports success unless the request was accepted.
 */
export async function submitConsultation(request: ConsultationRequest): Promise<SubmitResult> {
  const endpoint: string | undefined = import.meta.env.VITE_CONSULTATION_ENDPOINT;
  if (endpoint !== undefined && endpoint.trim() !== "") {
    return post(endpoint, { Accept: "application/json" }, {
      ...request,
      source: "nurion-website",
      submittedAt: new Date().toISOString(),
    });
  }

  if (!cmsReady) return { status: "unconnected" };

  // The table accepts these columns from a visitor and nothing else; it sets the rest itself.
  return post(`${cmsUrl}/rest/v1/consultation_requests`, { apikey: cmsKey, Prefer: "return=minimal" }, {
    kind: request.kind ?? "consultation",
    interest: request.interest ?? null,
    name: request.name.trim(),
    phone: request.phone.trim().replace(/\s+/g, " "),
    email: orNull(request.email),
    time_preference: request.time ?? null,
    message: orNull(request.message),
    whatsapp_updates: request.whatsappUpdates === true,
    page: orNull(request.page)?.slice(0, 200) ?? null,
  });
}
