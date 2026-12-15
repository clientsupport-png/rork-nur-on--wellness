import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { SiteImage, useContent } from "@/cms/public";
import { careNotice } from "@/content/brand";
import { categoryHref, type CategoryId } from "@/content/catalogue";
import { servicesPage } from "@/content/pages";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";
import { categoryCoverImage, categoryHeroBanner, e3Catalogue, e3ServiceHref } from "../data";
import { e3ServicePhoto } from "../e3ServiceMedia";

function E3ServicesContent() {
  const { openBooking } = useE3Booking();
  const servicesDoc = useContent("services-page");
  const categories = servicesDoc.categories.length > 0 ? servicesDoc.categories : [];
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>(
    (categories[0]?.id ?? e3Catalogue[0].id) as CategoryId,
  );

  const activeCmsArea = categories.find((a) => a.id === selectedCategory) ?? categories[0];
  const bundledActive = e3Catalogue.find((a) => a.id === (activeCmsArea?.id ?? selectedCategory)) ?? e3Catalogue[0];
  const activeCover = categoryCoverImage(bundledActive);
  const activeHeroBanner = categoryHeroBanner(bundledActive.id);

  return (
    <>
      <E3PageHeader
        eyebrow={servicesDoc.eyebrow || "NURÍON · Services"}
        title={activeCmsArea?.name || bundledActive.name}
        image={activeCover}
        slot={activeCmsArea?.cover}
        src={activeHeroBanner?.src}
        objectPosition={activeHeroBanner?.focus}
      >
        <div className="e3-filter-bar" role="tablist" aria-label="Filter services by category">
          {(categories.length > 0 ? categories : e3Catalogue).map((area) => (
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
          {(() => {
            const areaName = activeCmsArea?.name || bundledActive.name;
            const areaTagline = activeCmsArea?.tagline || bundledActive.tagline;
            const areaIntro = activeCmsArea?.intro || bundledActive.intro;
            const areaConsult = activeCmsArea?.consultation || bundledActive.consultation;
            const serviceList = activeCmsArea?.services.length ? activeCmsArea.services : bundledActive.services;

            return (
              <E3Reveal key={bundledActive.id}>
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
                        {serviceList.length} {serviceList.length === 1 ? "Service" : "Services"}
                      </div>
                      <h2 className="e3-h2" style={{ fontSize: "clamp(30px, 3.4vw, 42px)" }}>
                        {areaName}
                      </h2>
                      <p style={{ fontSize: 15.5, color: "var(--e3-fg)", fontWeight: 500, margin: "8px 0 6px" }}>
                        {areaTagline}
                      </p>
                      <p style={{ fontSize: 15, color: "var(--e3-muted)", margin: "0 0 18px" }}>
                        {areaIntro}
                      </p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                        <Link to={categoryHref(bundledActive.id)} className="e3-btn e3-btn--primary">
                          <span>Explore {areaName}</span>
                          <ArrowRight size={15} />
                        </Link>
                        <button
                          type="button"
                          className="e3-btn e3-btn--outline"
                          onClick={() =>
                            openBooking({
                              interest: bundledActive.door,
                              category: bundledActive.id,
                              heading: areaConsult,
                            })
                          }
                        >
                          <span>{areaConsult}</span>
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
                      <SiteImage
                        image={activeCover}
                        slot={
                          activeCmsArea?.cover ?? {
                            url: "",
                            alt: activeCover.shows,
                            focus: activeCover.focus ?? "50% 50%",
                            concept: activeCover.concept !== false,
                          }
                        }
                        sizes="(max-width: 768px) 100vw, 32vw"
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    </div>
                  </div>

                  <div className="e3-card-grid-3">
                    {serviceList.map((svc, idx) => {
                      const photo = e3ServicePhoto(svc.slug);
                      const cmsSlot = "image" in svc ? svc.image : undefined;
                      return (
                        <Link
                          key={svc.slug}
                          to={e3ServiceHref(bundledActive.id, svc.slug)}
                          className="e3-card"
                          style={{ height: "100%" }}
                        >
                          <div className="e3-card__media" style={{ aspectRatio: "16 / 9" }}>
                            <SiteImage
                              image={photo}
                              slot={
                                cmsSlot ?? {
                                  url: "",
                                  alt: photo.shows,
                                  focus: photo.focus ?? "50% 50%",
                                  concept: photo.concept !== false,
                                }
                              }
                              sizes="(max-width: 640px) 100vw, 33vw"
                              loading="lazy"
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
          })()}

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
                <div className="e3-eyebrow">{servicesDoc.bannerEyebrow || "Not sure where to start?"}</div>
                <h2 className="e3-h2" style={{ fontSize: "clamp(28px, 3vw, 38px)", marginTop: 6 }}>
                  {servicesDoc.bannerTitle || "Begin with a conversation."}
                </h2>
                <p style={{ fontSize: 15, color: "var(--e3-muted)", margin: "10px 0 0" }}>
                  {servicesDoc.footnote || servicesPage.footnote}
                </p>
              </div>
              <button
                type="button"
                className="e3-btn e3-btn--primary e3-btn--lg"
                onClick={() => openBooking({ heading: servicesDoc.bannerCta || "Book a Consultation" })}
              >
                <span>{servicesDoc.bannerCta || "Book a Consultation"}</span>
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
