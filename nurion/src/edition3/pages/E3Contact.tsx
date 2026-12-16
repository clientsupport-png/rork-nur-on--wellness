import { ArrowRight, ArrowUpRight, Check, Clock, Mail, MapPin, Minus, Phone, Plus } from "lucide-react";
import { useState } from "react";

import { useContent } from "@/cms/public";
import { useConsultation } from "@/components/consultation/useConsultation";
import { loungeDetails } from "@/content/brand";
import { contactPage } from "@/content/visit";
import { scroller } from "@/scroll/scroller";

import { GOOGLE_MAP_EMBED, GOOGLE_MAP_LINK, toReadableAddress } from "../components/E2LocationMap";
import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";

import "../styles/e3-contact.css";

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
  const phoneDisplay = footer.phoneDisplay || loungeDetails.phoneDisplay;
  const phoneHref = footer.contact[0]?.href || loungeDetails.phoneHref;
  const whatsAppHref = footer.contact[1]?.href || loungeDetails.whatsAppHref;
  const email = footer.email || loungeDetails.email;
  const emailHref = footer.contact[2]?.href || (email ? `mailto:${email}` : loungeDetails.emailHref);
  const addressLines = toReadableAddress(footer.visit[0]?.value || "No. 58, Second Floor\nSector 12-B, Dwarka, New Delhi")
    .split(/\s*\n+\s*/)
    .filter(Boolean);
  const faqs =
    contactDoc.faqs.length > 0
      ? contactDoc.faqs
      : contactPage.faqs.items.map((item) => ({ q: item.q, a: item.a ?? "" }));

  const book = () => openBooking({ heading: "Book a consultation" });
  const toQuestion = () => scroller.scrollTo("#question");

  return (
    <div className="ct">
      <E3PageHeader
        eyebrow={contactDoc.eyebrow || contactPage.label}
        title={contactDoc.title || contactPage.title}
        src="/images/contact-hero-ripple.jpg"
        objectPosition="50% 42%"
      />

      <section className="ct-band">
        <div className="ct-wrap">
          <p className="ct-lead">{contactPage.lead}</p>

          {/* Two ways in */}
          <div className="ct-doors">
            <E3Reveal className="ct-door-wrap">
              <div className="ct-door ct-door--dark">
                <span className="ct-door__label">Fastest</span>
                <div className="ct-door__foot">
                  <div>
                    <h2 className="ct-door__title">
                      Book a <em>consultation.</em>
                    </h2>
                    <p className="ct-door__line">Pick a time in under a minute.</p>
                  </div>
                  <button type="button" className="ct-pill ct-pill--yellow" onClick={book}>
                    <span>Book now</span>
                    <span className="ct-pill__dot" aria-hidden="true">
                      <ArrowRight size={15} strokeWidth={1.7} />
                    </span>
                  </button>
                </div>
              </div>
            </E3Reveal>

            <E3Reveal delay={70} className="ct-door-wrap">
              <div className="ct-door ct-door--light">
                <span className="ct-door__label">Message</span>
                <div className="ct-door__foot">
                  <div>
                    <h2 className="ct-door__title">
                      Ask a <em>question.</em>
                    </h2>
                    <p className="ct-door__line">Questions about a treatment, or rescheduling.</p>
                  </div>
                  <button type="button" className="ct-pill ct-pill--sand" onClick={toQuestion}>
                    <span>Write to us</span>
                    <span className="ct-pill__dot" aria-hidden="true">
                      <ArrowRight size={15} strokeWidth={1.7} />
                    </span>
                  </button>
                </div>
              </div>
            </E3Reveal>
          </div>

          {/* Question form beside the live map */}
          <div className="ct-ask" id="question">
            <E3Reveal className="ct-ask__form-wrap">
              <div className="ct-card ct-form-card">
                <h2 className="ct-h2">
                  How can <em>we help?</em>
                </h2>
                <p className="ct-form-card__lead">
                  Ask us about a treatment or send a general question. For bookings, use{" "}
                  <button type="button" className="ct-inline-link" onClick={book}>
                    Book a consultation
                  </button>
                  .
                </p>

                {status === "sent" ? (
                  <div className="ct-sent">
                    <span className="ct-sent__icon" aria-hidden="true">
                      <Check size={20} />
                    </span>
                    <p className="ct-sent__title">{contactDoc.formSentTitle || contactPage.question.sent}</p>
                    <button type="button" className="ct-pill ct-pill--sand" onClick={startOver}>
                      <span>{contactDoc.formAgainLabel || contactPage.question.again}</span>
                    </button>
                  </div>
                ) : (
                  <form id={formId} className="ct-form" onSubmit={submit} noValidate>
                    <div className="ct-form__row">
                      <label className="ct-field">
                        <span className="ct-field__label">{contactPage.question.fields.name}</span>
                        <input
                          type="text"
                          className="ct-input"
                          placeholder="Your full name"
                          autoComplete="name"
                          {...register("name")}
                        />
                        {errors.name ? <span className="ct-error">{errors.name.message}</span> : null}
                      </label>

                      <label className="ct-field">
                        <span className="ct-field__label">{contactPage.question.fields.phone}</span>
                        <input
                          type="tel"
                          className="ct-input"
                          placeholder="+91"
                          autoComplete="tel"
                          {...register("phone")}
                        />
                        {errors.phone ? <span className="ct-error">{errors.phone.message}</span> : null}
                      </label>
                    </div>

                    <label className="ct-field">
                      <span className="ct-field__label">{contactPage.question.fields.message}</span>
                      <textarea
                        className="ct-input ct-input--area"
                        placeholder="Tell us what you would like to ask"
                        {...register("message")}
                      />
                      {errors.message ? <span className="ct-error">{errors.message.message}</span> : null}
                    </label>

                    {status === "unconnected" || status === "failed" ? (
                      <div className="ct-form-error" role="alert">
                        We could not send your question right now. Please message us on{" "}
                        <a href={whatsAppHref} target="_blank" rel="noreferrer">
                          WhatsApp ({phoneDisplay})
                        </a>{" "}
                        or email <a href={emailHref}>{email}</a>.
                      </div>
                    ) : null}

                    <button type="submit" className="ct-pill ct-pill--brown" disabled={sending}>
                      <span>{sending ? contactPage.question.sending : contactPage.question.send}</span>
                      <span className="ct-pill__dot" aria-hidden="true">
                        <ArrowRight size={15} strokeWidth={1.7} />
                      </span>
                    </button>
                  </form>
                )}
              </div>
            </E3Reveal>

            <E3Reveal delay={80} className="ct-ask__map-wrap">
              <div className="ct-card ct-map">
                <iframe
                  className="ct-map__frame"
                  title="Google Maps of Nurion Beauty and Longevity Lounge in Sector 12B, Dwarka, New Delhi"
                  src={GOOGLE_MAP_EMBED}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
                <span className="ct-map__chip">Sector 12-B, Dwarka</span>
                <a href={GOOGLE_MAP_LINK} target="_blank" rel="noopener noreferrer" className="ct-map__open">
                  <span>{footer.mapCta || "Open in Maps"}</span>
                  <span className="ct-pill__dot" aria-hidden="true">
                    <ArrowUpRight size={16} strokeWidth={1.6} />
                  </span>
                </a>
              </div>
            </E3Reveal>
          </div>

          {/* Practical details */}
          <E3Reveal>
            <div className="ct-facts">
              <div className="ct-fact">
                <span className="ct-fact__icon" aria-hidden="true">
                  <MapPin size={16} strokeWidth={1.5} />
                </span>
                <h3 className="ct-fact__title">Visit the lounge</h3>
                <a href={GOOGLE_MAP_LINK} target="_blank" rel="noopener noreferrer" className="ct-fact__value">
                  {addressLines[0]}
                </a>
              </div>
              <div className="ct-fact">
                <span className="ct-fact__icon" aria-hidden="true">
                  <Phone size={16} strokeWidth={1.5} />
                </span>
                <h3 className="ct-fact__title">Call and WhatsApp</h3>
                <a href={phoneHref} className="ct-fact__value">
                  {phoneDisplay}
                </a>
              </div>
              <div className="ct-fact">
                <span className="ct-fact__icon" aria-hidden="true">
                  <Clock size={16} strokeWidth={1.5} />
                </span>
                <h3 className="ct-fact__title">Opening hours</h3>
                <span className="ct-fact__value">{loungeDetails.hours}</span>
              </div>
              <div className="ct-fact">
                <span className="ct-fact__icon" aria-hidden="true">
                  <Mail size={16} strokeWidth={1.5} />
                </span>
                <h3 className="ct-fact__title">Write to us</h3>
                <a href={emailHref} className="ct-fact__value">
                  {email}
                </a>
              </div>
            </div>
            <p className="ct-facts__line">
              <span>{addressLines.slice(1).join(", ") || "Sector 12-B, Dwarka, New Delhi"}</span>
              <a href={whatsAppHref} target="_blank" rel="noreferrer">
                Message on WhatsApp
              </a>
            </p>
          </E3Reveal>

          {/* Common questions */}
          <div className="ct-faqs">
            <E3Reveal>
              <div className="ct-faqs__intro">
                <span className="ct-chip">Questions</span>
                <h2 className="ct-h2 ct-h2--stack">
                  Common <em>questions.</em>
                </h2>
                <p className="ct-faqs__lead">
                  If yours isn’t here, send it with the form above and the lounge will reply.
                </p>
              </div>
            </E3Reveal>

            <E3Reveal delay={80}>
              <div className="ct-faq-list">
                {faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={`${idx}-${item.q}`} className="ct-faq">
                      <button
                        type="button"
                        className="ct-faq__q"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                      >
                        <span>{item.q}</span>
                        <span className="ct-faq__toggle" aria-hidden="true">
                          {isOpen ? <Minus size={13} /> : <Plus size={13} />}
                        </span>
                      </button>
                      {isOpen ? (
                        <p className="ct-faq__a">
                          {item.a.trim() ? (
                            item.a
                          ) : (
                            <>
                              Details are confirmed directly with the lounge. Message us on{" "}
                              <a href={whatsAppHref} target="_blank" rel="noreferrer">
                                WhatsApp ({phoneDisplay})
                              </a>{" "}
                              or email <a href={emailHref}>{email}</a>.
                            </>
                          )}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </E3Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}

export function E3Contact() {
  return (
    <E3Layout title="Contact — Nurion Beauty & Longevity Lounge">
      <E3ContactContent />
    </E3Layout>
  );
}
