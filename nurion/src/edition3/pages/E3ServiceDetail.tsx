import { ArrowLeft, ArrowRight, Check, ChevronDown, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import { SiteImage, useContent } from "@/cms/public";
import { careNotice, loungeDetails } from "@/content/brand";
import { categoryHref } from "@/content/catalogue";
import { servicePage } from "@/content/visit";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";
import { e3ServiceHref, findServiceEntry } from "../data";
import { e3ServicePhoto } from "../e3ServiceMedia";
import { E3NotFound } from "./E3NotFound";

function E3ServiceDetailContent() {
  const { slug } = useParams();
  const { openBooking } = useE3Booking();
  const servicesDoc = useContent("services-page");
  const footer = useContent("footer");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const entry = findServiceEntry(slug);
  if (!entry) return <E3NotFound />;

  const { area, item, rich, override } = entry;
  const cmsArea = servicesDoc.categories.find((c) => c.id === area.id);
  const cmsSvc = cmsArea?.services.find((s) => s.slug === item.slug);
  const areaName = cmsArea?.name || area.name;
  const areaConsultation = cmsArea?.consultation || area.consultation;
  const title = cmsSvc?.title || item.title;
  const intro = cmsSvc?.intro || item.intro;
  const duration = cmsSvc?.duration || item.duration;
  const whatsAppHref = footer.contact[1]?.href || loungeDetails.whatsAppHref;
  const photo = e3ServicePhoto(item.slug);
  const siblings = area.services.filter((s) => s.slug !== item.slug).slice(0, 3);
  const careNoteText = override?.careNote ?? (rich?.clinicianLed ? servicePage.clinician : careNotice);
  const suitabilityHeading = override?.suitabilityHeading ?? servicePage.chosen;
  const beforeYouBookHeading = override?.beforeYouBookHeading ?? servicePage.talk;

  return (
    <>
      <E3PageHeader
        eyebrow={`NURÍON · ${areaName}${duration ? ` · ${duration}` : ""}`}
        title={title}
        image={photo}
        slot={cmsSvc?.image}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, marginTop: 24 }}>
          <Link to={categoryHref(area.id)} className="e3-btn e3-btn--outline">
            <ArrowLeft size={14} />
            <span>All Services</span>
          </Link>
          <button
            type="button"
            className="e3-btn e3-btn--primary"
            onClick={() =>
              openBooking({
                interest: area.door,
                category: area.id,
                service: item.slug,
                heading: `Inquire about ${title}`,
              })
            }
          >
            <span>Inquire about {title}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </E3PageHeader>

      <section className="e3-section e3-grid-bg">
        <div className="e3-container">
          <div className="e3-lounge-split" style={{ alignItems: "start" }}>
            <E3Reveal>
              <div
                style={{
                  borderRadius: 24,
                  overflow: "hidden",
                  border: "1px solid var(--e3-border)",
                  boxShadow: "0 20px 44px rgba(59, 36, 20, 0.09)",
                  aspectRatio: "4 / 5",
                  maxHeight: 540,
                }}
              >
                <SiteImage
                  image={photo}
                  slot={
                    cmsSvc?.image ?? {
                      url: "",
                      alt: photo.shows,
                      focus: photo.focus ?? "50% 50%",
                      concept: photo.concept !== false,
                    }
                  }
                  sizes="(max-width: 960px) 100vw, 48vw"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              </div>
            </E3Reveal>

            <E3Reveal delay={80}>
              <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div className="e3-trust-pills" style={{ margin: 0 }}>
                  {servicePage.trust.map((t) => (
                    <span key={t} className="e3-trust-pill">
                      <Check size={12} />
                      <span>{t}</span>
                    </span>
                  ))}
                  {rich?.clinicianLed ? (
                    <span className="e3-trust-pill">
                      <ShieldCheck size={12} />
                      <span>Clinician-Led</span>
                    </span>
                  ) : null}
                </div>

                {override?.introLead ? (
                  <p
                    className="e3-serif"
                    style={{
                      fontSize: "clamp(24px, 2.3vw, 30px)",
                      lineHeight: 1.24,
                      color: "var(--e3-ink)",
                      margin: 0,
                    }}
                  >
                    {override.introLead}
                  </p>
                ) : null}

                <p style={{ fontSize: 16.5, lineHeight: 1.75, color: "var(--e3-body)", margin: 0 }}>
                  {intro}
                </p>

                {override?.sections
                  ? override.sections.map((sec) => (
                      <div
                        key={sec.heading}
                        style={{
                          padding: 22,
                          borderRadius: 18,
                          background: "var(--e3-surface)",
                          border: "1px solid var(--e3-border)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <h2 className="e3-serif" style={{ fontSize: 25, margin: 0 }}>
                          {sec.heading}
                        </h2>
                        {sec.paragraphs?.map((para) => (
                          <p
                            key={para.text}
                            style={{
                              fontSize: 14.5,
                              lineHeight: 1.72,
                              color: para.italic ? "var(--e3-ink)" : "var(--e3-muted)",
                              fontStyle: para.italic ? "italic" : "normal",
                              margin: 0,
                            }}
                          >
                            {para.text}
                          </p>
                        ))}
                        {sec.bullets?.length ? (
                          <ul
                            style={{
                              margin: "2px 0 0",
                              paddingLeft: 18,
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                              color: "var(--e3-body)",
                              fontSize: 14.5,
                              lineHeight: 1.65,
                            }}
                          >
                            {sec.bullets.map((bullet) => (
                              <li key={bullet}>{bullet}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ))
                  : item.sections.map((sec) => (
                      <div
                        key={sec.heading}
                        style={{
                          padding: 22,
                          borderRadius: 18,
                          background: "var(--e3-surface)",
                          border: "1px solid var(--e3-border)",
                        }}
                      >
                        <h2 className="e3-serif" style={{ fontSize: 25, margin: "0 0 8px" }}>
                          {sec.heading}
                        </h2>
                        <p style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--e3-muted)", margin: 0 }}>
                          {sec.text}
                        </p>
                      </div>
                    ))}

                {rich?.quick?.length ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {rich.quick.map((q) => (
                      <span key={q} className="e3-chip">
                        <Check size={12} style={{ color: "var(--e3-clay)" }} />
                        <span>{q}</span>
                      </span>
                    ))}
                  </div>
                ) : null}

                <div
                  style={{
                    padding: 20,
                    borderRadius: 18,
                    background: "var(--e3-bg-warm)",
                    border: "1px solid var(--e3-border-strong)",
                    fontSize: 13.5,
                    color: "var(--e3-body)",
                  }}
                >
                  {careNoteText}
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                  <button
                    type="button"
                    className="e3-btn e3-btn--primary e3-btn--lg"
                    onClick={() =>
                      openBooking({
                        interest: area.door,
                        category: area.id,
                        service: item.slug,
                        heading: `Inquire about ${title}`,
                      })
                    }
                  >
                    <span>{areaConsultation}</span>
                    <ArrowRight size={15} />
                  </button>
                  <Link to="/contact#question" className="e3-btn e3-btn--outline e3-btn--lg">
                    <span>Ask a Question</span>
                  </Link>
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noreferrer"
                    className="e3-btn e3-btn--outline e3-btn--lg"
                  >
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </E3Reveal>
          </div>

          {/* Rich Structured Details (Visit Steps, Chosen By, Talk To Us First, FAQs) */}
          {rich ? (
            <div style={{ marginTop: 64, display: "flex", flexDirection: "column", gap: 48 }}>
              {rich.steps.length ? (
                <E3Reveal>
                  <div>
                    <div className="e3-eyebrow">What To Expect</div>
                    <h2 className="e3-h2">{servicePage.steps}</h2>
                    <div className="e3-card-grid-4" style={{ marginTop: 26 }}>
                      {rich.steps.map((st, idx) => (
                        <div key={st.title} className="e3-value-card">
                          <span className="e3-card__pill-inline">Step 0{idx + 1}</span>
                          <h3 className="e3-card__title" style={{ fontSize: 23, marginTop: 6 }}>
                            {st.title}
                          </h3>
                          <p style={{ fontSize: 13.8, color: "var(--e3-muted)", marginTop: 8 }}>
                            {st.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </E3Reveal>
              ) : null}

              <E3Reveal>
                <div className="e3-card-grid-2">
                  {rich.chosen.length ? (
                    <div className="e3-location-card">
                      <div className="e3-eyebrow">Suitability</div>
                      <h3 className="e3-serif" style={{ fontSize: 28, margin: "10px 0 16px" }}>
                        {suitabilityHeading}
                      </h3>
                      <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 9, color: "var(--e3-body)", fontSize: 14.5 }}>
                        {rich.chosen.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {rich.talk.length ? (
                    <div className="e3-location-card" style={{ background: "var(--e3-bg-warm)" }}>
                      <div className="e3-eyebrow">Before You Book</div>
                      <h3 className="e3-serif" style={{ fontSize: 28, margin: "10px 0 16px" }}>
                        {beforeYouBookHeading}
                      </h3>
                      <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 9, color: "var(--e3-body)", fontSize: 14.5 }}>
                        {rich.talk.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </E3Reveal>

              {rich.faqs.length ? (
                <E3Reveal>
                  <div>
                    <div className="e3-eyebrow">Questions</div>
                    <h2 className="e3-h2">Common Questions</h2>
                    <div className="e3-faq-list" style={{ marginTop: 22 }}>
                      {rich.faqs
                        .filter((f) => Boolean(f.a))
                        .map((faq, idx) => {
                          const isOpen = openFaq === idx;
                          return (
                            <div key={faq.q} className="e3-faq-item">
                              <button
                                type="button"
                                className="e3-faq-q"
                                aria-expanded={isOpen}
                                onClick={() => setOpenFaq(isOpen ? null : idx)}
                              >
                                <span>{faq.q}</span>
                                <ChevronDown
                                  size={18}
                                  style={{
                                    transform: isOpen ? "rotate(180deg)" : "none",
                                    transition: "transform 200ms ease",
                                    flexShrink: 0,
                                  }}
                                />
                              </button>
                              {isOpen && faq.a ? <div className="e3-faq-a">{faq.a}</div> : null}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </E3Reveal>
              ) : null}
            </div>
          ) : null}

          {/* Sibling Services in Category */}
          {siblings.length ? (
            <div style={{ marginTop: 64 }}>
              <div className="e3-section-head">
                <div>
                  <div className="e3-eyebrow">Continue Reading</div>
                  <h2 className="e3-h2">
                    More in {areaName}
                  </h2>
                </div>
                <Link to={categoryHref(area.id)} className="e3-btn e3-btn--outline">
                  <span>Explore {areaName}</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
              <div className="e3-card-grid-3">
                {siblings.map((sib) => {
                  const cmsSib = cmsArea?.services.find((s) => s.slug === sib.slug);
                  const sibTitle = cmsSib?.title || sib.title;
                  const sibIntro = cmsSib?.intro || sib.intro;
                  const p = e3ServicePhoto(sib.slug);
                  return (
                    <Link
                      key={sib.slug}
                      to={e3ServiceHref(area.id, sib.slug)}
                      className="e3-card"
                    >
                      <div className="e3-card__media" style={{ aspectRatio: "16 / 9" }}>
                        <SiteImage
                          image={p}
                          slot={
                            cmsSib?.image ?? {
                              url: "",
                              alt: p.shows,
                              focus: p.focus ?? "50% 50%",
                              concept: p.concept !== false,
                            }
                          }
                          sizes="(max-width: 640px) 100vw, 33vw"
                          loading="lazy"
                        />
                      </div>
                      <div className="e3-card__body">
                        <h3 className="e3-card__title" style={{ fontSize: 24 }}>
                          {sibTitle}
                        </h3>
                        <p className="e3-card__text">{sibIntro}</p>
                        <div className="e3-card__foot">
                          <span>Inquire about {sibTitle}</span>
                          <span className="e3-arrow-circle" aria-hidden="true">
                            <ArrowRight size={14} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}

export function E3ServiceDetail() {
  const { slug } = useParams();
  const entry = findServiceEntry(slug);
  return (
    <E3Layout
      title={
        entry
          ? `${entry.item.title} — NURÍON Beauty & Longevity Lounge`
          : "Page Not Found — NURÍON"
      }
    >
      <E3ServiceDetailContent />
    </E3Layout>
  );
}
