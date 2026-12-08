import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { SiteImage, useContent } from "@/cms/public";
import { careNotice } from "@/content/brand";
import { categoryHref } from "@/content/catalogue";
import { hourImages } from "@/content/imagery";
import { servicesPage } from "@/content/pages";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";
import { CONCERN_GROUPS, e3ServiceHref } from "../data";

function E3ConcernsContent() {
  const { openBooking } = useE3Booking();
  const concernsDoc = useContent("concerns-page");
  const servicesDoc = useContent("services-page");
  const [activeGroup, setActiveGroup] = useState<string>("all");

  const groups = concernsDoc.groups.length > 0 ? concernsDoc.groups : [];
  const visibleGroups =
    activeGroup === "all"
      ? groups
      : groups.filter((g) => g.id === activeGroup);

  return (
    <>
      <E3PageHeader
        eyebrow={concernsDoc.eyebrow || "Start With What You Notice"}
        title={
          concernsDoc.title === "Explore By Concern" ? (
            <>
              Explore By <em>Concern</em>
            </>
          ) : (
            concernsDoc.title || "Explore By Concern"
          )
        }
        image={hourImages.experience}
        slot={concernsDoc.heroImage}
      >
        <div className="e3-filter-bar" role="tablist" aria-label="Filter concerns">
          <button
            type="button"
            className={`e3-filter-pill${activeGroup === "all" ? " is-active" : ""}`}
            onClick={() => setActiveGroup("all")}
          >
            {concernsDoc.allLabel || "All Concerns"}
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`e3-filter-pill${activeGroup === g.id ? " is-active" : ""}`}
              onClick={() => setActiveGroup(g.id)}
            >
              {g.eyebrow}
            </button>
          ))}
        </div>
      </E3PageHeader>

      <section className="e3-section e3-grid-bg">
        <div className="e3-container" style={{ display: "flex", flexDirection: "column", gap: 60 }}>
          {visibleGroups.map((group, groupIdx) => {
            const bundledGroup = CONCERN_GROUPS.find((b) => b.id === group.id) ?? CONCERN_GROUPS[groupIdx];
            return (
              <div key={group.id}>
                <E3Reveal>
                  <div className="e3-section-head">
                    <div>
                      <div className="e3-eyebrow">{group.eyebrow}</div>
                      <h2 className="e3-h2">{group.title}</h2>
                      <p className="e3-lead">{group.subtitle}</p>
                    </div>
                  </div>
                </E3Reveal>

                <div className="e3-card-grid-3">
                  {group.concerns.map((concern, idx) => {
                    const bundledConcern = bundledGroup?.concerns[idx] ?? CONCERN_GROUPS[0].concerns[0];
                    const dest = concern.slug
                      ? e3ServiceHref(concern.categoryId, concern.slug)
                      : categoryHref(concern.categoryId);
                    return (
                      <E3Reveal key={`${idx}-${concern.title}`} delay={idx * 55}>
                        <Link to={dest} className="e3-card" style={{ height: "100%" }}>
                          <div className="e3-card__media" style={{ aspectRatio: "16 / 10" }}>
                            <SiteImage
                              image={bundledConcern.image}
                              slot={concern.image}
                              sizes="(max-width: 640px) 100vw, 33vw"
                              loading="lazy"
                            />
                          </div>
                          <div className="e3-card__body">
                            <h3 className="e3-card__title" style={{ fontSize: 25 }}>
                              {concern.title}
                            </h3>
                            <p className="e3-card__text">{concern.detail}</p>
                            <div className="e3-card__foot">
                              <span>{concernsDoc.cardCta || "Explore starting point"}</span>
                              <span className="e3-arrow-circle" aria-hidden="true">
                                <ArrowRight size={14} />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </E3Reveal>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div
            style={{
              padding: 32,
              borderRadius: 22,
              background: "var(--e3-surface)",
              border: "1px solid var(--e3-border)",
              textAlign: "center",
            }}
          >
            <div className="e3-eyebrow" style={{ marginBottom: 6 }}>
              {concernsDoc.footerEyebrow || "Not sure where to start?"}
            </div>
            <h3 className="e3-serif" style={{ fontSize: 32, margin: "0 0 10px" }}>
              {concernsDoc.footerTitle || "Begin with a conversation."}
            </h3>
            <p style={{ fontSize: 15, color: "var(--e3-muted)", maxWidth: 560, margin: "0 auto 20px" }}>
              {servicesDoc.footnote || servicesPage.footnote} {careNotice}
            </p>
            <button
              type="button"
              className="e3-btn e3-btn--primary e3-btn--lg"
              onClick={() => openBooking({ heading: concernsDoc.footerCta || "Book a Consultation" })}
            >
              <span>{concernsDoc.footerCta || "Book a Consultation"}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export function E3Concerns() {
  return (
    <E3Layout title="Services — NURÍON Beauty & Longevity Lounge">
      <E3ConcernsContent />
    </E3Layout>
  );
}
