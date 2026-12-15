import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { SiteImage, useContent } from "@/cms/public";
import { careNotice } from "@/content/brand";
import { categoryHref, serviceAnchorAliases } from "@/content/catalogue";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";
import { categoryCoverImage, categoryHeroBanner, e3Catalogue, e3ServiceHref } from "../data";
import { e3ServicePhoto } from "../e3ServiceMedia";
import { E3NotFound } from "./E3NotFound";

function E3ServiceCategoryContent() {
  const { category } = useParams();
  const { openBooking } = useE3Booking();
  const servicesDoc = useContent("services-page");
  const area = e3Catalogue.find((c) => c.id === category);

  if (!area) return <E3NotFound />;

  const cmsArea = servicesDoc.categories.find((c) => c.id === area.id);
  const areaName = cmsArea?.name || area.name;
  const areaConsultation = cmsArea?.consultation || area.consultation;
  const heroBanner = categoryHeroBanner(area.id);

  return (
    <>
      <E3PageHeader
        eyebrow={servicesDoc.eyebrow || "NURÍON · Services"}
        title={areaName}
        image={categoryCoverImage(area)}
        slot={cmsArea?.cover}
        src={heroBanner?.src}
        objectPosition={heroBanner?.focus}
      >
        <div className="e3-filter-bar" aria-label="Switch service category">
          {e3Catalogue.map((cat) => {
            const cmsCat = servicesDoc.categories.find((c) => c.id === cat.id);
            return (
              <Link
                key={cat.id}
                to={categoryHref(cat.id)}
                className={`e3-filter-pill${cat.id === area.id ? " is-active" : ""}`}
              >
                {cmsCat?.name || cat.name}
              </Link>
            );
          })}
        </div>
      </E3PageHeader>

      <section className="e3-section e3-grid-bg">
        <div className="e3-container">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
              marginBottom: 32,
            }}
          >
            <Link to="/services" className="e3-btn e3-btn--outline e3-btn--sm">
              <ArrowLeft size={14} />
              <span>All Services</span>
            </Link>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                className="e3-btn e3-btn--primary"
                onClick={() =>
                  openBooking({
                    interest: area.door,
                    category: area.id,
                    heading: areaConsultation,
                  })
                }
              >
                <span>{areaConsultation}</span>
                <ArrowRight size={15} />
              </button>
              <Link to="/contact#question" className="e3-btn e3-btn--outline">
                <span>Ask a Question</span>
              </Link>
            </div>
          </div>

          <div className="e3-card-grid-3">
            {area.services.map((svc, idx) => {
              const cmsSvc = cmsArea?.services.find((s) => s.slug === svc.slug);
              const title = cmsSvc?.title || svc.title;
              const tagline = cmsSvc?.tagline || svc.tagline;
              const intro = cmsSvc?.intro || svc.intro;
              const duration = cmsSvc?.duration || svc.duration;
              const photo = e3ServicePhoto(svc.slug);
              const aliases = serviceAnchorAliases(svc.slug);
              return (
                <E3Reveal key={svc.slug} delay={idx * 45}>
                  <Link
                    id={svc.slug}
                    to={e3ServiceHref(area.id, svc.slug)}
                    className="e3-card"
                    style={{ height: "100%", position: "relative" }}
                  >
                    {aliases.map((alias) => (
                      <span key={alias} id={alias} style={{ position: "absolute" }} aria-hidden="true" />
                    ))}
                    <div className="e3-card__media">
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
                        sizes="(max-width: 640px) 100vw, 33vw"
                        loading="lazy"
                      />
                      <span className="e3-card__badge">
                        <span className="e3-card__badge-dot" aria-hidden="true" />
                        <span>{duration || areaName}</span>
                      </span>
                    </div>

                    <div className="e3-card__body">
                      <h2 className="e3-card__title" style={{ fontSize: 26 }}>
                        {title}
                      </h2>
                      <p
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: "var(--e3-clay)",
                          margin: "6px 0 0",
                        }}
                      >
                        {tagline}
                      </p>
                      <p className="e3-card__text">{intro}</p>

                      {svc.sections.length > 0 ? (
                        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
                          {svc.sections.slice(0, 2).map((section) => (
                            <div key={section.heading}>
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  letterSpacing: "0.1em",
                                  textTransform: "uppercase",
                                  color: "var(--e3-clay)",
                                  marginBottom: 2,
                                }}
                              >
                                {section.heading}
                              </div>
                              <p style={{ fontSize: 13, lineHeight: 1.55, color: "var(--e3-muted)", margin: 0 }}>
                                {section.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <div className="e3-card__foot">
                        <span>Inquire about {title}</span>
                        <span className="e3-arrow-circle" aria-hidden="true">
                          <ArrowRight size={15} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </E3Reveal>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 44,
              padding: 24,
              borderRadius: 20,
              background: "var(--e3-surface)",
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

export function E3ServiceCategory() {
  const { category } = useParams();
  const area = e3Catalogue.find((c) => c.id === category);
  return (
    <E3Layout
      title={area ? `${area.name} — NURÍON Beauty & Longevity Lounge` : "Page Not Found — NURÍON"}
    >
      <E3ServiceCategoryContent />
    </E3Layout>
  );
}
