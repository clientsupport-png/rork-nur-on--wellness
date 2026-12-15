import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Repeat,
  User,
  X,
} from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";

import { usePreview } from "@/cms/public";
import { Emblem } from "@/components/Logo";
import { loungeDetails } from "@/content/brand";
import { bookPage } from "@/content/visit";
import { submitConsultation, type TimePreference } from "@/lib/submitConsultation";
import { scroller } from "@/scroll/scroller";

interface E3MembershipModalProps {
  open: boolean;
  onClose: () => void;
}

const FOCUS_AREAS = [
  "Skin & Facials",
  "Hair & Scalp",
  "Movement & Pilates",
  "Recovery & Onsen",
  "Ayurveda & Rituals",
  "Body Sculpting",
  "Mother Care",
  "The Salon",
] as const;

const VISIT_CADENCES = [
  "2–3 visits a month",
  "Weekly (4+ visits a month)",
  "Monthly reset (1–2 visits)",
  "Not sure yet — guide me",
] as const;

const PLAN_RHYTHMS = [
  "Monthly",
  "Quarterly",
  "Annual",
  "Help me choose",
] as const;

const MEMBERSHIP_PERKS = [
  "Member savings on every visit",
  "Priority lounge booking",
  "Personalised monthly rhythm",
] as const;

const MEMBERSHIP_WHATSAPP_URL = `${loungeDetails.whatsAppHref}?text=${encodeURIComponent(
  "Hi NURION, I would like to know more about becoming a member.",
)}`;

const PHONE_REGEX = /^\+?[0-9][0-9\s().-]{6,18}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormStatus = "idle" | "sending" | "sent" | "unconnected" | "failed";

interface FieldErrors {
  name?: string;
  phone?: string;
  email?: string;
}

