import { assertEquals, assertStringIncludes } from "jsr:@std/assert";
import { buildResendEmailPayload, escapeHtml, parseConsultationPayload, parseRecipientList } from "./rules.ts";

Deno.test("parseConsultationPayload accepts a valid consultation request", () => {
  const result = parseConsultationPayload({
    kind: "consultation",
    interest: "expert-care",
    name: "  Aanya Sharma  ",
    phone: "+91  98111   22233",
    email: "aanya@example.com",
    time: "morning",
    message: "Looking for a skin assessment.",
    whatsappUpdates: true,
    page: "/contact",
  });

  assertEquals(result, {
    ok: true,
    data: {
      kind: "consultation",
      interest: "expert-care",
      name: "Aanya Sharma",
      phone: "+91 98111 22233",
      email: "aanya@example.com",
      time_preference: "morning",
      message: "Looking for a skin assessment.",
      whatsapp_updates: true,
      page: "/contact",
    },
  });
});

Deno.test("parseConsultationPayload refuses missing/short name, bad phone, bad email, invalid kind/interest/time, and oversized message", () => {
  assertEquals(parseConsultationPayload(null).ok, false);
  assertEquals(parseConsultationPayload({ name: "A", phone: "+91 98111 22233" }).ok, false);
  assertEquals(parseConsultationPayload({ name: "Aanya", phone: "123" }).ok, false);
  assertEquals(parseConsultationPayload({ name: "Aanya", phone: "+91 98111 22233", email: "not-an-email" }).ok, false);
  assertEquals(parseConsultationPayload({ name: "Aanya", phone: "+91 98111 22233", kind: "other" }).ok, false);
  assertEquals(parseConsultationPayload({ name: "Aanya", phone: "+91 98111 22233", interest: "invalid" }).ok, false);
  assertEquals(parseConsultationPayload({ name: "Aanya", phone: "+91 98111 22233", time_preference: "midnight" }).ok, false);
  assertEquals(
    parseConsultationPayload({ name: "Aanya", phone: "+91 98111 22233", message: "x".repeat(1201) }).ok,
    false,
  );
});

Deno.test("buildResendEmailPayload escapes HTML and includes reply_to when guest provides email", () => {
  const parsed = parseConsultationPayload({
    kind: "question",
    name: "Rohan <script>",
    phone: "+91 98100 11111",
    email: "rohan@example.com",
    message: "Hello <b>NURION</b>",
  });
  if (!parsed.ok) throw new Error("Expected valid payload");

  const email = buildResendEmailPayload(parsed.data, "req-123", {
    from: "NURION <notifications@nurionlife.com>",
    to: parseRecipientList("hello@nurionlife.com"),
  });

  assertEquals(email.to, ["hello@nurionlife.com"]);
  assertEquals(email.reply_to, "rohan@example.com");
  assertStringIncludes(String(email.html), escapeHtml("Rohan <script>"));
  assertStringIncludes(String(email.html), escapeHtml("Hello <b>NURION</b>"));
});

Deno.test("parseRecipientList falls back to hello@nurionlife.com when empty or invalid", () => {
  assertEquals(parseRecipientList(undefined), ["hello@nurionlife.com"]);
  assertEquals(parseRecipientList("  "), ["hello@nurionlife.com"]);
  assertEquals(parseRecipientList("hello@nurionlife.com, team@nurionlife.com"), [
    "hello@nurionlife.com",
    "team@nurionlife.com",
  ]);
});
