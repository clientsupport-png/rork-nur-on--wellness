import { ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

import { SiteImage } from "@/cms/public";
import type { MediaSlot } from "@/cms/registry";
import { serviceAnchorAliases, type CategoryId } from "@/content/catalogue";
import { scroller } from "@/scroll/scroller";

import { e3ServicePhoto } from "../e3ServiceMedia";
import { getServiceCategoryLayout } from "../serviceCategoryLayouts";
import { useE3Booking } from "./E3Layout";
import { E3Reveal } from "./E3Reveal";

interface CmsServiceSlotLookup {
  slug: string;
  image?: MediaSlot;
}

interface E3ServiceCategoryBodyProps {
  categoryId: CategoryId;
  cmsServices?: readonly CmsServiceSlotLookup[];
}

export function E3ServiceCategoryBody({ categoryId, cmsServices }: E3ServiceCategoryBodyProps) {
  const { openBooking } = useE3Booking();
  const layout = getServiceCategoryLayout(categoryId);
  const { hash } = useLocation();

  // A link to a service lands on its card here: bring the card into view and mark it for a moment.
  useEffect(() => {
    if (hash.length < 2) return undefined;
    let id = "";
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return undefined;
    }
    let card: HTMLElement | null = null;
    // Wait for the cards' images and reveal to settle so the jump lands where the card ends up.
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      card = target?.closest<HTMLElement>(".e3-svc-card") ?? null;
      if (card === null) return;
      scroller.scrollTo(card);
      card.classList.add("is-linked");
    }, 450);
    return () => {
      window.clearTimeout(timer);
      card?.classList.remove("is-linked");
    };
  }, [hash, layout.categoryId]);

  const slotBySlug = new Map<string, MediaSlot>();
  if (cmsServices) {
    for (const entry of cmsServices) {
      if (entry.image) slotBySlug.set(entry.slug, entry.image);
    }
  }

  return (
    <div key={layout.categoryId} className="e3-svc-editorial">
      {/* 1. Numbered Editorial Service Card Groups */}
      <section className="e3-svc-groups-band">
        <div className="e3-container">
          {layout.groups.map((group, groupIdx) => {
            const gridClass =
              group.columns === 4
                ? "e3-svc-grid e3-svc-grid--4"
                : "e3-svc-grid e3-svc-grid--3";

            return (
              <div
                key={group.number}
                className={`e3-svc-group${groupIdx === 0 ? " is-first" : ""}`}
              >
                <E3Reveal>
                  <div className="e3-svc-group__head">
                    <h2 className="e3-svc-group__title">
                      <span className="e3-svc-group__num">{group.number}</span>
                      <span>
                        {group.headingLead}{" "}
                        <em className="e3-svc-italic-clay">{group.headingItalic}</em>
                      </span>
                    </h2>
                    <p className="e3-svc-group__sub">{group.subtitle}</p>
                  </div>
                </E3Reveal>

                <div className={gridClass}>
                  {group.cards.map((card, cardIdx) => {
                    const photo = e3ServicePhoto(card.slug);
                    const cmsSlot = slotBySlug.get(card.slug);
                    const aliases = serviceAnchorAliases(card.slug);
                    const enquire = () =>
                      openBooking({
                        interest: layout.door,
                        category: layout.categoryId,
                        service: card.slug,
                        heading: card.title,
                      });
                    const foot = (
                      <button type="button" className="e3-svc-card__foot" onClick={enquire}>
                        <span className="e3-svc-card__more">Enquire</span>
                        <span className="e3-svc-card__arrow" aria-hidden="true">
                          <ArrowRight size={14} strokeWidth={1.85} />
                        </span>
                      </button>
                    );

                    if (card.variant === "text") {
                      return (
                        <E3Reveal
                          key={card.slug}
                          delay={cardIdx * 55}
                          className="e3-svc-card-wrap"
                        >
                          <article id={card.slug} className="e3-svc-card e3-svc-card--text">
                            {aliases.map((alias) => (
                              <span
                                key={alias}
                                id={alias}
                                className="e3-svc-anchor"
                                aria-hidden="true"
                              />
                            ))}

                            <span className="e3-svc-card__pill e3-svc-card__pill--upper">
                              {card.badge}
                            </span>

                            <div className="e3-svc-card__text-main">
                              <h3 className="e3-svc-card__title">{card.title}</h3>
                              <p className="e3-svc-card__desc">{card.description}</p>
                            </div>

                            {foot}
                          </article>
                        </E3Reveal>
                      );
                    }

                    return (
                      <E3Reveal
                        key={card.slug}
                        delay={cardIdx * 55}
                        className="e3-svc-card-wrap"
                      >
                        <article id={card.slug} className="e3-svc-card">
                          {aliases.map((alias) => (
                            <span
                              key={alias}
                              id={alias}
                              className="e3-svc-anchor"
                              aria-hidden="true"
                            />
                          ))}

                          <div className="e3-svc-card__media">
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
                              sizes={
                                group.columns === 4
                                  ? "(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 25vw"
                                  : "(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 33vw"
                              }
                              loading="lazy"
                            />
                            <span className="e3-svc-card__pill">{card.badge}</span>
                          </div>

                          <div className="e3-svc-card__body">
                            <h3 className="e3-svc-card__title">{card.title}</h3>
                            <p className="e3-svc-card__desc">{card.description}</p>
                            {foot}
                          </div>
                        </article>
                      </E3Reveal>
                    );
                  })}

                  {group.callout ? (
                    <E3Reveal delay={90} className="e3-svc-callout-wrap">
                      <div className="e3-svc-callout">
                        <span className="e3-svc-callout__eyebrow">
                          {group.callout.eyebrow}
                        </span>
                        <h3 className="e3-svc-callout__title">
                          {group.callout.headingLead}{" "}
                          <em className="e3-svc-italic-gold">
                            {group.callout.headingItalic}
                          </em>
                        </h3>
                        <p className="e3-svc-callout__body">{group.callout.body}</p>
                        <button
                          type="button"
                          className="e3-svc-pill-btn e3-svc-pill-btn--gold"
                          onClick={() =>
                            openBooking({
                              interest: layout.door,
                              category: layout.categoryId,
                              heading: group.callout!.ctaLabel,
                            })
                          }
                        >
                          <span>{group.callout.ctaLabel}</span>
                          <span className="e3-svc-pill-btn__circle" aria-hidden="true">
                            <ArrowRight size={14} strokeWidth={1.85} />
                          </span>
                        </button>
                      </div>
                    </E3Reveal>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Before any treatment / Before any procedure */}
      <section className="e3-svc-before-band">
        <div className="e3-container">
          <E3Reveal>
            <div className="e3-svc-before">
              <div className="e3-svc-before__eyebrow">{layout.before.eyebrow}</div>
              <h2 className="e3-svc-before__title">
                {layout.before.headingLead}{" "}
                <em className="e3-svc-italic-gold">{layout.before.headingItalic}</em>
              </h2>

              <div className="e3-svc-before__timeline">
                <span className="e3-svc-before__rail" aria-hidden="true" />
                {layout.before.steps.map((step) => (
                  <div key={step.number} className="e3-svc-before__step">
                    <span className="e3-svc-before__dot" aria-hidden="true" />
                    <div className="e3-svc-before__num">{step.number}</div>
                    <h3 className="e3-svc-before__step-title">{step.title}</h3>
                    <p className="e3-svc-before__step-desc">{step.description}</p>
                  </div>
                ))}
              </div>

              <p className="e3-svc-before__disclaimer">{layout.before.disclaimer}</p>
            </div>
          </E3Reveal>
        </div>
      </section>

      {/* 3. Start with a conversation */}
      <section className="e3-svc-conv-band">
        <div className="e3-container">
          <E3Reveal>
            <div className="e3-svc-conv">
              <h2 className="e3-svc-conv__title">
                Start with <em className="e3-svc-italic-clay">a conversation.</em>
              </h2>
              <p className="e3-svc-conv__sub">{layout.conversation.subtitle}</p>
              <div className="e3-svc-conv__actions">
                <button
                  type="button"
                  className="e3-svc-pill-btn e3-svc-pill-btn--dark"
                  onClick={() =>
                    openBooking({
                      interest: layout.door,
                      category: layout.categoryId,
                      heading: layout.conversation.ctaLabel,
                    })
                  }
                >
                  <span>{layout.conversation.ctaLabel}</span>
                  <span className="e3-svc-pill-btn__circle" aria-hidden="true">
                    <ArrowRight size={14} strokeWidth={1.85} />
                  </span>
                </button>
                <Link to="/contact#question" className="e3-svc-pill-btn e3-svc-pill-btn--cream">
                  <span>Ask a question</span>
                  <span className="e3-svc-pill-btn__circle" aria-hidden="true">
                    <ArrowRight size={14} strokeWidth={1.85} />
                  </span>
                </Link>
              </div>
            </div>
          </E3Reveal>
        </div>
      </section>
    </div>
  );
}
