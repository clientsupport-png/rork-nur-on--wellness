import { RotateCw } from "lucide-react";
import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { SiteImage, useContent } from "@/cms/public";
import { Button } from "@/components/Button";
import { Kanji } from "@/components/Kanji";
import { Emblem } from "@/components/Logo";
import { Crumbs } from "@/components/PageParts";
import { careNotice, doors, loungeDetails } from "@/content/brand";
import {
  aboutImage,
  conversationImage,
  doorImages,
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
import {
  e3AboutConsideredCareImage,
  e3AboutExpertCareImage,
  e3AboutHeroBanner,
} from "../e3ServiceMedia";
import "../styles/e3-about.css";
import { useAboutMotion } from "./useAboutMotion";

const studio: ConceptImage = {
  file: "env_studio_warm",
  width: 1536,
  height: 1024,
  smallWidth: 900,
  shows: "Pilates reformers in a sunlit studio.",
  focus: "44% 50%",
};

const chapter = (row: number) => ({ "--about-row": row }) as CSSProperties;

function AboutPhoto({
  row,
  scene,
  image,
  titleId,
  children,
}: {
  row: number;
  scene: "hero" | "symbol" | "feature" | "close";
  image: ConceptImage;
  titleId: string;
  children: ReactNode;
}) {
  const hero = scene === "hero";
  return (
    <>
      <div
        className={`about-backdrop about-backdrop--${scene}`}
        style={chapter(row)}
        data-about-backdrop={hero ? "hero" : undefined}
      >
        <SiteImage
          image={image}
          slot={localSlot(image)}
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

function Principles() {
  return (
    <section
      className="about-layer about-principles"
      style={chapter(4)}
      aria-labelledby="about-principles-title"
    >
      <div className="about-principles__inner about-inset">
        <header className="about-principles__head about-heading">
          <p className="t-label">NURÍON Ethos</p>
          <h2 id="about-principles-title" className="about-title">
            Considered Care
          </h2>
          <Button variant="outline" href="/services">
            Explore Services
          </Button>
        </header>
        <div className="about-principles__cards">
          {[
            { id: "beliefs-title", image: environmentImages.corridor, ...philosophy.beliefs },
            { id: "care-title", image: e3AboutConsideredCareImage, ...philosophy.care },
          ].map(({ id, image, title, items }) => (
            <div className="about-principle" key={id}>
              <div className="about-principle__image">
                <SiteImage
                  image={image}
                  slot={localSlot(image)}
                  sizes="(min-width: 1440px) 690px, (min-width: 760px) 52vw, 91vw"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <h3 id={id}>{title}</h3>
              <ol role="list">
                {items.map(({ mark, title, detail }) => (
                  <li key={mark}>
                    <span className="t-label">{mark}</span>
                    <div>
                      <h4>{title}</h4>
                      <p>{detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function E3AboutContent() {
  const { openBooking } = useE3Booking();
  const { image: facade } = useContent("about");
  const { heading: foundersHeading, profiles } = useContent("founder");
  const { imageryNotice } = useContent("notices");
  const story = useAboutMotion();
  const [flippedFounders, setFlippedFounders] = useState<Record<string, boolean>>({});

  const toggleFounder = (name: string) => {
    setFlippedFounders((prev) => ({ ...prev, [name]: !prev[name] }));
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
        <AboutPhoto row={1} scene="hero" image={e3AboutHeroBanner} titleId="about-hero-title">
          <div className="about-hero__inner">
            <header className="about-hero__head">
              <Crumbs items={[{ label: "Home", href: "/" }, { label: "About Us" }]} />
              <h1 className="about-title" id="about-hero-title">
                {philosophy.title}
              </h1>
              <a className="about-quiet-link" href={loungeDetails.phoneHref}>
                {loungeDetails.phoneDisplay}
              </a>
            </header>
            <nav className="about-hero__nav" aria-label="On this page">
              <div className="about-actions">
                <Button tone="yellow" arrow="down" href="#philosophy">
                  Our Philosophy
                </Button>
                <Button variant="outline" tone="auto" arrow="down" href="#founders">
                  Our Founders
                </Button>
              </div>
              <ul role="list">
                <li>
                  <a className="about-quiet-link" href="#values">
                    NURÍON Ethos
                  </a>
                </li>
                <li>
                  <a className="about-quiet-link" href="#locations">
                    Locations
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </AboutPhoto>

        <section
          className="about-layer about-philosophy"
          style={chapter(2)}
          id="philosophy"
          aria-labelledby="philosophy-title"
        >
          <div className="about-philosophy__image about-philosophy__image--left">
            <SiteImage
              image={conversationImage}
              slot={localSlot(conversationImage)}
              sizes="(min-width: 760px) 36vw, 50vw"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="about-philosophy__image about-philosophy__image--right">
            <SiteImage
              image={aboutImage}
              slot={facade}
              sizes="(min-width: 760px) 35vw, 52vw"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="about-philosophy__copy about-heading">
            <p className="about-philosophy__line t-label">
              <span>{philosophy.label}</span>
              <span>Dwarka, New Delhi</span>
            </p>
            <h2 id="philosophy-title" className="about-title">
              {philosophy.title}
            </h2>
            <p className="about-copy">{philosophy.lead}</p>
            <Button variant="outline" arrow="down" href="#founders">
              Our Founders
            </Button>
          </div>
        </section>

        <AboutPhoto row={3} scene="symbol" image={studio} titleId="symbol-title">
          <div className="about-photo__center about-heading">
            <div className="about-symbol__glyphs">
              <Kanji which="sai" />
              <Kanji which="sei" />
            </div>
            <p className="t-label">{philosophy.symbol.label}</p>
            <h2 id="symbol-title" className="about-title">
              A return to yourself.
            </h2>
            <div className="about-symbol__paragraphs">
              <p className="about-copy">Saisei is the Japanese word for renewal and regeneration.</p>
              <p className="about-copy">
                At NURÍON, we believe that taking care of yourself should feel like coming back to yourself.
              </p>
              <p className="about-copy">
                Through personalised care, advanced treatments and thoughtful wellness experiences, we help you look
                good, feel better and reconnect with yourself.
              </p>
              <p className="about-copy">Renewal is at the heart of everything we do.</p>
            </div>
            <Button tone="yellow" href="/lounge">
              Explore The Lounge
            </Button>
          </div>
        </AboutPhoto>

        <Principles />

        {doors.map((door, index) => {
          const id = `about-door-${door.id}`;
          const image =
            door.id === "move"
              ? {
                  ...doorImages.move,
                  file: "door_move_warm",
                  width: 1536,
                  height: 1536,
                  smallWidth: 900,
                  shows: "a person stretching on a Pilates reformer in window light.",
                  focus: "48% 38%",
                }
              : door.id === "expert-care"
                ? e3AboutExpertCareImage
                : doorImages[door.id];
          return (
            <AboutPhoto key={door.id} row={5 + index} scene="feature" image={image} titleId={id}>
              <div className="about-feature__copy about-heading">
                <h2 id={id} className="about-title">
                  {door.name}
                </h2>
                <p>{door.line}</p>
              </div>
            </AboutPhoto>
          );
        })}

        <section
          className="about-layer about-founders"
          style={chapter(8)}
          id="founders"
          aria-labelledby="founders-title"
        >
          <header className="about-founders__heading about-heading" data-about-motion="founder-title">
            <p className="t-label">{team.foundersLabel}</p>
            <h2 id="founders-title" className="about-title">
              {foundersHeading || team.foundersLabel}
            </h2>
            <p className="about-copy">{team.foundersLead}</p>
          </header>
          <ul className="about-founders__grid about-inset" role="list">
            {team.founders.map((person, index) => {
              const image = founderImages[index] ?? founderImages[0];
              const cmsProfile = profiles[index];
              const displayName = cmsProfile?.name || person.name;
              const displayRole = cmsProfile?.role || person.role;
              const paragraphs = cmsProfile?.copy
                ? cmsProfile.copy.split(/\n\n+/).filter(Boolean)
                : person.copy;
              const isFlipped = Boolean(flippedFounders[person.name]);

              return (
                <li className="about-founder" key={person.name}>
                  <div
                    className="about-founder__reveal"
                    data-about-motion="portrait"
                    data-about-index={index}
                  >
                    <button
                      type="button"
                      className={`about-founder__card${isFlipped ? " is-flipped" : ""}`}
                      aria-pressed={isFlipped}
                      aria-label={
                        isFlipped
                          ? `Show portrait of ${displayName}`
                          : `Read biography for ${displayName}`
                      }
                      onClick={() => toggleFounder(person.name)}
                    >
                      <span className="about-founder__card-inner">
                        <span className="about-founder__face about-founder__face--front">
                          <SiteImage
                            image={image}
                            slot={cmsProfile?.image ?? { ...localSlot(image), concept: false }}
                            sizes="(min-width: 1440px) 440px, (min-width: 760px) 30vw, (min-width: 540px) 72vw, 92vw"
                            loading="lazy"
                            decoding="async"
                          />
                          <span className="about-founder__flip-cue" aria-hidden="true">
                            <RotateCw size={13} />
                            <span>Biography</span>
                          </span>
                          <span className="about-founder__caption">
                            <span className="about-founder__name">{displayName}</span>
                            <span className="about-founder__meta">
                              {displayRole} <span aria-hidden="true">·</span> {person.focus}
                            </span>
                          </span>
                        </span>

                        <span className="about-founder__face about-founder__face--back">
                          <span className="about-founder__back-head">
                            <span className="about-founder__back-eyebrow">{person.focus}</span>
                            <span className="about-founder__back-name">{displayName}</span>
                            <span className="about-founder__back-role">{displayRole}</span>
                          </span>
                          <span className="about-founder__back-bio">
                            {paragraphs.map((paragraph) => (
                              <span key={paragraph} className="about-founder__back-para">
                                {paragraph}
                              </span>
                            ))}
                          </span>
                          <span className="about-founder__back-foot" aria-hidden="true">
                            <RotateCw size={13} />
                            <span>Back to portrait</span>
                          </span>
                        </span>
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <E3ScatterWords style={chapter(9)} />

        <AboutPhoto row={10} scene="close" image={peopleImages.consult} titleId="team-close-title">
          <div className="about-photo__center about-heading">
            <Emblem className="about-close__emblem" />
            <p className="t-label">{philosophy.label}</p>
            <h2 id="team-close-title" className="about-title">
              {team.close.title}
            </h2>
            <p className="about-copy">{careNotice}</p>
            <div className="about-actions">
              <Button tone="yellow" onClick={() => openBooking()}>
                {team.close.cta}
              </Button>
              <Button variant="outline" tone="auto" href="/services">
                Explore Services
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
