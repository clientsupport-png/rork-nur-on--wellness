import { ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Link } from "react-router-dom";

import { gsap } from "@/lib/gsap";
import { useExperience } from "@/state/experience";
import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";
import { buildWords, Words } from "../motion/words";

interface E3HeroProps {
  onOpenBooking: () => void;
}

interface HeroSlide {
  id: string;
  image: string;
  /** Portrait crop served to phones, when the wide photo would lose its subject. */
  imageMobile?: string;
  imageAlt: string;
  objectPosition?: string;
  headlineLead: string;
  headlineAccent: string;
  /** "serif" keeps the accent on the same line in the serif italic instead of the bold second line. */
  headlineAccentStyle?: "serif";
  paragraph: string;
  cardLabel: string;
  cardTitleLead: string;
  cardTitleAccent: string;
  cardText: string;
  cardLinkLabel: string;
  cardHref: string;
}

const SLIDE_DURATION_MS = 3000;

const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: "cryotherapy",
    image: "/images/hero-slide-cryo.jpg",
    imageMobile: "/images/hero-slide-cryo-mobile.jpg",
    imageAlt: "Man with his eyes closed, surrounded by cold blue mist",
    objectPosition: "50% 100%",
    headlineLead: "Cold,",
    headlineAccent: "with a purpose.",
    headlineAccentStyle: "serif",
    paragraph:
      "Cryotherapy. A short session of intense, dry cold, supervised throughout and offered after a health check.",
    cardLabel: "Cryotherapy",
    cardTitleLead: "Cold",
    cardTitleAccent: "Therapy",
    cardText: "A short, supervised session of dry cold.",
    cardLinkLabel: "See cryotherapy",
    cardHref: "/services/category/wellness-restoration",
  },
  {
    id: "onsen-cocoon",
    image: "/images/hero-slide-cocoon.jpg",
    imageAlt: "Guest resting inside the glowing red-light Onsen Cocoon pod",
    objectPosition: "50% 50%",
    headlineLead: "Warmth,",
    headlineAccent: "without effort.",
    paragraph:
      "The Onsen Cocoon. Far-infrared heat, PEMF and red light in one private pod. You lie back, and the pod does the rest.",
    cardLabel: "Cocoon therapy",
    cardTitleLead: "The Onsen",
    cardTitleAccent: "Cocoon",
    cardText: "Infrared, PEMF and red light in one pod.",
    cardLinkLabel: "See the Onsen Cocoon",
    cardHref: "/services/category/wellness-restoration#fir-sauna",
  },
  {
    id: "private-reformer",
    image: "/images/hero-slide-pilates.jpg",
    imageAlt: "One-to-one Reformer Pilates session in a warm sunlit studio",
    objectPosition: "50% 48%",
    headlineLead: "Move,",
    headlineAccent: "at your own pace.",
    paragraph:
      "Private Reformer. One-to-one reformer Pilates in a quiet studio, starting with how you move today.",
    cardLabel: "Pilates",
    cardTitleLead: "Private",
    cardTitleAccent: "Reformer",
    cardText: "One-to-one reformer Pilates.",
    cardLinkLabel: "See movement",
    cardHref: "/services/category/movement-recovery#private-pilates",
  },
  {
    id: "mother-care",
    image: "/images/hero-slide-mother.jpg",
    imageAlt:
      "Expecting mother practicing gentle sunlit movement in a quiet studio",
    objectPosition: "50% 34%",
    headlineLead: "Time,",
    headlineAccent: "for the mother too.",
    paragraph:
      "Post-natal care. Gentle movement and recovery in the months after birth, at a pace your body sets.",
    cardLabel: "Mother care",
    cardTitleLead: "Post-natal",
    cardTitleAccent: "Recovery",
    cardText: "Gentle movement and recovery after birth.",
    cardLinkLabel: "See mother care",
    cardHref: "/services/category/movement-recovery#postnatal-recovery",
  },
  {
    id: "bodysure-sculpt",
    image: "/images/hero-slide-bodysure.jpg",
    imageAlt: "Non-surgical BodySure Sculpt treatment in a calm private suite",
    objectPosition: "50% 46%",
    headlineLead: "Sculpt,",
    headlineAccent: "with warmth.",
    paragraph:
      "BodySure Sculpt. Radiofrequency, vacuum, rollers, infrared and cavitation in one system. It feels like warmth and a firm, rolling massage.",
    cardLabel: "Body sculpting",
    cardTitleLead: "BodySure",
    cardTitleAccent: "Sculpt",
    cardText: "Five technologies in one body system.",
    cardLinkLabel: "See body care",
    cardHref: "/services/category/body-performance#body-contouring",
  },
];

