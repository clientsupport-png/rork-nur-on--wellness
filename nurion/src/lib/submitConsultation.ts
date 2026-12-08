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

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<{ ok: boolean; status: number }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return { ok: response.ok, status: response.status };
  } catch {
    return { ok: false, status: 0 };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Sends a request to the lounge. By default it posts to the Supabase Edge Function
 * (`submit-consultation`) which saves the request in Postgres and triggers a Resend email
 * notification to `hello@nurionlife.com`. If the Edge Function is unreachable, it falls
 * back to inserting directly into `consultation_requests` via PostgREST so no inquiry is lost.
 */
export async function submitConsultation(request: ConsultationRequest): Promise<SubmitResult> {
  const endpoint: string | undefined = import.meta.env.VITE_CONSULTATION_ENDPOINT;
  if (endpoint !== undefined && endpoint.trim() !== "") {
    const res = await post(endpoint, { Accept: "application/json" }, {
      ...request,
      source: "nurion-website",
      submittedAt: new Date().toISOString(),
    });
    return res.ok ? { status: "sent" } : { status: "failed" };
  }

  if (!cmsReady) return { status: "unconnected" };

  const payload = {
    kind: request.kind ?? "consultation",
    interest: request.interest ?? null,
    name: request.name.trim(),
    phone: request.phone.trim().replace(/\s+/g, " "),
    email: orNull(request.email),
    time_preference: request.time ?? null,
    message: orNull(request.message),
    whatsapp_updates: request.whatsappUpdates === true,
    page: orNull(request.page)?.slice(0, 200) ?? null,
  };

  // Primary path: Supabase Edge Function (saves to Postgres + sends Resend notification).
  const fnRes = await post(
    `${cmsUrl}/functions/v1/submit-consultation`,
    { apikey: cmsKey },
    payload,
  );
  if (fnRes.ok) return { status: "sent" };
  // Respect explicit validation or rate-limit refusals from the Edge Function.
  if (fnRes.status === 400 || fnRes.status === 429) return { status: "failed" };

  // Fallback path if Edge Function is unreachable: direct PostgREST insert.
  const restRes = await post(
    `${cmsUrl}/rest/v1/consultation_requests`,
    { apikey: cmsKey, Prefer: "return=minimal" },
    payload,
  );
  return restRes.ok ? { status: "sent" } : { status: "failed" };
}
