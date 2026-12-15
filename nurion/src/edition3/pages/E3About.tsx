import { ArrowUpRight, X } from "lucide-react";
import { Fragment, useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { SiteImage, useContent } from "@/cms/public";
import type { MediaSlot } from "@/cms/registry";
import { Button } from "@/components/Button";
import { Kanji } from "@/components/Kanji";
import { Emblem } from "@/components/Logo";
import { careNotice, doors, loungeDetails } from "@/content/brand";
import {
  aboutImage,
  environmentImages,
  founderImages,
  peopleImages,
  type ConceptImage,
} from "@/content/imagery";
import { philosophyPage as philosophy, teamPage as team } from "@/content/pages";
import { localSlot } from "@/content/visit";
import { page } from "@/scroll/page";
import { goToHash } from "@/scroll/scroller";
import { experience } from "@/state/experience";

import { E2LocationMap } from "../components/E2LocationMap";
import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3ScatterWords } from "../components/E3ScatterWords";
import { E3AboutBelieveSection } from "../sections/E3AboutBelieveSection";
import "../styles/e3-about.css";
import { useAboutMotion } from "./useAboutMotion";

const ABOUT_DOOR_MEDIA: Record<string, { src: string; alt: string; focus: string }> = {
  move: {
    src: "/images/about-door-move.jpg",
    alt: "A woman in a warm studio practicing an elevated yoga stretch on a mat.",
    focus: "50% 50%",
  },
  pause: {
    src: "/images/about-door-pause.jpg",
    alt: "Close-up of a serene guest with eyes closed in calm natural daylight.",
    focus: "50% 48%",
  },
  "expert-care": {
    src: "/images/about-door-expert-care.jpg",
    alt: "A guest resting serenely beneath a glowing red LED light therapy canopy.",
    focus: "50% 45%",
  },
};

const FOUNDER_PILLARS = ["Clinical", "Hospitality", "Recovery"] as const;

const FOUNDER_SUMMARIES = [
  "A dental surgeon (BDS) with a Diploma in Facial Aesthetics. She was Clinic Head at Rejové Clinique, Delhi, and worked with VLCC before starting Nurion.",
  "An engineer and law graduate who built and runs his own café brand. At Nurion he brings design, legal structure and hospitality together.",
  "He represented Patna in age-group cricket and Bihar at under-19 level. That shapes his belief that recovery belongs in everyday life.",
] as const;

const chapter = (row: number) => ({ "--about-row": row }) as CSSProperties;

function AboutPhoto({
  row,
  scene,
  image,
  slot,
  titleId,
  children,
}: {
  row: number;
  scene: "hero" | "symbol" | "feature" | "close";
  image: ConceptImage;
  slot?: MediaSlot;
  titleId: string;
  children: ReactNode;
}) {
  const hero = scene === "hero";
  const resolvedSlot = slot
    ? {
        ...slot,
        focus: slot.url ? slot.focus : (image.focus ?? slot.focus),
      }
    : localSlot(image);
  return (
    <>
      <div
        className={`about-backdrop about-backdrop--${scene}`}
        style={chapter(row)}
        data-about-backdrop={hero ? "hero" : undefined}
      >
        <SiteImage
          image={image}
          slot={resolvedSlot}
          sizes="100vw"
          decoding="async"
          loading={hero ? "eager" : "lazy"}
          fetchPriority={hero ? "high" : undefined}
        />
      </div>
      <section
        className={`about-layer about-photo about-photo--${scene}`}
        style={chapter(row)}
        data-about-motion={hero ? "hero" : undefined}
        aria-labelledby={titleId}
      >
        {children}
      </section>
    </>
  );
}

