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

import { SiteImage, useContent } from "@/cms/public";
import { useConsultation } from "@/components/consultation/useConsultation";
import { Emblem } from "@/components/Logo";
import { careNotice, loungeDetails } from "@/content/brand";
import { contactImage } from "@/content/imagery";
import { bookPage } from "@/content/visit";
import { CONTACT_FORM_ID, contactInterest } from "@/lib/contactLink";

import { E3Reveal } from "../components/E3Reveal";
import { e3Catalogue } from "../data";

/**
 * Edition 3 Homepage Contact Section — Reference-Image-1 warm frosted glassmorphism card
 * floating over a softly diffused sunlit editorial backdrop.
 */
export function E3ContactSection() {
  const conversation = useContent("contact");
  const footer = useContent("footer");
  const servicesDoc = useContent("services-page");
  const categories = servicesDoc.categories.length > 0 ? servicesDoc.categories : e3Catalogue;
  const phoneHref = footer.contact[0]?.href || loungeDetails.phoneHref;
  const whatsAppHref = footer.contact[1]?.href || loungeDetails.whatsAppHref;
  const emailHref = footer.contact[2]?.href || (footer.email ? `mailto:${footer.email}` : loungeDetails.emailHref);
  const phoneDisplay = footer.phoneDisplay || loungeDetails.phoneDisplay;
  const emailDisplay = footer.email || loungeDetails.email;

  const consultation = useConsultation(contactInterest(window.location.search), {
    kind: "consultation",
    emailOptional: true,
    whatsappUpdates: true,
  });

  const { form, status, submit, startOver, formId } = consultation;
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const selectedCategoryId = watch("category");
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const sending = status === "sending";

  return (
    <section
      id="contact"
      className="e3-contact-glass-section is-opaque"
      data-scene="daylight"
      aria-labelledby="contact-title"
    >
      {/* Diffused editorial photo backdrop */}
      <div className="e3-contact-glass-section__bg" aria-hidden="true">
        <SiteImage
          image={contactImage}
          slot={conversation.image}
          sizes="100vw"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <div className="e3-contact-glass-section__wash" />
      </div>

      <div className="e3-container e3-contact-glass-section__inner">
        <E3Reveal>
          <div
            id={CONTACT_FORM_ID}
            className="e3-glass-card e3-glass-card--hero"
            role="group"
            aria-label="Consultation form"
            tabIndex={-1}
          >
            <header className="e3-glass-header">
              <div className="e3-glass-emblem-wrap" aria-hidden="true">
                <Emblem className="e3-glass-emblem" />
              </div>
              <p className="e3-glass-eyebrow">{conversation.eyebrow || "Contact · NURÍON Lounge"}</p>
              <h2 id="contact-title" className="e3-glass-title">
                {conversation.title.join(" ")}
              </h2>
              <p className="e3-glass-subtitle">{conversation.line}</p>
            </header>

            {status === "sent" ? (
              <div className="e3-form-success">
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
                  Our Dwarka concierge team will reach out shortly to confirm your preferred time.
                </p>
                <button type="button" className="e3-btn e3-btn--outline" onClick={startOver}>
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form id={formId} className="e3-form e3-glass-form" onSubmit={submit} noValidate>
                <div className="e3-field-grid">
                  <div className="e3-field">
                    <label className="e3-label" htmlFor={`${formId}-category`}>
                      Category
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
                        <option value="">Not sure yet</option>
                        {categories.map((area) => (
                          <option key={area.id} value={area.id}>
                            {area.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="e3-field">
                    <label className="e3-label" htmlFor={`${formId}-service`}>
                      Service (optional)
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
                          {selectedCategory ? `Any in ${selectedCategory.name}` : "Choose a category first"}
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
                </div>

                <div className="e3-field-grid">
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

                  <div className="e3-field">
                    <label className="e3-label" htmlFor={`${formId}-time`}>
                      Preferred time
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
                </div>

                <div className="e3-field">
                  <label className="e3-label" htmlFor={`${formId}-message`}>
                    Message or goals (optional)
                  </label>
                  <div className="e3-input-wrap e3-input-wrap--textarea">
                    <MessageSquare size={16} className="e3-input-icon" aria-hidden="true" />
                    <textarea
                      id={`${formId}-message`}
                      rows={3}
                      className="e3-textarea e3-textarea--icon"
                      placeholder="Share your skin, wellness or movement goals..."
                      {...register("message")}
                    />
                  </div>
                  {errors.message ? <span className="e3-error">{errors.message.message}</span> : null}
                </div>

                <label className="e3-glass-checkbox">
                  <input type="checkbox" {...register("whatsappUpdates")} />
                  <span>{bookPage.fields.updates}</span>
                </label>

                {status === "unconnected" || status === "failed" ? (
                  <div className="e3-form-error" role="alert">
                    We could not submit right now. Please message us on{" "}
                    <a
                      href={whatsAppHref}
                      target="_blank"
                      rel="noreferrer"
                      style={{ textDecoration: "underline", fontWeight: 600 }}
                    >
                      WhatsApp ({phoneDisplay})
                    </a>{" "}
                    or email{" "}
                    <a
                      href={emailHref}
                      style={{ textDecoration: "underline", fontWeight: 600 }}
                    >
                      {emailDisplay}
                    </a>
                    .
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="e3-btn e3-btn--glass-cta"
                  disabled={sending}
                >
                  <span>{sending ? bookPage.sending : conversation.cta || "Request a Consultation"}</span>
                  <ArrowRight size={17} />
                </button>

                <div className="e3-glass-footer-links">
                  <a href={phoneHref} className="e3-glass-quicklink">
                    <Phone size={14} />
                    <span>{phoneDisplay}</span>
                  </a>
                  <span className="e3-glass-footer-sep" aria-hidden="true">·</span>
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noreferrer"
                    className="e3-glass-quicklink"
                  >
                    <MessageCircle size={14} />
                    <span>{footer.whatsAppLabel || "WhatsApp Concierge"}</span>
                  </a>
                  <span className="e3-glass-footer-sep" aria-hidden="true">·</span>
                  <a href={emailHref} className="e3-glass-quicklink">
                    <Mail size={14} />
                    <span>{emailDisplay}</span>
                  </a>
                </div>

                <p className="e3-glass-footnote">{careNotice}</p>
              </form>
            )}
          </div>
        </E3Reveal>
      </div>
    </section>
  );
}
