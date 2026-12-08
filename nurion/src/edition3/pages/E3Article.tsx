import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { journalMedia, journalPage, journalPost, journalPosts } from "@/content/journal";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3NotFound } from "./E3NotFound";

function E3ArticleContent() {
  const { slug } = useParams();
  const { openBooking } = useE3Booking();
  const post = journalPost(slug);

  if (!post) return <E3NotFound />;

  const media = journalMedia(post.image);
  const related = journalPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <>
      <E3PageHeader
        eyebrow={post.topic}
        title={post.title}
        image={post.image}
      >
        <div style={{ marginTop: 22 }}>
          <Link to="/blogs" className="e3-btn e3-btn--outline e3-btn--sm">
            <ArrowLeft size={14} />
            <span>The NURÍON Journal</span>
          </Link>
        </div>
      </E3PageHeader>

      <section className="e3-section e3-grid-bg">
        <div className="e3-container e3-container--narrow">
          <div
            style={{
              borderRadius: 24,
              overflow: "hidden",
              border: "1px solid var(--e3-border)",
              marginBottom: 36,
              maxHeight: 480,
            }}
          >
            <img
              src={media.src}
              srcSet={media.srcSet}
              sizes="(max-width: 960px) 100vw, 900px"
              alt={media.alt}
              style={{ width: "100%", height: "100%", maxHeight: 480, objectFit: "cover", display: "block", ...media.style }}
            />
          </div>

          <article
            style={{
              background: "var(--e3-surface)",
              border: "1px solid var(--e3-border)",
              borderRadius: 24,
              padding: "36px clamp(20px, 4vw, 48px)",
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            {post.body.map((block, idx) => {
              if (block.kind === "h") {
                return (
                  <h2
                    key={idx}
                    className="e3-serif"
                    style={{ fontSize: 30, fontWeight: 400, margin: "12px 0 0", color: "var(--e3-fg)" }}
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.kind === "aside") {
                return (
                  <div
                    key={idx}
                    style={{
                      padding: 22,
                      borderRadius: 20,
                      background: "var(--e3-bg-warm)",
                      border: "1px solid var(--e3-border-strong)",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 14,
                    }}
                  >
                    <div>
                      {block.label ? (
                        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--e3-clay)" }}>
                          {block.label}
                        </div>
                      ) : null}
                      <div style={{ fontSize: 15, color: "var(--e3-body)", marginTop: 4 }}>{block.text}</div>
                    </div>
                    <button
                      type="button"
                      className="e3-btn e3-btn--primary e3-btn--sm"
                      onClick={() => openBooking({ interest: "pause" })}
                    >
                      <span>{block.cta ?? "Book a consultation"}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                );
              }
              if (block.kind === "note") {
                return (
                  <div
                    key={idx}
                    style={{
                      padding: "14px 18px",
                      borderLeft: "3px solid var(--e3-clay)",
                      background: "var(--e3-bg-warm)",
                      borderRadius: "0 14px 14px 0",
                      fontSize: 13.5,
                      color: "var(--e3-muted)",
                    }}
                  >
                    {block.text}
                  </div>
                );
              }
              return (
                <p key={idx} style={{ fontSize: 16.5, lineHeight: 1.8, color: "var(--e3-body)", margin: 0 }}>
                  {block.text}
                </p>
              );
            })}

            <p style={{ fontSize: 12.5, color: "var(--e3-subtle)", marginTop: 12, paddingTop: 18, borderTop: "1px solid var(--e3-border)" }}>
              {journalPage.editorial}
              {post.clinicianDraft ? ` ${journalPage.draft}` : ""}
            </p>
          </article>

          {/* More Articles */}
          <div style={{ marginTop: 56 }}>
            <div className="e3-eyebrow" style={{ marginBottom: 6 }}>
              Continue Reading
            </div>
            <h2 className="e3-h2" style={{ marginBottom: 24 }}>
              More from The NURÍON Journal
            </h2>
            <div className="e3-card-grid-3">
              {related.map((item) => {
                const m = journalMedia(item.image);
                return (
                  <Link key={item.slug} to={`/blogs/${item.slug}`} className="e3-card">
                    <div className="e3-card__media">
                      <img src={m.src} srcSet={m.srcSet} sizes="33vw" alt={m.alt} loading="lazy" style={m.style} />
                    </div>
                    <div className="e3-card__body">
                      <span className="e3-card__pill-inline">{item.topic}</span>
                      <h3 className="e3-card__title" style={{ fontSize: 22 }}>
                        {item.title}
                      </h3>
                      <div className="e3-card__foot">
                        <span>Read</span>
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
        </div>
      </section>
    </>
  );
}

export function E3Article() {
  const { slug } = useParams();
  const post = journalPost(slug);
  return (
    <E3Layout title={post ? `${post.title} — The NURÍON Journal` : "Page Not Found — NURÍON"}>
      <E3ArticleContent />
    </E3Layout>
  );
}
