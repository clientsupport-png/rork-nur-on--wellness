import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { SiteImage, useContent } from "@/cms/public";
import { journalBlocksToText } from "@/cms/registry";
import { journalPage, journalPost, type JournalBlock } from "@/content/journal";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { e3JournalHeroImage } from "../e3ServiceMedia";
import { E3NotFound } from "./E3NotFound";

function parseBodyText(text: string): JournalBlock[] {
  return text
    .split(/\n\s*\n+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk): JournalBlock => {
      if (chunk.startsWith("## ")) return { kind: "h", text: chunk.slice(3).trim() };
      if (chunk.startsWith("> ")) return { kind: "note", text: chunk.slice(2).trim() };
      return { kind: "p", text: chunk };
    });
}

function E3ArticleContent() {
  const { slug } = useParams();
  const { openBooking } = useE3Booking();
  const journalDoc = useContent("journal-page");
  const cmsPost = journalDoc.posts.find((p) => p.slug === slug);
  const bundled = journalPost(slug);

  if (!cmsPost && !bundled) return <E3NotFound />;

  const title = cmsPost?.title || bundled?.title || "";
  const topic = cmsPost?.topic || bundled?.topic || "";
  const fallbackImage = bundled?.image ?? e3JournalHeroImage;
  const heroSlot = cmsPost?.image ?? {
    url: "",
    alt: fallbackImage.shows,
    focus: fallbackImage.focus ?? "50% 50%",
    concept: fallbackImage.concept !== false,
  };
  const bundledPlain = bundled ? journalBlocksToText(bundled.body).trim() : "";
  const blocks: readonly JournalBlock[] =
    bundled && (!cmsPost || cmsPost.bodyText.trim() === bundledPlain)
      ? bundled.body
      : parseBodyText(cmsPost?.bodyText ?? "");

  const related = journalDoc.posts.filter((p) => p.slug !== (cmsPost?.slug ?? bundled?.slug)).slice(0, 3);

  return (
    <>
      <E3PageHeader
        eyebrow={topic}
        title={title}
        image={fallbackImage}
        slot={heroSlot}
      >
        <div style={{ marginTop: 22 }}>
          <Link to="/blogs" className="e3-btn e3-btn--outline e3-btn--sm">
            <ArrowLeft size={14} />
            <span>{journalDoc.title || "The NURÍON Journal"}</span>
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
            <SiteImage
              image={fallbackImage}
              slot={heroSlot}
              sizes="(max-width: 960px) 100vw, 900px"
              style={{ width: "100%", height: "100%", maxHeight: 480, objectFit: "cover", display: "block" }}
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
            {blocks.map((block, idx) => {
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
              {journalDoc.editorialNote || journalPage.editorial}
              {bundled?.clinicianDraft ? ` ${journalDoc.draftNote || journalPage.draft}` : ""}
            </p>
          </article>

          {/* More Articles */}
          {related.length > 0 ? (
            <div style={{ marginTop: 56 }}>
              <div className="e3-eyebrow" style={{ marginBottom: 6 }}>
                {journalDoc.moreEyebrow || "Continue Reading"}
              </div>
              <h2 className="e3-h2" style={{ marginBottom: 24 }}>
                {journalDoc.moreTitle || "More from The NURÍON Journal"}
              </h2>
              <div className="e3-card-grid-3">
                {related.map((item) => {
                  const itemFallback = journalPost(item.slug)?.image ?? e3JournalHeroImage;
                  return (
                    <Link key={item.slug} to={`/blogs/${item.slug}`} className="e3-card">
                      <div className="e3-card__media">
                        <SiteImage image={itemFallback} slot={item.image} sizes="33vw" loading="lazy" />
                      </div>
                      <div className="e3-card__body">
                        <span className="e3-card__pill-inline">{item.topic}</span>
                        <h3 className="e3-card__title" style={{ fontSize: 22 }}>
                          {item.title}
                        </h3>
                        <div className="e3-card__foot">
                          <span>{journalDoc.cardCta || "Read"}</span>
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

export function E3Article() {
  const { slug } = useParams();
  const journalDoc = useContent("journal-page");
  const cmsPost = journalDoc.posts.find((p) => p.slug === slug);
  const bundled = journalPost(slug);
  const title = cmsPost?.title || bundled?.title;
  return (
    <E3Layout title={title ? `${title} — The NURÍON Journal` : "Page Not Found — NURÍON"}>
      <E3ArticleContent />
    </E3Layout>
  );
}
