import { createClient } from "npm:@supabase/supabase-js@2";
import {
  buildResendEmailPayload,
  parseConsultationPayload,
  parseRecipientList,
} from "./rules.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const parsed = parseConsultationPayload(rawBody);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Server configuration missing." }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Always save the request to Postgres first so no guest inquiry is ever lost.
  const { data: savedRow, error: insertError } = await supabase
    .from("consultation_requests")
    .insert(parsed.data)
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "54000") {
      return jsonResponse({ error: "Too many requests. Please try again later." }, 429);
    }
    if (insertError.code === "23514") {
      return jsonResponse({ error: "Please check your details and try again." }, 400);
    }
    return jsonResponse({ error: "Could not save your request. Please try again." }, 500);
  }

  const requestId = String(savedRow.id);

  // 2. Send email notification through Resend when RESEND_API_KEY is configured.
  // A missing key or Resend failure never fails the visitor's submission.
  const resendApiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  if (!resendApiKey) {
    await supabase
      .from("consultation_requests")
      .update({ email_error: "RESEND_API_KEY not configured yet" })
      .eq("id", requestId);
    return jsonResponse({ ok: true, id: requestId, emailed: false }, 200);
  }

  const from = Deno.env.get("RESEND_FROM_EMAIL")?.trim() || "NURION <onboarding@resend.dev>";
  const to = parseRecipientList(Deno.env.get("RESEND_TO_EMAIL"), "hello@nurionlife.com");
  const emailPayload = buildResendEmailPayload(parsed.data, requestId, { from, to });

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `consultation-${requestId}`,
      },
      body: JSON.stringify(emailPayload),
    });

    if (resendRes.ok) {
      await supabase
        .from("consultation_requests")
        .update({ emailed_at: new Date().toISOString(), email_error: null })
        .eq("id", requestId);
      return jsonResponse({ ok: true, id: requestId, emailed: true }, 200);
    }

    const detail = (await resendRes.text()).slice(0, 300);
    await supabase
      .from("consultation_requests")
      .update({ email_error: `Resend HTTP ${resendRes.status}: ${detail}` })
      .eq("id", requestId);
    return jsonResponse({ ok: true, id: requestId, emailed: false }, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    await supabase
      .from("consultation_requests")
      .update({ email_error: `Resend error: ${message.slice(0, 260)}` })
      .eq("id", requestId);
    return jsonResponse({ ok: true, id: requestId, emailed: false }, 200);
  }
});
