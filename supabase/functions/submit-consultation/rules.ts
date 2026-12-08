export const VALID_KINDS = ["consultation", "question"] as const;
export type RequestKind = (typeof VALID_KINDS)[number];

export const VALID_INTERESTS = ["move", "pause", "expert-care", "longevity", "unsure"] as const;
export type RequestInterest = (typeof VALID_INTERESTS)[number];

export const VALID_TIMES = ["morning", "afternoon", "evening", "flexible"] as const;
export type TimePreference = (typeof VALID_TIMES)[number];

export interface ValidatedConsultation {
  kind: RequestKind;
  interest: RequestInterest | null;
  name: string;
  phone: string;
  email: string | null;
  time_preference: TimePreference | null;
  message: string | null;
  whatsapp_updates: boolean;
  page: string | null;
}

export type ParseResult =
  | { ok: true; data: ValidatedConsultation }
  | { ok: false; error: string };

const PHONE_RE = /^\+?[0-9][0-9 ().-]{6,18}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+$/;

const INTEREST_LABELS: Record<RequestInterest, string> = {
  "expert-care": "Beauty & Clinical Aesthetics",
  pause: "Recovery & Rest",
  move: "Movement & Pilates",
  longevity: "Longevity & Ayurveda",
  unsure: "Not sure yet",
};

const TIME_LABELS: Record<TimePreference, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  flexible: "Flexible",
};

function cleanOptionalText(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed === "" ? null : trimmed;
}

export function parseConsultationPayload(raw: unknown): ParseResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const body = raw as Record<string, unknown>;

  const rawKind = body.kind === undefined || body.kind === null ? "consultation" : body.kind;
  if (typeof rawKind !== "string" || !(VALID_KINDS as readonly string[]).includes(rawKind)) {
    return { ok: false, error: "Invalid request kind." };
  }
  const kind = rawKind as RequestKind;

  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  if (rawName.length < 2 || rawName.length > 120) {
    return { ok: false, error: "Name must be between 2 and 120 characters." };
  }

  const rawPhone = typeof body.phone === "string" ? body.phone.trim().replace(/\s+/g, " ") : "";
  if (!PHONE_RE.test(rawPhone)) {
    return { ok: false, error: "Please provide a valid phone number." };
  }

  const email = cleanOptionalText(body.email);
  if (email !== null && (email.length < 3 || email.length > 254 || !EMAIL_RE.test(email))) {
    return { ok: false, error: "Please provide a valid email address." };
  }

  const rawInterest = body.interest;
  let interest: RequestInterest | null = null;
  if (rawInterest !== undefined && rawInterest !== null && rawInterest !== "") {
    if (typeof rawInterest !== "string" || !(VALID_INTERESTS as readonly string[]).includes(rawInterest)) {
      return { ok: false, error: "Invalid interest selection." };
    }
    interest = rawInterest as RequestInterest;
  }

  const rawTime = body.time_preference ?? body.time;
  let time_preference: TimePreference | null = null;
  if (rawTime !== undefined && rawTime !== null && rawTime !== "") {
    if (typeof rawTime !== "string" || !(VALID_TIMES as readonly string[]).includes(rawTime)) {
      return { ok: false, error: "Invalid preferred time selection." };
    }
    time_preference = rawTime as TimePreference;
  }

  const message = cleanOptionalText(body.message);
  if (message !== null && message.length > 1200) {
    return { ok: false, error: "Message must be 1,200 characters or fewer." };
  }

  const whatsapp_updates = body.whatsapp_updates === true || body.whatsappUpdates === true;

  const rawPage = cleanOptionalText(body.page);
  const page = rawPage ? rawPage.slice(0, 200) : null;

  return {
    ok: true,
    data: {
      kind,
      interest,
      name: rawName,
      phone: rawPhone,
      email,
      time_preference,
      message,
      whatsapp_updates,
      page,
    },
  };
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export interface ResendEmailConfig {
  from: string;
  to: string[];
}

export function parseRecipientList(raw: string | undefined, fallback = "hello@nurionlife.com"): string[] {
  const source = raw && raw.trim() ? raw : fallback;
  const list = source
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => EMAIL_RE.test(entry));
  return list.length > 0 ? list : [fallback];
}

export function buildResendEmailPayload(
  data: ValidatedConsultation,
  requestId: string,
  config: ResendEmailConfig,
) {
  const typeLabel = data.kind === "question" ? "Website Question" : "Consultation Request";
  const subject = `[NURION] ${typeLabel} from ${data.name}`;

  const rows: [string, string][] = [
    ["Type", typeLabel],
    ["Guest", data.name],
    ["Phone", data.whatsapp_updates ? `${data.phone} (Prefers WhatsApp)` : data.phone],
  ];
  if (data.email) rows.push(["Email", data.email]);
  if (data.interest) rows.push(["Interest", INTEREST_LABELS[data.interest] ?? data.interest]);
  if (data.time_preference) rows.push(["Preferred time", TIME_LABELS[data.time_preference] ?? data.time_preference]);
  if (data.page) rows.push(["Page", data.page]);

  const textLines = [
    `New ${typeLabel.toLowerCase()} received on the NURION website.`,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
  ];
  if (data.message) {
    textLines.push("", "Message:", data.message);
  }
  textLines.push("", `Reference ID: ${requestId}`);

  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 14px 8px 0;color:#6E625B;font-size:13px;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:8px 0;color:#21140E;font-size:14px;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const messageBlock = data.message
    ? `<div style="margin-top:20px;padding:16px 18px;background:#F6F0E9;border-radius:10px;color:#21140E;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(data.message)}</div>`
    : "";

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#FBF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#21140E;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #EAE0D5;border-radius:14px;padding:28px;">
      <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#8A776A;">NURION · Dwarka, New Delhi</p>
      <h1 style="margin:0 0 18px;font-size:22px;font-weight:500;color:#21140E;">New ${escapeHtml(typeLabel)}</h1>
      <table style="width:100%;border-collapse:collapse;">${htmlRows}</table>
      ${messageBlock}
      <p style="margin:24px 0 0;font-size:12px;color:#8A776A;">Saved in your NURION Studio Requests inbox (Ref: ${escapeHtml(requestId)}).</p>
    </div>
  </body>
</html>`;

  const payload: Record<string, unknown> = {
    from: config.from,
    to: config.to,
    subject,
    text: textLines.join("\n"),
    html,
  };
  if (data.email) {
    payload.reply_to = data.email;
  }
  return payload;
}
