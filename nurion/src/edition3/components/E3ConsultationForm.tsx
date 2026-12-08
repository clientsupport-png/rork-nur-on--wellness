import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Sparkles,
  User,
} from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useConsultation } from "@/components/consultation/useConsultation";
import { careNotice, loungeDetails, type InterestId } from "@/content/brand";
import { bookPage } from "@/content/visit";
import { e3Catalogue } from "../data";

interface E3ConsultationFormProps {
  defaultInterest?: InterestId;
  defaultCategory?: string;
  defaultService?: string;
  compact?: boolean;
  submitLabel?: string;
}

export function E3ConsultationForm({
  defaultInterest = "unsure",
  defaultCategory = "",
  defaultService = "",
  compact = false,
  submitLabel = bookPage.confirm,
}: E3ConsultationFormProps) {
  const { form, status, submit, startOver, formId } = useConsultation(defaultInterest, {
    kind: "consultation",
    emailOptional: true,
    whatsappUpdates: true,
  });

  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const selectedInterest = watch("interest");
  const selectedCategoryId = watch("category");
  const selectedCategory = e3Catalogue.find((c) => c.id === selectedCategoryId);

  useEffect(() => {
    if (defaultCategory) setValue("category", defaultCategory);
    if (defaultService) setValue("service", defaultService);
  }, [defaultCategory, defaultService, setValue]);

  if (status === "sent") {
    return (
      <div style={{ padding: "18px 4px", textAlign: "center" }}>
        <div className="e3-glass-success-icon" aria-hidden="true">
          <CheckCircle2 size={26} />
        </div>
        <p className="e3-glass-eyebrow" style={{ marginBottom: 6 }}>
          {bookPage.sent.label}
        </p>
        <h3 className="e3-serif" style={{ fontSize: 30, margin: "0 0 8px", color: "var(--e3-fg)" }}>
          {bookPage.sent.title}
        </h3>
        <p style={{ fontSize: 14.5, color: "var(--e3-muted)", margin: "0 auto 22px", maxWidth: 420 }}>
          Our Dwarka concierge team will reach out to confirm your preferred day and time.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
          <Link to="/" className="e3-btn e3-btn--primary">
            <span>{bookPage.sent.home}</span>
          </Link>
          <button type="button" className="e3-btn e3-btn--outline" onClick={startOver}>
            Book another visit
          </button>
        </div>
      </div>
    );
  }

  return (
    <form id={formId} className="e3-form e3-glass-form" onSubmit={submit} noValidate>
      {/* What brings you in? */}
      <div className="e3-field">
        <span className="e3-label">What brings you in?</span>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 2 }}>
          {bookPage.interests.map((item) => {
            const active = selectedInterest === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`e3-filter-pill e3-filter-pill--glass${active ? " is-active" : ""}`}
                onClick={() => setValue("interest", item.id)}
                style={{ fontSize: 12.5, padding: "7px 14px" }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="e3-field-grid">
        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-category`}>
            Category (optional)
          </label>
          <div className="e3-input-wrap">
            <Layers size={16} className="e3-input-icon" aria-hidden="true" />
            <select
              id={`${formId}-category`}
              className="e3-select e3-select--icon"
              {...register("category", {
                onChange: () => setValue("service", ""),
              })}
            >
              <option value="">Any category</option>
              {e3Catalogue.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-service`}>
            Specific service (optional)
          </label>
          <div className="e3-input-wrap">
            <Sparkles size={16} className="e3-input-icon" aria-hidden="true" />
            <select
              id={`${formId}-service`}
              className="e3-select e3-select--icon"
              disabled={!selectedCategory}
              {...register("service")}
            >
              <option value="">
                {selectedCategory ? `Any in ${selectedCategory.name}` : "Any category"}
              </option>
              {selectedCategory?.services.map((svc) => (
                <option key={svc.slug} value={svc.slug}>
                  {svc.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="e3-field-grid">
        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-time`}>
            Preferred time of day
          </label>
          <div className="e3-input-wrap">
            <Clock size={16} className="e3-input-icon" aria-hidden="true" />
            <select id={`${formId}-time`} className="e3-select e3-select--icon" {...register("time")}>
              {bookPage.time.options.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-name`}>
            {bookPage.fields.name}
          </label>
          <div className="e3-input-wrap">
            <User size={16} className="e3-input-icon" aria-hidden="true" />
            <input
              id={`${formId}-name`}
              type="text"
              className="e3-input e3-input--icon"
              placeholder="Your full name"
              autoComplete="name"
              {...register("name")}
            />
          </div>
          {errors.name ? <span className="e3-error">{errors.name.message}</span> : null}
        </div>
      </div>

      <div className="e3-field-grid">
        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-phone`}>
            {bookPage.fields.phone}
          </label>
          <div className="e3-input-wrap">
            <Phone size={16} className="e3-input-icon" aria-hidden="true" />
            <input
              id={`${formId}-phone`}
              type="tel"
              className="e3-input e3-input--icon"
              placeholder={bookPage.fields.phonePlaceholder}
              autoComplete="tel"
              {...register("phone")}
            />
          </div>
          {errors.phone ? <span className="e3-error">{errors.phone.message}</span> : null}
        </div>

        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-email`}>
            {bookPage.fields.email}
          </label>
          <div className="e3-input-wrap">
            <Mail size={16} className="e3-input-icon" aria-hidden="true" />
            <input
              id={`${formId}-email`}
              type="email"
              className="e3-input e3-input--icon"
              placeholder="you@example.com"
              autoComplete="email"
              {...register("email")}
            />
          </div>
          {errors.email ? <span className="e3-error">{errors.email.message}</span> : null}
        </div>
      </div>

      {!compact ? (
        <div className="e3-field">
          <label className="e3-label" htmlFor={`${formId}-message`}>
            Notes or goals (optional)
          </label>
          <div className="e3-input-wrap e3-input-wrap--textarea">
            <MessageSquare size={16} className="e3-input-icon" aria-hidden="true" />
            <textarea
              id={`${formId}-message`}
              className="e3-textarea e3-textarea--icon"
              placeholder="Anything you'd like our team to know before your consultation..."
              {...register("message")}
            />
          </div>
          {errors.message ? <span className="e3-error">{errors.message.message}</span> : null}
        </div>
      ) : null}

      <label className="e3-glass-checkbox">
        <input type="checkbox" {...register("whatsappUpdates")} />
        <span>{bookPage.fields.updates}</span>
      </label>

      {status === "unconnected" || status === "failed" ? (
        <div className="e3-form-error" role="alert">
          Online booking could not complete right now. Please message us directly on{" "}
          <a
            href={loungeDetails.whatsAppHref}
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

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginTop: 4 }}>
        <button
          type="submit"
          className="e3-btn e3-btn--glass-cta"
          disabled={status === "sending"}
          style={{ flex: "1 1 200px" }}
        >
          <span>{status === "sending" ? bookPage.sending : submitLabel}</span>
          <ArrowRight size={16} />
        </button>

        <a
          href={loungeDetails.whatsAppHref}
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
        {careNotice}
      </p>
    </form>
  );
}