function formatIndex(index: number) {
  return String(index + 1).padStart(2, "0");
}

/**
 * Edition 3's full-bleed 5-slide editorial showcase hero.
 * Features top-centered split serif/sans headlines, bottom-left clinical note &
 * champagne Book CTA, bottom-center floating glass pill controls with progress
 * indicator, bottom-right treatment card, and drag/swipe + keyboard navigation.
 */
export function E3Hero({ onOpenBooking }: E3HeroProps) {
  const ready = useExperience((state) => state.phase === "ready");
  const heroRef = useRef<HTMLElement>(null);
  useSectionScrollProgress(heroRef, { enterSpan: 0.5 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const dragStartX = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const count = HERO_SLIDES.length;
  const slide = HERO_SLIDES[activeIndex];

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const goTo = useCallback(
    (nextIndex: number) => {
      setActiveIndex(((nextIndex % count) + count) % count);
    },
    [count],
  );

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (!ready || paused || dragging || reducedMotion) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, SLIDE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, count, dragging, paused, ready, reducedMotion]);

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    dragStartX.current = event.clientX;
    pointerIdRef.current = event.pointerId;
    setDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic pointer events without capture support
    }
  };

  const finishDrag = (clientX: number | null, element: HTMLElement) => {
    if (dragStartX.current !== null && clientX !== null) {
      const delta = clientX - dragStartX.current;
      if (Math.abs(delta) >= 48) {
        if (delta < 0) nextSlide();
        else prevSlide();
      }
    }
    if (pointerIdRef.current !== null) {
      try {
        if (element.hasPointerCapture(pointerIdRef.current)) {
          element.releasePointerCapture(pointerIdRef.current);
        }
      } catch {
        // Ignore
      }
    }
    dragStartX.current = null;
    pointerIdRef.current = null;
    setDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      nextSlide();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      prevSlide();
    }
  };

  const isAutoRunning = ready && !paused && !dragging && !reducedMotion;

  // Headline: word-by-word build, 0.2s after the page is ready and again on every new slide.
  // The sans lead comes first and the serif accent phrase last (document order).
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const slideId = slide.id;
  useLayoutEffect(() => {
    const el = headlineRef.current;
    if (!el || reducedMotion) return undefined;
    const words = Array.from(el.querySelectorAll("[data-word]"));
    if (words.length === 0) return undefined;
    gsap.set(words, { opacity: 0, y: 14, filter: "blur(8px)" });
    if (!ready) return undefined;
    const tween = buildWords(words, 0.2);
    return () => {
      tween.kill();
    };
  }, [slideId, ready, reducedMotion]);

  return (
    <section
      ref={heroRef}
      id="top"
      className={`e3-hero e3-hero--showcase is-opaque${dragging ? " is-dragging" : ""}`}
      data-ready={ready}
      aria-roledescription="carousel"
      aria-label="Nurion signature experiences"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={(e) => finishDrag(e.clientX, e.currentTarget)}
      onPointerCancel={(e) => finishDrag(null, e.currentTarget)}
    >
      {/* Stacked Full-Bleed Slide Photographs */}
      <div className="e3-hero__media" aria-hidden="true">
        {HERO_SLIDES.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <div
              key={item.id}
              className={`e3-hero__slide e3-hero__slide--${item.id}${active ? " is-active" : ""}`}
            >
              <picture>
                {item.imageMobile ? (
                  <source
                    media="(max-width: 767px)"
                    srcSet={item.imageMobile}
                  />
                ) : null}
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  className="e3-hero__slide-img"
                  style={
                    item.objectPosition
                      ? { objectPosition: item.objectPosition }
                      : undefined
                  }
                  loading={idx === 0 ? "eager" : "lazy"}
                  fetchPriority={idx === 0 ? "high" : "auto"}
                  draggable={false}
                />
              </picture>
            </div>
          );
        })}
        <div className="e3-hero__scrim" />
      </div>

      {/* Foreground Content Layer */}
      <div className="e3-hero__stage">
        {/* Top-Center Split Headline */}
        <div className="e3-hero__headline-wrap">
          <h1
            key={slide.id}
            ref={headlineRef}
            className="e3-hero__headline"
            aria-label={`${slide.headlineLead} ${slide.headlineAccent}`}
          >
            <span aria-hidden="true">
              <span className="e3-hero__headline-lead">
                <Words text={slide.headlineLead} />
              </span>{" "}
              <em
                className={`e3-hero__headline-accent${
                  slide.headlineAccentStyle === "serif"
                    ? " e3-hero__headline-accent--serif"
                    : ""
                }`}
              >
                <Words text={slide.headlineAccent} />
              </em>
            </span>
          </h1>
        </div>

        {/* Bottom 3-Column Architectural Dock */}
        <div
          className="e3-hero__bottom"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          {/* Bottom-Left: Paragraph + Champagne Pill CTA */}
          <div className="e3-hero__copy-col">
            <p key={`${slide.id}-copy`} className="e3-hero__paragraph">
              {slide.paragraph}
            </p>
            <button
              type="button"
              className="e3-hero__book-btn"
              onClick={onOpenBooking}
            >
              <span>Book a consultation</span>
              <span className="e3-hero__book-circle" aria-hidden="true">
                <ArrowRight size={15} strokeWidth={2} />
              </span>
            </button>
          </div>

          {/* Bottom-Center: slide dots only; arrow keys and dragging still change the slide */}
          <div className="e3-hero__controls-wrap">
            <div
              className="e3-hero__controls"
              role="group"
              aria-label="Slide controls"
            >
              <div
                className="e3-hero__dots"
                role="tablist"
                aria-label="Choose slide"
              >
                {HERO_SLIDES.map((item, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Slide ${idx + 1}: ${item.cardTitleLead} ${item.cardTitleAccent}`}
                      className={`e3-hero__dot${active ? " is-active" : ""}`}
                      onClick={() => goTo(idx)}
                    >
                      {active ? (
                        <span
                          key={`${item.id}-${isAutoRunning ? "run" : "hold"}`}
                          className={`e3-hero__dot-fill${isAutoRunning ? " is-running" : ""}`}
                          style={{
                            animationDuration: `${SLIDE_DURATION_MS}ms`,
                          }}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom-Right: Editorial Cream Experience Card */}
          <aside className="e3-hero__card-wrap" aria-live="polite">
            <div key={`${slide.id}-card`} className="e3-hero__card">
              <div className="e3-hero__card-top">
                <span className="e3-hero__card-label">{slide.cardLabel}</span>
                <span className="e3-hero__card-count">
                  {formatIndex(activeIndex)} / {formatIndex(count - 1)}
                </span>
              </div>
              <h2 className="e3-hero__card-title">
                <span>{slide.cardTitleLead}</span>{" "}
                <em>{slide.cardTitleAccent}</em>
              </h2>
              <p className="e3-hero__card-text">{slide.cardText}</p>
              <Link to={slide.cardHref} className="e3-hero__card-link">
                <span>{slide.cardLinkLabel}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