function E3AboutContent() {
  const { openBooking } = useE3Booking();
  const aboutPage = useContent("about-page");
  const doorsDoc = useContent("doors");
  const footer = useContent("footer");
  const { profiles } = useContent("founder");
  const { imageryNotice } = useContent("notices");
  const story = useAboutMotion();
  const [activeFounder, setActiveFounder] = useState(0);
  const [expandedFounders, setExpandedFounders] = useState<Record<string, boolean>>({});
  const symbolParagraphs = (aboutPage.symbolCopy || "")
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const toggleFounder = (name: string) => {
    setExpandedFounders((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  useLayoutEffect(() => {
    experience.set({ phase: "ready", menuOpen: false, roomOpen: false, night: false, yellow: false });
  }, []);

  useEffect(() => {
    page.invalidate();
    const hash = window.location.hash;
    if (!hash) return;
    // Land a direct or legacy link after the shared smooth-scroll wrapper sets up.
    const frame = requestAnimationFrame(() => {
      if (window.location.hash === hash) goToHash(hash, { immediate: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <main id="main" className="home-main">
      <div className="e3-about-story" ref={story}>
        {/* Row 1: Curved 4-corner Editorial Hero */}
        <section
          className="about-layer about-hero-shell"
          style={chapter(1)}
          data-about-motion="hero"
          aria-labelledby="about-hero-title"
        >
          <div className="about-hero-card">
            <div className="about-hero-card__media" data-about-backdrop="hero">
              <img
                src="/images/about-hero-recline.jpg"
                alt="A woman resting serenely in warm soft studio light at NURION"
                loading="eager"
                decoding="async"
                fetchPriority="high"
              />
              <div className="about-hero__scrim" aria-hidden="true" />
            </div>

            {/* Architectural vertical hairlines + luminous biometric renewal curve */}
            <div className="about-hero__grid" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>

            <svg
              className="about-hero__curve"
              viewBox="0 0 1440 820"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="aboutHeroCurveGrad" x1="120" y1="750" x2="1320" y2="330" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                  <stop offset="28%" stopColor="#ffffff" stopOpacity="0.58" />
                  <stop offset="76%" stopColor="#ffffff" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0.24" />
                </linearGradient>
                <filter id="aboutHeroNodeGlow" x="-120%" y="-120%" width="340%" height="340%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <path
                className="about-hero__curve-path"
                d="M 110 748 C 215 744, 285 696, 360 656 C 435 616, 500 668, 575 676 C 655 684, 710 568, 780 564 C 850 560, 898 616, 972 602 C 1068 584, 1138 430, 1228 364 C 1272 332, 1308 336, 1344 352"
                stroke="url(#aboutHeroCurveGrad)"
                strokeWidth="1.35"
                strokeLinecap="round"
              />

              {[
                { cx: 238, cy: 716, delay: "0.25s" },
                { cx: 360, cy: 656, delay: "0.42s" },
                { cx: 538, cy: 668, delay: "0.58s" },
                { cx: 742, cy: 576, delay: "0.74s" },
                { cx: 924, cy: 604, delay: "0.9s" },
                { cx: 1110, cy: 486, delay: "1.06s" },
                { cx: 1258, cy: 348, delay: "1.22s" },
              ].map((node, idx) => (
                <g
                  key={idx}
                  className="about-hero__curve-node"
                  style={{ animationDelay: node.delay }}
                  filter="url(#aboutHeroNodeGlow)"
                >
                  <circle cx={node.cx} cy={node.cy} r="9" fill="#ffffff" fillOpacity="0.14" />
                  <circle cx={node.cx} cy={node.cy} r="4.2" fill="#ffffff" fillOpacity="0.92" />
                </g>
              ))}
            </svg>

            <div className="about-hero__inner about-hero__inner--editorial">
              <h1 className="about-hero__headline" id="about-hero-title">
                <span className="about-hero__headline-line">Feeling well is a practice.</span>
                <em className="about-hero__headline-italic">Come back to yourself.</em>
              </h1>

              <p className="about-hero__lead">
                Your body renews itself every day. We believe that work deserves care built on what
                can be measured, so every plan begins with an assessment.
              </p>
            </div>
          </div>
        </section>

        {/* Rows 2–3: Sticky Ethos Background + Curved-Top Overlapping Saisei Water Section */}
        <div className="about-ethos-deck" data-about-ethos-deck="">
          <section
            className="about-ethos"
            id="philosophy"
            aria-labelledby="philosophy-title"
          >
            <div className="about-ethos__stage">
              <div className="about-ethos__photo about-ethos__photo--left">
                <img
                  src="/images/about-ethos-left.jpg"
                  alt="Sunlit green calla lily botanical bud in warm natural light"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="about-ethos__card">
                <p className="about-ethos__meta t-label">
                  <span>{aboutPage.heroLabel || "About NURÍON"}</span>
                  <span>{footer.location || "Dwarka, New Delhi"}</span>
                </p>
                <h2 id="philosophy-title" className="about-ethos__title">
                  {aboutPage.ethosHeading || "The Ethos"}
                </h2>
                <p className="about-ethos__copy">
                  {aboutPage.heroLead ||
                    "NURION is a beauty and longevity lounge in Dwarka, New Delhi. We bring aesthetic care, movement, recovery and wellness together under one roof, so you can explore what suits you without visiting several different places."}
                </p>
                <div className="about-ethos__action">
                  <Button variant="outline" arrow="down" href="#founders">
                    Our Founders
                  </Button>
                </div>
              </div>

              <div className="about-ethos__photo about-ethos__photo--right" aria-hidden="true">
                <img
                  src="/images/about-ethos-right.jpg"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </section>

          <section
            className="about-saisei-sheet"
            data-about-saisei-sheet=""
            aria-labelledby="symbol-title"
          >
            <div className="about-saisei-sheet__media" aria-hidden="true">
              <img
                src="/images/about-saisei-ripples.jpg"
                alt="Concentric sunlit ripples spreading across calm olive water"
                loading="lazy"
                decoding="async"
              />
              <div className="about-saisei-sheet__scrim" />
            </div>

            <div className="about-saisei-sheet__content about-photo__center about-heading">
              <div className="about-symbol__glyphs">
                <Kanji which="sai" />
                <Kanji which="sei" />
              </div>
              <p className="t-label">{aboutPage.symbolLabel || philosophy.symbol.label}</p>
              <h2 id="symbol-title" className="about-title">
                {aboutPage.symbolTitle || "A return to yourself."}
              </h2>
              <div className="about-symbol__paragraphs">
                {symbolParagraphs.length > 0 ? (
                  symbolParagraphs.map((para, idx) => (
                    <p key={idx} className="about-copy">
                      {para}
                    </p>
                  ))
                ) : (
                  <>
                    <p className="about-copy">Saisei is the Japanese word for renewal and regeneration.</p>
                    <p className="about-copy">
                      At NURÍON, we believe that taking care of yourself should feel like coming back to yourself.
                    </p>
                    <p className="about-copy">
                      Through personalised care, advanced treatments and thoughtful wellness experiences, we help you look
                      good, feel better and reconnect with yourself.
                    </p>
                    <p className="about-copy">Renewal is at the heart of everything we do.</p>
                  </>
                )}
              </div>
              <Button tone="yellow" href="/lounge">
                Explore The Lounge
              </Button>
            </div>
          </section>
        </div>

        <E3AboutBelieveSection onOpenBooking={() => openBooking()} />

        {doors.map((door, index) => {
          const cmsDoor = doorsDoc.doors.find((d) => d.id === door.id);
          const id = `about-door-${door.id}`;
          const row = 5 + index;
          const media = ABOUT_DOOR_MEDIA[door.id];
          return (
            <Fragment key={door.id}>
              <div className="about-backdrop about-backdrop--feature" style={chapter(row)}>
                <img
                  src={media.src}
                  alt={media.alt}
                  style={{ objectPosition: media.focus }}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <section
                className="about-layer about-photo about-photo--feature"
                style={chapter(row)}
                aria-labelledby={id}
              >
                <div className="about-feature__copy about-heading">
                  <h2 id={id} className="about-title">
                    {cmsDoor?.name || door.name}
                  </h2>
                  <p>{cmsDoor?.line || door.line}</p>
                </div>
              </section>
            </Fragment>
          );
        })}

        <section
          className="about-layer about-founders"
          style={chapter(8)}
          id="founders"
          aria-labelledby="founders-title"
        >
          <div className="about-founders__wrap">
            <header className="about-founders__bar">
              <h2 id="founders-title" className="about-founders__title">
                Founders
              </h2>

              <nav className="about-founders__pillars" aria-label="Founder disciplines">
                {FOUNDER_PILLARS.map((pillar, idx) => (
                  <Fragment key={pillar}>
                    {idx > 0 ? <span className="about-founders__pillar-rule" aria-hidden="true" /> : null}
                    <button
                      type="button"
                      className={`about-founders__pillar${activeFounder === idx ? " is-active" : ""}`}
                      aria-pressed={activeFounder === idx}
                      onMouseEnter={() => setActiveFounder(idx)}
                      onClick={() => setActiveFounder(idx)}
                    >
                      {pillar}
                    </button>
                  </Fragment>
                ))}
              </nav>
            </header>

            <ul className="about-founders__grid" role="list">
              {team.founders.map((person, index) => {
                const image = founderImages[index] ?? founderImages[0];
                const cmsProfile = profiles[index];
                const displayName = cmsProfile?.name || person.name;
                const displayRole = cmsProfile?.role || person.role;
                const displayFocus = cmsProfile?.focus || person.focus;
                const summary = FOUNDER_SUMMARIES[index] ?? person.copy[0];
                const paragraphs = cmsProfile?.copy
                  ? cmsProfile.copy.split(/\n\n+/).filter(Boolean)
                  : person.copy;
                const isExpanded = Boolean(expandedFounders[person.name]);
                const isActive = activeFounder === index;
                const num = String(index + 1).padStart(2, "0");
                const total = String(team.founders.length).padStart(2, "0");

                return (
                  <li
                    className={`about-founder${index === 1 ? " about-founder--tall" : ""}${isActive ? " is-active" : ""}`}
                    key={person.name}
                    onMouseEnter={() => setActiveFounder(index)}
                  >
                    <div
                      className="about-founder__reveal"
                      data-about-motion="portrait"
                      data-about-index={index}
                    >
                      <div className={`about-founder__media${isExpanded ? " is-expanded" : ""}`}>
                        <SiteImage
                          image={image}
                          slot={cmsProfile?.image ?? { ...localSlot(image), concept: false }}
                          sizes="(min-width: 1440px) 440px, (min-width: 760px) 30vw, 92vw"
                          loading="lazy"
                          decoding="async"
                        />

                        <button
                          type="button"
                          className="about-founder__expand-btn"
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? `Close full biography for ${displayName}`
                              : `Read full biography for ${displayName}`
                          }
                          onClick={() => toggleFounder(person.name)}
                        >
                          {isExpanded ? <X size={15} strokeWidth={2} /> : <ArrowUpRight size={15} strokeWidth={1.9} />}
                        </button>

                        {isExpanded ? (
                          <div className="about-founder__bio-sheet" role="region" aria-label={`${displayName} biography`}>
                            <span className="about-founder__bio-eyebrow">{FOUNDER_PILLARS[index]}</span>
                            <div className="about-founder__bio-scroll">
                              {paragraphs.map((paragraph, pIdx) => (
                                <p key={pIdx} className="about-founder__bio-para">
                                  {paragraph}
                                </p>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="about-founder__details">
                        <h3 className="about-founder__name">{displayName}</h3>

                        <div className="about-founder__role-row">
                          <span className="about-founder__role">{displayRole}</span>
                          <span className="about-founder__role-rule" aria-hidden="true" />
                          <span className="about-founder__focus">{displayFocus}</span>
                        </div>

                        <p className="about-founder__index" aria-hidden="true">
                          <span className="about-founder__index-num">{num}</span>
                          <span className="about-founder__index-total">/ {total}</span>
                        </p>

                        <p className="about-founder__summary">{summary}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <E3ScatterWords style={chapter(9)} />

        <AboutPhoto row={10} scene="close" image={peopleImages.consult} titleId="team-close-title">
          <div className="about-photo__center about-heading">
            <Emblem className="about-close__emblem" />
            <p className="t-label">{aboutPage.closeEyebrow || philosophy.label}</p>
            <h2 id="team-close-title" className="about-title">
              {aboutPage.closeTitle || team.close.title}
            </h2>
            <p className="about-copy">{careNotice}</p>
            <div className="about-actions">
              <Button tone="yellow" onClick={() => openBooking()}>
                {aboutPage.closeCta || team.close.cta}
              </Button>
              <Button variant="outline" tone="auto" href="/services">
                {aboutPage.closeSecondaryCta || "Explore Services"}
              </Button>
            </div>
          </div>
        </AboutPhoto>

        <div className="about-layer about-location" style={chapter(11)}>
          <div className="about-inset about-location__notice">
            <p className="about-location__note t-note">{imageryNotice}</p>
          </div>
          <E2LocationMap />
        </div>
      </div>
    </main>
  );
}

export function E3About() {
  return (
    <E3Layout fullBleed title="About NURÍON — Philosophy, Founders & Location">
      <E3AboutContent />
    </E3Layout>
  );
}
