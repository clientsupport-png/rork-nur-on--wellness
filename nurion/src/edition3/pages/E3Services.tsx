import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { careNotice } from "@/content/brand";
import { categoryHref, type CategoryId } from "@/content/catalogue";
import { conceptSources } from "@/content/imagery";
import { servicesPage } from "@/content/pages";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";
import { categoryCoverImage, e3Catalogue, e3ServiceHref } from "../data";
import { e3ServicePhoto } from "../e3ServiceMedia";

function E3ServicesContent() {
  const { openBooking } = useE3Booking();
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(e3Catalogue[0].id);

  const activeArea = e3Catalogue.find((a) => a.id === selectedCategory) ?? e3Catalogue[0];
  const visibleAreas = [activeArea];

  return (
    <>
      <E3PageHeader
        eyebrow="NURÍON · Services"
        title={activeArea.name}
        image={categoryCoverImage(activeArea)}
      >
        <div className="e3-filter-bar" role="tablist" aria-label="Filter services by category">
          {e3Catalogue.map((area) => (
            <button
              key={area.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === area.id}
              className={`e3-filter-pill${selectedCategory === area.id ? " is-active" : ""}`}
              onClick={() => setSelectedCategory(area.id)}
            >
              {area.name}
            </button>
          ))}
        </div>
      </E3PageHeader>

      <section className="e3-section e3-grid-bg">
        <div className="e3-container" style={{ display: "flex", flexDirection: "column", gap: 64 }}>
          {visibleAreas.map((area) => {
            const cover = categoryCoverImage(area);
            const coverSrc = conceptSources(cover);
            return (
              <E3Reveal key={area.id}>
                <div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 0.65fr)",
                      gap: 28,
                      alignItems: "center",
                      marginBottom: 28,
                      padding: 28,
                      borderRadius: 22,
                      background: "var(--e3-surface)",
                      border: "1px solid var(--e3-border)",
                    }}
                    className="e3-cat-banner"
                  >
                    <div>
                      <div className="e3-eyebrow">
                        {area.services.length} {area.services.length === 1 ? "Service" : "Services"}
                      </div>
                      <h2 className="e3-h2" style={{ fontSize: "clamp(30px, 3.4vw, 42px)" }}>
                        {area.name}
                      </h2>
                      <p style={{ fontSize: 15.5, color: "var(--e3-fg)", fontWeight: 500, margin: "8px 0 6px" }}>
                        {area.tagline}
                      </p>
                      <p style={{ fontSize: 15, color: "var(--e3-muted)", margin: "0 0 18px" }}>
                        {area.intro}
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <Link to={categoryHref(area.id)} className="e3-btn e3-btn--primary">
                          <span>Explore {area.name}</span>
                          <ArrowRight size={15} />
                        </Link>
                        <button
                          type="button"
                          className="e3-btn e3-btn--outline"
                          onClick={() =>
                            openBooking({
                              interest: area.door,
                              category: area.id,
                              heading: area.consultation,
                            })
                          }
                        >
                          <span>{area.consultation}</span>
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        borderRadius: 18,
                        overflow: "hidden",
                        aspectRatio: "16 / 10",
                        background: "var(--e3-bg-warm)",
                      }}
                    >
                      <img
                        src={coverSrc.src}
                        srcSet={coverSrc.srcSet}
                        sizes="(max-width: 768px) 100vw, 32vw"
                        alt={coverSrc.alt}
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          objectPosition: cover.focus ?? "50% 50%",
                        }}
                      />
                    </div>
                  </div>

                  <div className="e3-card-grid-3">
                    {area.services.map((svc, idx) => {
                      const photo = e3ServicePhoto(svc.slug);
                      const img = conceptSources(photo);
                      return (
                        <Link
                          key={svc.slug}
                          to={e3ServiceHref(area.id, svc.slug)}
                          className="e3-card"
                          style={{ height: "100%" }}
                        >
                          <div className="e3-card__media" style={{ aspectRatio: "16 / 9" }}>
                            <img
                              src={img.src}
                              srcSet={img.srcSet}
                              sizes="(max-width: 640px) 100vw, 33vw"
                              alt={img.alt}
                              loading="lazy"
                              style={photo.focus ? { objectPosition: photo.focus } : undefined}
                            />
                            <span className="e3-card__badge">
                              <span>{String(idx + 1).padStart(2, "0")}</span>
                            </span>
                          </div>
                          <div className="e3-card__body">
                            <h3 className="e3-card__title" style={{ fontSize: 24 }}>
                              {svc.title}
                            </h3>
                            <p className="e3-card__text">{svc.intro}</p>
                            {svc.duration ? (
                              <div className="e3-card__chips">
                                <span className="e3-chip">
                                  <Check size={12} style={{ color: "var(--e3-clay)" }} />
                                  <span>{svc.duration}</span>
                                </span>
                              </div>
                            ) : null}
                            <div className="e3-card__foot">
                              <span>Inquire about {svc.title}</span>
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
              </E3Reveal>
            );
          })}

          {/* Consultation Banner & Footnote */}
          <E3Reveal>
            <div
              style={{
                padding: "clamp(24px, 4vw, 36px)",
                borderRadius: 22,
                background: "var(--e3-surface)",
                border: "1px solid var(--e3-border)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 20,
              }}
            >
              <div style={{ maxWidth: 600 }}>
                <div className="e3-eyebrow">Not sure where to start?</div>
                <h2 className="e3-h2" style={{ fontSize: "clamp(28px, 3vw, 38px)", marginTop: 6 }}>
                  Begin with a conversation.
                </h2>
                <p style={{ fontSize: 15, color: "var(--e3-muted)", margin: "10px 0 0" }}>
                  {servicesPage.footnote}
                </p>
              </div>
              <button
                type="button"
                className="e3-btn e3-btn--primary e3-btn--lg"
                onClick={() => openBooking({ heading: "Book a Consultation" })}
              >
                <span>Book a Consultation</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </E3Reveal>

          <div
            style={{
              padding: 24,
              borderRadius: 20,
              background: "var(--e3-bg-warm)",
              border: "1px solid var(--e3-border)",
              fontSize: 13.5,
              color: "var(--e3-muted)",
              textAlign: "center",
            }}
          >
            {careNotice}
          </div>
        </div>
      </section>
    </>
  );
}

export function E3Services() {
  return (
    <E3Layout title="Services — NURÍON Beauty & Longevity Lounge">
      <E3ServicesContent />
    </E3Layout>
  );
}