export function E3MembershipModal({ open, onClose }: E3MembershipModalProps) {
  const preview = usePreview();
  const formId = useId();

  const [selectedAreas, setSelectedAreas] = useState<string[]>(["Skin & Facials"]);
  const [cadence, setCadence] = useState<string>(VISIT_CADENCES[0]);
  const [rhythm, setRhythm] = useState<string>(PLAN_RHYTHMS[1]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [time, setTime] = useState<TimePreference>("flexible");
  const [notes, setNotes] = useState("");
  const [whatsappUpdates, setWhatsappUpdates] = useState(true);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");

  useEffect(() => {
    if (!open) return;
    scroller.lock("e3-membership-modal");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      scroller.unlock("e3-membership-modal");
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const toggleArea = (area: string) => {
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area],
    );
  };

  const resetForm = () => {
    setSelectedAreas(["Skin & Facials"]);
    setCadence(VISIT_CADENCES[0]);
    setRhythm(PLAN_RHYTHMS[1]);
    setName("");
    setPhone("");
    setEmail("");
    setTime("flexible");
    setNotes("");
    setWhatsappUpdates(true);
    setErrors({});
    setStatus("idle");
  };

  const handleClose = () => {
    if (status === "sent") resetForm();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();
    const nextErrors: FieldErrors = {};

    if (trimmedName.length < 2) {
      nextErrors.name = "Please tell us your name.";
    }
    if (!PHONE_REGEX.test(trimmedPhone) || trimmedPhone.replace(/\D/g, "").length < 7) {
      nextErrors.phone = "Please enter a phone number we can reach you on.";
    }
    if (trimmedEmail !== "" && !EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "That email address doesn't look complete.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    if (preview) {
      setStatus("unconnected");
      return;
    }

    setStatus("sending");

    const summaryLines = [
      "[Membership Enquiry]",
      selectedAreas.length > 0 ? `Focus areas: ${selectedAreas.join(", ")}` : null,
      `Visit frequency: ${cadence}`,
      `Preferred plan rhythm: ${rhythm}`,
    ].filter(Boolean);

    const trimmedNotes = notes.trim();
    const fullMessage = [summaryLines.join("\n"), trimmedNotes].filter(Boolean).join("\n\n").slice(0, 1200);

    const result = await submitConsultation({
      kind: "consultation",
      interest: "longevity",
      name: trimmedName,
      phone: trimmedPhone,
      email: trimmedEmail === "" ? undefined : trimmedEmail,
      time,
      message: fullMessage,
      whatsappUpdates,
      page: window.location.pathname,
    });

    setStatus(result.status);
  };

  return createPortal(
    <div
      className="e3-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="e3-membership-modal-title"
      data-lenis-prevent=""
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="e3-modal e3-modal--glass e3-modal--membership" data-lenis-prevent="">
        <button
          type="button"
          className="e3-modal__close"
          onClick={handleClose}
          aria-label="Close membership dialog"
        >
          <X size={18} />
        </button>

        <header className="e3-glass-header e3-membership__header">
          <div className="e3-glass-emblem-wrap" aria-hidden="true">
            <Emblem className="e3-glass-emblem" />
          </div>
          <p className="e3-glass-eyebrow">Belong to Nurion · Membership</p>
          <h2 id="e3-membership-modal-title" className="e3-glass-title e3-membership__title">
            Join once. <em className="e3-membership__title-accent">Save on every visit.</em>
          </h2>
          <p className="e3-glass-subtitle">
            Tell us how you would like to use the lounge each month — our Dwarka concierge will
            share membership plans and member savings personally.
          </p>

          <ul className="e3-membership__perks" aria-label="Membership highlights">
            {MEMBERSHIP_PERKS.map((perk) => (
              <li key={perk} className="e3-membership__perk">
                <Crown size={12} strokeWidth={1.9} aria-hidden="true" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        </header>

        {status === "sent" ? (
          <div className="e3-membership__sent" role="status" aria-live="polite">
            <div className="e3-glass-success-icon" aria-hidden="true">
              <CheckCircle2 size={26} />
            </div>
            <p className="e3-glass-eyebrow" style={{ marginBottom: 6 }}>
              Membership enquiry received
            </p>
            <h3 className="e3-serif e3-membership__sent-title">Welcome to the conversation.</h3>
            <p className="e3-membership__sent-copy">
              Our Dwarka concierge will message you on WhatsApp with membership options and savings
              tailored to your routine, and invite you for a private lounge tour if you would like
              one.
            </p>
            <div className="e3-membership__sent-actions">
              <button type="button" className="e3-btn e3-btn--primary" onClick={handleClose}>
                <span>Done</span>
              </button>
              <button type="button" className="e3-btn e3-btn--outline" onClick={resetForm}>
                <span>Submit another enquiry</span>
              </button>
            </div>
          </div>
        ) : (
          <form id={formId} className="e3-form e3-glass-form" onSubmit={handleSubmit} noValidate>
            {/* Multi-select focus areas */}
            <div className="e3-field">
              <span className="e3-label">What would you like your membership to include?</span>
              <div className="e3-membership__chips" role="group" aria-label="Membership care areas">
                {FOCUS_AREAS.map((area) => {
                  const active = selectedAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      aria-pressed={active}
                      className={`e3-filter-pill e3-filter-pill--glass e3-membership__chip${active ? " is-active" : ""}`}
                      onClick={() => toggleArea(area)}
                    >
                      {active ? <Check size={12} strokeWidth={2.4} aria-hidden="true" /> : null}
                      <span>{area}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cadence & Billing Rhythm */}
            <div className="e3-field-grid">
              <div className="e3-field">
                <label className="e3-label" htmlFor={`${formId}-cadence`}>
                  How often do you plan to visit?
                </label>
                <div className="e3-input-wrap">
                  <Calendar size={16} className="e3-input-icon" aria-hidden="true" />
                  <select
                    id={`${formId}-cadence`}
                    className="e3-select e3-select--icon"
                    value={cadence}
                    onChange={(e) => setCadence(e.target.value)}
                  >
                    {VISIT_CADENCES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="e3-field">
                <label className="e3-label" htmlFor={`${formId}-rhythm`}>
                  Preferred membership rhythm
                </label>
                <div className="e3-input-wrap">
                  <Repeat size={16} className="e3-input-icon" aria-hidden="true" />
                  <select
                    id={`${formId}-rhythm`}
                    className="e3-select e3-select--icon"
                    value={rhythm}
                    onChange={(e) => setRhythm(e.target.value)}
                  >
                    {PLAN_RHYTHMS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Name & WhatsApp */}
            <div className="e3-field-grid">
              <div className="e3-field">
                <label className="e3-label" htmlFor={`${formId}-name`}>
                  Full name
                </label>
                <div className="e3-input-wrap">
                  <User size={16} className="e3-input-icon" aria-hidden="true" />
                  <input
                    id={`${formId}-name`}
                    type="text"
                    className="e3-input e3-input--icon"
                    placeholder="Your full name"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                  />
                </div>
                {errors.name ? <span className="e3-error">{errors.name}</span> : null}
              </div>

              <div className="e3-field">
                <label className="e3-label" htmlFor={`${formId}-phone`}>
                  WhatsApp number
                </label>
                <div className="e3-input-wrap">
                  <Phone size={16} className="e3-input-icon" aria-hidden="true" />
                  <input
                    id={`${formId}-phone`}
                    type="tel"
                    className="e3-input e3-input--icon"
                    placeholder={bookPage.fields.phonePlaceholder}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                  />
                </div>
                {errors.phone ? <span className="e3-error">{errors.phone}</span> : null}
              </div>
            </div>

            {/* Email & Preferred Time */}
            <div className="e3-field-grid">
              <div className="e3-field">
                <label className="e3-label" htmlFor={`${formId}-email`}>
                  Email (optional)
                </label>
                <div className="e3-input-wrap">
                  <Mail size={16} className="e3-input-icon" aria-hidden="true" />
                  <input
                    id={`${formId}-email`}
                    type="email"
                    className="e3-input e3-input--icon"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                  />
                </div>
                {errors.email ? <span className="e3-error">{errors.email}</span> : null}
              </div>

              <div className="e3-field">
                <label className="e3-label" htmlFor={`${formId}-time`}>
                  Best time for a concierge call
                </label>
                <div className="e3-input-wrap">
                  <Clock size={16} className="e3-input-icon" aria-hidden="true" />
                  <select
                    id={`${formId}-time`}
                    className="e3-select e3-select--icon"
                    value={time}
                    onChange={(e) => setTime(e.target.value as TimePreference)}
                  >
                    {bookPage.time.options.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Membership goals */}
            <div className="e3-field">
              <label className="e3-label" htmlFor={`${formId}-notes`}>
                Membership goals or questions (optional)
              </label>
              <div className="e3-input-wrap e3-input-wrap--textarea">
                <MessageSquare size={16} className="e3-input-icon" aria-hidden="true" />
                <textarea
                  id={`${formId}-notes`}
                  rows={2}
                  className="e3-textarea e3-textarea--icon"
                  placeholder="e.g. Monthly facial + weekly Pilates, or combining recovery with salon visits…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            <label className="e3-glass-checkbox">
              <input
                type="checkbox"
                checked={whatsappUpdates}
                onChange={(e) => setWhatsappUpdates(e.target.checked)}
              />
              <span>Send membership details and member privileges to me on WhatsApp.</span>
            </label>

            {status === "unconnected" || status === "failed" ? (
              <div className="e3-form-error" role="alert">
                Online submission could not complete right now. Please message us directly on{" "}
                <a
                  href={MEMBERSHIP_WHATSAPP_URL}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "var(--e3-fg)", fontWeight: 600, textDecoration: "underline" }}
                >
                  WhatsApp ({loungeDetails.phoneDisplay})
                </a>
                , call {loungeDetails.phoneDisplay}, or email{" "}
                <a
                  href={loungeDetails.emailHref}
                  style={{ color: "var(--e3-fg)", fontWeight: 600, textDecoration: "underline" }}
                >
                  {loungeDetails.email}
                </a>
                .
              </div>
            ) : null}

            <div className="e3-membership__actions">
              <button
                type="submit"
                className="e3-btn e3-btn--glass-cta"
                disabled={status === "sending"}
                style={{ flex: "1 1 220px" }}
              >
                <span>{status === "sending" ? "Sending request…" : "Request membership details"}</span>
                <ArrowRight size={16} />
              </button>

              <a
                href={MEMBERSHIP_WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="e3-btn e3-btn--outline e3-btn--lg e3-btn--glass-outline"
                style={{ flex: "0 1 auto" }}
              >
                <MessageCircle size={16} />
                <span>WhatsApp</span>
              </a>
            </div>

            <p className="e3-glass-footnote" style={{ textAlign: "left" }}>
              No payment is taken online. Our Dwarka concierge will share membership plans and
              visit savings in writing before you join.
            </p>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
