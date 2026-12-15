import { ArrowRight, CheckCircle2, Clock, Mail, Phone } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useContent } from "@/cms/public";
import { useConsultation } from "@/components/consultation/useConsultation";
import { loungeDetails } from "@/content/brand";
import { bookPage } from "@/content/visit";
import { CONTACT_FORM_ID, contactInterest } from "@/lib/contactLink";

import { E3MembershipModal } from "../components/E3MembershipModal";
import { e3Catalogue } from "../data";
import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";
import { useWordBuildInView, Words } from "../motion/words";

interface E3BelongContactSectionProps {
  onOpenBooking?: () => void;
}

const MAPS_QUERY = "Sector 12B, Dwarka, New Delhi";
const MAPS_EMBED_URL = `https://maps.google.com/maps?q=${encodeURIComponent(MAPS_QUERY)}&t=m&z=16&ie=UTF8&iwloc=B&output=embed`;
const MAPS_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent("No. 58, Second Floor, Sector 12B, Dwarka, New Delhi")}`;

/**
 * Edition 3 closing editorial section directly after Inside Nurion:
 * 1) Dual promo cards ("BELONG TO Nurion" membership + "THE Nurion JOURNAL")
 * 2) "BEGIN WITH A CONVERSATION — Contact us." form + custom Sector 12B Dwarka map
 * 3) Three-column concierge strip (Call/WhatsApp, Opening hours, Write to us)
 */
export function E3BelongContactSection(_props: E3BelongContactSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [membershipOpen, setMembershipOpen] = useState(false);
  useSectionScrollProgress(sectionRef, { enterOffset: 0.08, enterSpan: 0.84 });
  // Heading: the same word-by-word build as the hero, once a quarter of it is in view.
  const titleRef = useRef<HTMLHeadingElement>(null);
  useWordBuildInView(titleRef, 0.25);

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
      aria-labelledby="bcontact-title"
    >
      <div className="e3-bcontact__wrap">
        {/* Top Row: Belong to Nurion + The Nurion Journal */}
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
              onClick={() => setMembershipOpen(true)}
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
              <h2 ref={titleRef} id="bcontact-title" className="e3-bcontact__title" aria-label="Contact us.">
                <span aria-hidden="true">
                  <Words text="Contact" />{" "}
                  <em className="e3-bcontact__title-accent">
                    <Words text="us." />
                  </em>
                </span>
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

            {/* Right Card: Interactive Google Map of Sector 12B, Dwarka */}
            <div className="e3-bcontact__map-card" aria-label="Nurion location map — Sector 12B, Dwarka">
              <iframe
                className="e3-bcontact__map-iframe"
                src={MAPS_EMBED_URL}
                title="Nurion — No. 58, Second Floor, Sector 12B, Dwarka, New Delhi"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />

              <span className="e3-bcontact__map-badge">Sector 12B, Dwarka</span>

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
              <p className="e3-bcontact__info-val">Daily, by appointment</p>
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

      <E3MembershipModal open={membershipOpen} onClose={() => setMembershipOpen(false)} />
    </section>
  );
}
