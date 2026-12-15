import { ArrowRight, Check, ChevronDown, Mail, MapPin, MessageCircle, MessageSquare, Phone, User } from "lucide-react";
import { useState } from "react";

import { SiteImage, useContent } from "@/cms/public";
import { useConsultation } from "@/components/consultation/useConsultation";
import { Emblem } from "@/components/Logo";
import { careNotice, loungeDetails } from "@/content/brand";
import { peopleImages } from "@/content/imagery";
import { contactPage } from "@/content/visit";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";

function E3ContactContent() {
  const { openBooking } = useE3Booking();
  const contactDoc = useContent("contact-page");
  const footer = useContent("footer");
  const { form, status, submit, startOver, formId } = useConsultation("unsure", {
    kind: "question",
    emailOptional: true,
    whatsappUpdates: true,
  });

  const {
    register,
    formState: { errors },
  } = form;

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const sending = status === "sending";
  const address = footer.visit[0]?.value || loungeDetails.address;
  const phoneDisplay = footer.phoneDisplay || loungeDetails.phoneDisplay;
  const phoneHref = footer.contact[0]?.href || loungeDetails.phoneHref;
  const whatsAppHref = footer.contact[1]?.href || loungeDetails.whatsAppHref;
  const email = footer.email || loungeDetails.email;
  const emailHref = footer.contact[2]?.href || (email ? `mailto:${email}` : loungeDetails.emailHref);
  const cards = contactDoc.cards;
  const faqs = contactDoc.faqs.length > 0 ? contactDoc.faqs : contactPage.faqs.items.map((item) => ({ q: item.q, a: item.a ?? "" }));

  return (
    <>
      <E3PageHeader
        eyebrow={contactDoc.eyebrow || contactPage.label}
        title={contactDoc.title || contactPage.title}
        src="/images/contact-hero-ripple.jpg"
        objectPosition="50% 42%"
      />

      <section className="e3-section e3-grid-bg">
        <div className="e3-container" style={{ display: "flex", flexDirection: "column", gap: 48 }}>
          {/* Quick Contact Cards */}
          <div className="e3-card-grid-4">
            <E3Reveal>
              <div
                className="e3-location-card"
                style={{ height: "100%", display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div className="e3-eyebrow" style={{ marginBottom: 0 }}>
                  {cards[0]?.eyebrow || "Fastest"}
                </div>
                <h2 className="e3-serif" style={{ fontSize: 30, margin: 0 }}>
                  {cards[0]?.title || "Book a Consultation"}
                </h2>
                <p style={{ fontSize: 14.5, color: "var(--e3-muted)", margin: 0 }}>
                  {cards[0]?.body || "Pick your interest and preferred time in under a minute."}
                </p>
                <div style={{ marginTop: "auto", paddingTop: 10 }}>
                  <button
                    type="button"
                    className="e3-btn e3-btn--primary"
                    onClick={() => openBooking({ heading: cards[0]?.title || "Book a Consultation" })}
                  >
                    <span>{cards[0]?.cta || "Book Now"}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </E3Reveal>

            <E3Reveal delay={60}>
              <div
                className="e3-location-card"
                style={{ height: "100%", display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div className="e3-eyebrow" style={{ marginBottom: 0 }}>
                  {cards[1]?.eyebrow || "Telephone"}
                </div>
                <h2 className="e3-serif" style={{ fontSize: 30, margin: 0 }}>
                  {cards[1]?.title || "Speak with the Lounge"}
                </h2>
                <p style={{ fontSize: 14.5, color: "var(--e3-muted)", margin: 0 }}>
                  {cards[1]?.body || "Call our Dwarka lounge directly during opening hours."}
                </p>
                <div style={{ marginTop: "auto", paddingTop: 10 }}>
                  <a href={phoneHref} className="e3-btn e3-btn--outline e3-btn--sm">
                    <Phone size={14} />
                    <span>{cards[1]?.cta || phoneDisplay}</span>
                  </a>
                </div>
              </div>
            </E3Reveal>

            <E3Reveal delay={120}>
              <div
                className="e3-location-card"
                style={{ height: "100%", display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div className="e3-eyebrow" style={{ marginBottom: 0 }}>
                  {cards[2]?.eyebrow || "WhatsApp"}
                </div>
                <h2 className="e3-serif" style={{ fontSize: 30, margin: 0 }}>
                  {cards[2]?.title || "Message Us"}
                </h2>
                <p style={{ fontSize: 14.5, color: "var(--e3-muted)", margin: 0 }}>
                  {cards[2]?.body || "Questions, service options or rescheduling on WhatsApp."}
                </p>
                <div style={{ marginTop: "auto", paddingTop: 10 }}>
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noreferrer"
                    className="e3-btn e3-btn--outline e3-btn--sm"
                  >
                    <MessageCircle size={14} />
                    <span>{cards[2]?.cta || "Open WhatsApp"}</span>
                  </a>
                </div>
              </div>
            </E3Reveal>

            <E3Reveal delay={180}>
              <div
                className="e3-location-card"
                style={{ height: "100%", display: "flex", flexDirection: "column", gap: 12 }}
              >
                <div className="e3-eyebrow" style={{ marginBottom: 0 }}>
                  {cards[3]?.eyebrow || "Email"}
                </div>
                <h2 className="e3-serif" style={{ fontSize: 30, margin: 0 }}>
                  {cards[3]?.title || "Write to Us"}
                </h2>
                <p style={{ fontSize: 14.5, color: "var(--e3-muted)", margin: 0 }}>
                  {cards[3]?.body || "Send inquiries, partnerships or concierge notes by email."}
                </p>
                <div style={{ marginTop: "auto", paddingTop: 10 }}>
                  <a href={emailHref} className="e3-btn e3-btn--outline e3-btn--sm">
                    <Mail size={14} />
                    <span>{cards[3]?.cta || email}</span>
                  </a>
                </div>
              </div>
            </E3Reveal>
          </div>

          {/* Ask a Question Form + FAQs */}
          <div className="e3-booking-grid" id="question">
            <E3Reveal>
              <div className="e3-glass-stage">
                <div className="e3-glass-stage__bg" aria-hidden="true">
                  <SiteImage
                    image={peopleImages.consult}
                    slot={contactDoc.formBackdrop}
                    sizes="(max-width: 960px) 100vw, 50vw"
                    alt=""
                    loading="lazy"
                  />
                  <div className="e3-glass-stage__wash" />
                </div>

                <div className="e3-glass-card">
                  <header className="e3-glass-header">
                    <div className="e3-glass-emblem-wrap" aria-hidden="true">
                      <Emblem className="e3-glass-emblem" />
                    </div>
                    <p className="e3-glass-eyebrow">{contactDoc.formEyebrow || "Write to Us"}</p>
                    <h2 className="e3-glass-title" style={{ fontSize: "clamp(28px, 3vw, 36px)" }}>
                      {contactDoc.formTitle || contactPage.question.title}
                    </h2>
                    <p className="e3-glass-subtitle">
                      {contactDoc.formLeadPrefix || contactPage.question.lead[0]}
                      <button
                        type="button"
                        onClick={() => openBooking({ heading: "Book a Consultation" })}
                        style={{
                          background: "none",
                          border: 0,
                          padding: 0,
                          font: "inherit",
                          color: "var(--e3-clay)",
                          textDecoration: "underline",
                          fontWeight: 500,
                          cursor: "pointer",
                        }}
                      >
                        {contactDoc.formLeadLink || contactPage.question.lead[1]}
                      </button>
                      {contactDoc.formLeadSuffix ?? contactPage.question.lead[2]}
                    </p>
                  </header>

                  {status === "sent" ? (
                    <div className="e3-form-success">
                      <div className="e3-glass-success-icon" aria-hidden="true">
                        <Check size={22} />
                      </div>
                      <h3 className="e3-serif" style={{ fontSize: 28, margin: "0 0 14px" }}>
                        {contactDoc.formSentTitle || contactPage.question.sent}
                      </h3>
                      <button
                        type="button"
                        className="e3-btn e3-btn--outline e3-btn--sm"
                        onClick={startOver}
                      >
                        {contactDoc.formAgainLabel || contactPage.question.again}
                      </button>
                    </div>
                  ) : (
                    <form id={formId} className="e3-form e3-glass-form" onSubmit={submit} noValidate>
                      <div className="e3-form-row">
                        <label className="e3-field">
                          <span className="e3-field__label">{contactPage.question.fields.name}</span>
                          <span className="e3-input-wrap">
                            <User size={16} className="e3-input-icon" aria-hidden="true" />
                            <input
                              type="text"
                              className="e3-input e3-input--icon"
                              placeholder="Your full name"
                              autoComplete="name"
                              {...register("name")}
                            />
                          </span>
                          {errors.name ? (
                            <span className="e3-error">{errors.name.message}</span>
                          ) : null}
                        </label>

                        <label className="e3-field">
                          <span className="e3-field__label">{contactPage.question.fields.phone}</span>
                          <span className="e3-input-wrap">
                            <Phone size={16} className="e3-input-icon" aria-hidden="true" />
                            <input
                              type="tel"
                              className="e3-input e3-input--icon"
                              placeholder="+91"
                              autoComplete="tel"
                              {...register("phone")}
                            />
                          </span>
                          {errors.phone ? (
                            <span className="e3-error">{errors.phone.message}</span>
                          ) : null}
                        </label>
                      </div>

                      <label className="e3-field">
                        <span className="e3-field__label">{contactPage.question.fields.message}</span>
                        <span className="e3-input-wrap e3-input-wrap--textarea">
                          <MessageSquare size={16} className="e3-input-icon" aria-hidden="true" />
                          <textarea
                            className="e3-textarea e3-textarea--icon"
                            placeholder="Tell us what you'd like to ask..."
                            {...register("message")}
                          />
                        </span>
                        {errors.message ? (
                          <span className="e3-error">{errors.message.message}</span>
                        ) : null}
                      </label>

                      {status === "unconnected" || status === "failed" ? (
                        <div className="e3-form-error" role="alert">
                          We could not send your question right now. Please message us directly on{" "}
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
                            {email}
                          </a>
                          .
                        </div>
                      ) : null}

                      <button
                        type="submit"
                        className="e3-btn e3-btn--glass-cta"
                        disabled={sending}
                      >
                        <span>
                          {sending
                            ? contactPage.question.sending
                            : contactDoc.formSendLabel || contactPage.question.send}
                        </span>
                        <ArrowRight size={16} />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </E3Reveal>

            <E3Reveal delay={80}>
              <div>
                <div className="e3-eyebrow">{contactDoc.faqsEyebrow || "Guidance"}</div>
                <h2 className="e3-h2" style={{ marginBottom: 22 }}>
                  {contactDoc.faqsTitle || contactPage.faqs.title}
                </h2>

                <div className="e3-faq-list">
                  {faqs.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={`${idx}-${item.q}`} className="e3-faq-item">
                        <button
                          type="button"
                          className="e3-faq-q"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            size={18}
                            style={{
                              flexShrink: 0,
                              color: "var(--e3-clay)",
                              transform: isOpen ? "rotate(180deg)" : "none",
                              transition: "transform 220ms ease",
                            }}
                          />
                        </button>
                        {isOpen ? (
                          <div className="e3-faq-a">
                            {item.a.trim() ? (
                              item.a
                            ) : (
                              <span>
                                Details are confirmed directly with the lounge — call, message us
                                on{" "}
                                <a
                                  href={whatsAppHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ textDecoration: "underline" }}
                                >
                                  WhatsApp ({phoneDisplay})
                                </a>{" "}
                                or email{" "}
                                <a
                                  href={emailHref}
                                  style={{ textDecoration: "underline" }}
                                >
                                  {email}
                                </a>
                                .
                              </span>
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <p style={{ fontSize: 13.5, color: "var(--e3-muted)", marginTop: 22 }}>
                  {careNotice}
                </p>
              </div>
            </E3Reveal>
          </div>

          {/* Location Anchor */}
          <div id="locations" className="e3-location-card">
            <div className="e3-eyebrow" style={{ marginBottom: 6 }}>
              {contactDoc.locationEyebrow || "Locations"}
            </div>
            <h2 className="e3-serif" style={{ fontSize: 32, margin: "0 0 12px" }}>
              {contactDoc.locationTitle || footer.location || "Dwarka, New Delhi"}
            </h2>
            <div style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14.5, color: "var(--e3-muted)" }}>
              <MapPin size={16} style={{ color: "var(--e3-clay)", marginTop: 3, flexShrink: 0 }} />
              <span style={{ whiteSpace: "pre-line" }}>{address}</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 24px", marginTop: 14, fontSize: 14.5, color: "var(--e3-fg)" }}>
              <a href={phoneHref} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Phone size={15} style={{ color: "var(--e3-clay)", flexShrink: 0 }} />
                <span>{phoneDisplay}</span>
              </a>
              <a href={emailHref} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Mail size={15} style={{ color: "var(--e3-clay)", flexShrink: 0 }} />
                <span>{email}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function E3Contact() {
  return (
    <E3Layout title="Contact — NURÍON Beauty & Longevity Lounge">
      <E3ContactContent />
    </E3Layout>
  );
}
