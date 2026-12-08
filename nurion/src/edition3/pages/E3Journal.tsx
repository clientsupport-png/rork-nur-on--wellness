import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import { journalMedia, journalPage, journalPosts } from "@/content/journal";

import { E3Layout } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";
import { e3JournalHeroImage } from "../e3ServiceMedia";

function E3JournalContent() {
  const [featured, ...rest] = journalPosts;

  return (
    <>
      <E3PageHeader
        eyebrow="Editorial Guides"
        title={journalPage.title}
        image={e3JournalHeroImage}
      />

      <section className="e3-section e3-grid-bg">
        <div className="e3-container" style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          {/* Featured Split Card */}
          {featured ? (
            <E3Reveal>
              <Link
                to={`/blogs/${featured.slug}`}
                className="e3-card"
                style={{ overflow: "hidden" }}
              >
                <div className="e3-lounge-split" style={{ gap: 0 }}>
                  <div style={{ height: "100%", minHeight: 320, overflow: "hidden" }}>
                    {(() => {
                      const media = journalMedia(featured.image);
                      return (
                        <img
                          src={media.src}
                          srcSet={media.srcSet}
                          sizes="(max-width: 960px) 100vw, 52vw"
                          alt={media.alt}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                            ...media.style,
                          }}
                        />
                      );
                    })()}
                  </div>

                  <div style={{ padding: "36px 34px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <span className="e3-card__pill-inline">{featured.topic}</span>
                    <h2 className="e3-h2" style={{ fontSize: "clamp(30px, 3.4vw, 44px)", marginTop: 4 }}>
                      {featured.title}
                    </h2>
                    <p style={{ fontSize: 15.5, lineHeight: 1.7, color: "var(--e3-muted)", marginTop: 14 }}>
                      {featured.dek}
                    </p>
                    <div className="e3-card__foot" style={{ marginTop: 26 }}>
                      <span>Read Article</span>
                      <span className="e3-arrow-circle" aria-hidden="true">
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </E3Reveal>
          ) : null}

          {/* Remaining Articles Grid */}
          {rest.length ? (
            <div className="e3-card-grid-3">
              {rest.map((post, idx) => {
                const media = journalMedia(post.image);
                return (
                  <E3Reveal key={post.slug} delay={idx * 55}>
                    <Link to={`/blogs/${post.slug}`} className="e3-card" style={{ height: "100%" }}>
                      <div className="e3-card__media">
                        <img
                          src={media.src}
                          srcSet={media.srcSet}
                          sizes="(max-width: 640px) 100vw, 33vw"
                          alt={media.alt}
                          loading="lazy"
                          style={media.style}
                        />
                        <span className="e3-card__badge">
                          <span className="e3-card__badge-dot" aria-hidden="true" />
                          <span>{post.topic}</span>
                        </span>
                      </div>
                      <div className="e3-card__body">
                        <h3 className="e3-card__title">{post.title}</h3>
                        <p className="e3-card__text">{post.dek}</p>
                        <div className="e3-card__foot">
                          <span>Read</span>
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
          ) : null}

          <p style={{ textAlign: "center", fontSize: 12.5, color: "var(--e3-subtle)", margin: 0 }}>
            {journalPage.editorial}
          </p>
        </div>
      </section>
    </>
  );
}

export function E3Journal() {
  return (
    <E3Layout title="The NURÍON Journal — Guides on Skin, Recovery & Movement">
      <E3JournalContent />
    </E3Layout>
  );
}
