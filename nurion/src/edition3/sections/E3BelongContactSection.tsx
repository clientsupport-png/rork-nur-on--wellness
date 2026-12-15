import { ArrowRight, CheckCircle2, Clock, Mail, Phone } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";

import { useContent } from "@/cms/public";
import { useConsultation } from "@/components/consultation/useConsultation";
import { loungeDetails } from "@/content/brand";
import { bookPage } from "@/content/visit";
import { CONTACT_FORM_ID, contactInterest } from "@/lib/contactLink";

import { e3Catalogue } from "../data";
import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";

interface E3BelongContactSectionProps {
  onOpenBooking: () => void;
}

const MAPS_DIRECTIONS_URL =
  "https://www.google.com/maps/search/?api=1&query=Sector+12B+Dwarka+New+Delhi";

/**
 * Edition 3 closing editorial section directly after Inside NURION:
 * 1) Dual promo cards ("BELONG TO NURION" membership + "THE NURION JOURNAL")
 * 2) "BEGIN WITH A CONVERSATION — Contact us." form + custom Sector 12B Dwarka map
 * 3) Three-column concierge strip (Call/WhatsApp, Opening hours, Write to us)
 */
export function E3BelongContactSection({ onOpenBooking }: E3BelongContactSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionScrollProgress(sectionRef, { enterOffset: 0.08, enterSpan: 0.84 });

  const footer = useContent("footer");
  const servicesDoc = useContent("services-page");
  const categories = servicesDoc.categories.length > 0 ? servicesDoc.categories : e3Catalogue;

  const phoneHref = footer.contact[0]?.href || loungeDetails.phoneHref;
  const whatsAppHref = footer.contact[1]?.href || loungeDetails.whatsAppHref;
  const emailHref =
    footer.contact[2]?.href ||
    (footer.email ? `mailto:${footer.email}` : loungeDetails.emailHref);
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
  const selectedServices: Array<{ slug: string; label: string }> = selectedCategory
    ? "services" in selectedCategory && Array.isArray(selectedCategory.services)
      ? selectedCategory.services.map((svc) => ({ slug: svc.slug, label: svc.title }))
      : "items" in selectedCategory && Array.isArray(selectedCategory.items)
        ? selectedCategory.items.map((item) => ({ slug: item.slug, label: item.name }))
        : []
    : [];
  const sending = status === "sending";

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="e3-bcontact is-opaque"
      data-scene="daylight"
      aria-labelledby="bcontact-title"
    >
      <div className="e3-bcontact__wrap">
        {/* Top Row: Belong to NURION + The NURION Journal */}
        <div className="e3-bcontact__promos">
          <article className="e3-bcontact__promo e3-bcontact__promo--dark">
            <div className="e3-bcontact__promo-body">
              <span className="e3-bcontact__promo-pill e3-bcontact__promo-pill--dark">
                Belong to Nurion
              </span>
              <h2 className="e3-bcontact__promo-title">
                Join once.{" "}
                <em className="e3-bcontact__promo-accent e3-bcontact__promo-accent--gold">
                  Save on every visit.
                </em>
              </h2>
              <p className="e3-bcontact__promo-copy">
                A neighbourhood lounge you return to every month, the way you return to a trusted
                doctor or a favourite café.
              </p>
            </div>

            <button
              type="button"
              className="e3-bcontact__pill-btn e3-bcontact__pill-btn--gold"
              onClick={onOpenBooking}
            >
              <span>Become a member</span>
              <span className="e3-bcontact__pill-circle e3-bcontact__pill-circle--dark" aria-hidden="true">
                <ArrowRight size={14} strokeWidth={2} />
              </span>
            </button>
          </article>

          <article className="e3-bcontact__promo e3-bcontact__promo--light">
            <div className="e3-bcontact__promo-body">
              <span className="e3-bcontact__promo-pill e3-bcontact__promo-pill--light">
                The Nurion Journal
              </span>
              <h2 className="e3-bcontact__promo-title">
                Plain answers,{" "}
                <em className="e3-bcontact__promo-accent e3-bcontact__promo-accent--clay">
                  before you visit.
                </em>
              </h2>
              <p className="e3-bcontact__promo-copy">
                Short guides on skin, movement and recovery, and what to ask at your first visit.
              </p>
            </div>

            <Link
              to="/blogs"
              className="e3-bcontact__pill-btn e3-bcontact__pill-btn--white"
            >
              <span>Read the journal</span>
              <span className="e3-bcontact__pill-circle e3-bcontact__pill-circle--dark" aria-hidden="true">
                <ArrowRight size={14} strokeWidth={2} />
              </span>
            </Link>
          </article>
        </div>

        {/* Lower Block: Begin with a conversation — Contact us. */}
        <div id={CONTACT_FORM_ID} className="e3-bcontact__block" tabIndex={-1}>
          <header className="e3-bcontact__head">
            <div className="e3-bcontact__head-left">
              <span className="e3-bcontact__eyebrow-pill">Begin with a conversation</span>
              <h2 id="bcontact-title" className="e3-bcontact__title">
                Contact <em className="e3-bcontact__title-accent">us.</em>
              </h2>
            </div>

            <p className="e3-bcontact__aside">
              Tell us what you would like to feel better about. Our concierge will confirm on
              WhatsApp.
            </p>
          </header>

          {/* Split Form Card + Illustrated Sector 12B Dwarka Map */}
          <div className="e3-bcontact__grid">
            <div className="e3-bcontact__form-card">
              {status === "sent" ? (
                <div className="e3-bcontact__sent" role="status" aria-live="polite">
                  <span className="e3-bcontact__sent-icon" aria-hidden="true">
                    <CheckCircle2 size={28} strokeWidth={1.75} />
                  </span>
                  <h3 className="e3-bcontact__sent-title">We have your note.</h3>
                  <p className="e3-bcontact__sent-copy">
                    Our Dwarka concierge will message you on WhatsApp shortly to confirm your
                    consultation time.
                  </p>
                  <button
                    type="button"
                    className="e3-bcontact__pill-btn e3-bcontact__pill-btn--dark"
                    onClick={startOver}
                  >
                    <span>Send another message</span>
                    <span className="e3-bcontact__pill-circle e3-bcontact__pill-circle--gold" aria-hidden="true">
                      <ArrowRight size={14} strokeWidth={2} />
                    </span>
                  </button>
                </div>
              ) : (
                <form className="e3-bcontact__form" onSubmit={submit} noValidate>
                  <div className="e3-bcontact__row">
                    <div className="e3-bcontact__field">
                      <label className="e3-bcontact__label" htmlFor={`${formId}-name`}>
                        Name
                      </label>
                      <input
                        id={`${formId}-name`}
                        type="text"
                        className="e3-bcontact__input"
                        placeholder="Your full name"
                        autoComplete="name"
                        {...register("name")}
                      />
                      {errors.name ? (
                        <span className="e3-bcontact__error">{errors.name.message}</span>
                      ) : null}
                    </div>

                    <div className="e3-bcontact__field">
                      <label className="e3-bcontact__label" htmlFor={`${formId}-phone`}>
                        WhatsApp number
                      </label>
                      <input
                        id={`${formId}-phone`}
                        type="tel"
                        className="e3-bcontact__input"
                        placeholder="+91"
                        autoComplete="tel"
                        {...register("phone")}
                      />
                      {errors.phone ? (
                        <span className="e3-bcontact__error">{errors.phone.message}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="e3-bcontact__row">
                    <div className="e3-bcontact__field">
                      <label className="e3-bcontact__label" htmlFor={`${formId}-email`}>
                        Email (optional)
                      </label>
                      <input
                        id={`${formId}-email`}
                        type="email"
                        className="e3-bcontact__input"
                        placeholder="you@example.com"
                        autoComplete="email"
                        {...register("email")}
                      />
                      {errors.email ? (
                        <span className="e3-bcontact__error">{errors.email.message}</span>
                      ) : null}
                    </div>

                    <div className="e3-bcontact__field">
                      <label className="e3-bcontact__label" htmlFor={`${formId}-category`}>
                        What would you like help with?
                      </label>
                      <select
                        id={`${formId}-category`}
                        className="e3-bcontact__select"
                        {...register("category", {
                          onChange: () => setValue("service", ""),
                        })}
                      >
                        <option value="">Not sure yet</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="e3-bcontact__row">
                    <div className="e3-bcontact__field">
                      <label className="e3-bcontact__label" htmlFor={`${formId}-service`}>
                        Service (optional)
                      </label>
                      <select
                        id={`${formId}-service`}
                        className="e3-bcontact__select"
                        disabled={!selectedCategory}
                        {...register("service")}
                      >
                        <option value="">
                          {selectedCategory
                            ? `Any in ${selectedCategory.name}`
                            : "Choose a category first"}
                        </option>
                        {selectedServices.map((svc) => (
                          <option key={svc.slug} value={svc.slug}>
                            {svc.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="e3-bcontact__field">
                      <label className="e3-bcontact__label" htmlFor={`${formId}-time`}>
                        Preferred time
                      </label>
                      <select id={`${formId}-time`} className="e3-bcontact__select" {...register("time")}>
                        {bookPage.time.options.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="e3-bcontact__field">
                    <label className="e3-bcontact__label" htmlFor={`${formId}-message`}>
                      Message or goals (optional)
                    </label>
                    <textarea
                      id={`${formId}-message`}
                      rows={3}
                      className="e3-bcontact__textarea"
                      placeholder="Anything else we should know?"
                      {...register("message")}
                    />
                  </div>

                  <div className="e3-bcontact__submit-row">
                    <button
                      type="submit"
                      disabled={sending}
                      className="e3-bcontact__pill-btn e3-bcontact__pill-btn--dark"
                    >
                      <span>{sending ? "Sending…" : "Book a consultation"}</span>
                      <span
                        className="e3-bcontact__pill-circle e3-bcontact__pill-circle--gold"
                        aria-hidden="true"
                      >
                        <ArrowRight size={14} strokeWidth={2} />
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right Card: Stylized Editorial Map of Sector 12B, Dwarka */}
            <div className="e3-bcontact__map-card" aria-label="NURION location map — Sector 12B, Dwarka">
              <svg
                className="e3-bcontact__map-svg"
                viewBox="0 0 420 500"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <rect width="420" height="500" fill="#ece6de" />

                {/* Soft Sage Park Areas */}
                <ellipse cx="52" cy="86" rx="48" ry="38" fill="#d4dcc8" />
                <ellipse cx="294" cy="312" rx="68" ry="52" fill="#d4dcc8" />
                <ellipse cx="78" cy="462" rx="54" ry="42" fill="#d8dfcc" />

                {/* Architectural Building Footprints */}
                <rect x="26" y="138" width="42" height="28" rx="4" fill="#e1d9cf" />
                <rect x="196" y="102" width="52" height="32" rx="4" fill="#e1d9cf" />
                <rect x="336" y="146" width="56" height="40" rx="4" fill="#e1d9cf" />
                <rect x="28" y="246" width="44" height="34" rx="4" fill="#e1d9cf" />
                <rect x="108" y="344" width="48" height="44" rx="4" fill="#dfd7cc" />
                <rect x="220" y="394" width="54" height="34" rx="4" fill="#e1d9cf" />
                <rect x="366" y="422" width="42" height="30" rx="4" fill="#e1d9cf" />

                {/* Clean White Street Grid */}
                <g stroke="#ffffff" strokeWidth="7" strokeLinecap="round">
                  <path d="M -20 42 Q 190 22 440 48" />
                  <path d="M -20 124 Q 180 112 440 132" />
                  <path d="M -20 224 Q 200 206 440 232" />
                  <path d="M -20 338 Q 210 348 440 318" />
                  <path d="M -20 434 Q 190 424 440 448" />
                </g>
                <g stroke="#ffffff" strokeWidth="7.5" strokeLinecap="round">
                  <path d="M 78 -10 Q 94 230 68 510" />
                  <path d="M 186 -10 Q 198 220 180 510" />
                  <path d="M 304 -10 Q 320 240 334 510" />
                </g>
                <g stroke="#f8f5f0" strokeWidth="4" strokeLinecap="round">
                  <path d="M 244 40 L 240 340" />
                  <path d="M 134 120 L 130 432" />
                </g>
              </svg>

              <span className="e3-bcontact__map-badge">Sector 12B, Dwarka</span>

              <div className="e3-bcontact__map-pin-wrap">
                <span className="e3-bcontact__map-label">Nurion</span>
                <span className="e3-bcontact__map-pin" aria-hidden="true">
                  <span className="e3-bcontact__map-pin-dot" />
                </span>
              </div>

              <a
                href={MAPS_DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="e3-bcontact__pill-btn e3-bcontact__pill-btn--white e3-bcontact__map-cta"
              >
                <span>Get directions</span>
                <span className="e3-bcontact__pill-circle e3-bcontact__pill-circle--dark" aria-hidden="true">
                  <ArrowRight size={14} strokeWidth={2} />
                </span>
              </a>
            </div>
          </div>

          {/* Bottom 3-Column Concierge Strip */}
          <div className="e3-bcontact__info-row">
            <div className="e3-bcontact__info-item">
              <span className="e3-bcontact__info-icon" aria-hidden="true">
                <Phone size={16} strokeWidth={1.7} />
              </span>
              <h3 className="e3-bcontact__info-title">Call and WhatsApp</h3>
              <a href={phoneHref} className="e3-bcontact__info-val">
                {phoneDisplay}
              </a>
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="e3-bcontact__info-link"
              >
                Message on WhatsApp
              </a>
            </div>

            <div className="e3-bcontact__info-item">
              <span className="e3-bcontact__info-icon" aria-hidden="true">
                <Clock size={16} strokeWidth={1.7} />
              </span>
              <h3 className="e3-bcontact__info-title">Opening hours</h3>
              <p className="e3-bcontact__info-val">To be confirmed</p>
            </div>

            <div className="e3-bcontact__info-item">
              <span className="e3-bcontact__info-icon" aria-hidden="true">
                <Mail size={16} strokeWidth={1.7} />
              </span>
              <h3 className="e3-bcontact__info-title">Write to us</h3>
              <a href={emailHref} className="e3-bcontact__info-val">
                {emailDisplay}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
