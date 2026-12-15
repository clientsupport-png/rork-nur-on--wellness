import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link } from "react-router-dom";

import { prefersReducedMotion } from "@/lib/env";

import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";

interface TechSlide {
  num: string;
  label: string;
  name: string;
  whatItIs: string;
  feelsLike: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
}

const TECH_SLIDES: readonly TechSlide[] = [
  {
    num: "01",
    label: "Heat · PEMF · red light",
    name: "The Onsen Cocoon",
    whatItIs: "One pod, three kinds of warmth: far-infrared heat, PEMF and red light.",
    feelsLike: "You lie back. The pod does the rest.",
    image: "/images/hero-slide-cocoon.jpg",
    imageAlt: "Guest resting inside the glowing Onsen Cocoon pod at NURION",
    imagePosition: "52% 48%",
  },
  {
    num: "02",
    label: "Oxygen at raised pressure",
    name: "The Oxygen Chamber",
    whatItIs: "A single-seat chamber where you breathe oxygen at raised pressure.",
    feelsLike: "Feels like: ear pressure like a flight, then stillness.",
    image: "/images/hero-slide-oxygen.jpg",
    imageAlt: "Calm oxygen bubbles and luminous breath representing The Oxygen Chamber",
    imagePosition: "50% 42%",
  },
  {
    num: "03",
    label: "Five technologies in one",
    name: "BodySure Sculpt",
    whatItIs: "Radiofrequency, vacuum, rollers, infrared and cavitation in one system.",
    feelsLike: "Feels like: warmth and a firm, rolling massage.",
    image: "/images/hero-slide-bodysure.jpg",
    imageAlt: "Non-surgical BodySure Sculpt body treatment suite at NURION",
    imagePosition: "50% 44%",
  },
  {
    num: "04",
    label: "Full-body red light",
    name: "Hikari Collagen Cocoon",
    whatItIs: "A full-body red-light pod.",
    feelsLike: "Feels like: soft warmth and bright light.",
    image: "/images/tech-collagen-cocoon.jpg",
    imageAlt: "Serene guest resting inside the crimson-lit Hikari Collagen Cocoon red-light pod",
    imagePosition: "54% 46%",
  },
  {
    num: "05",
    label: "Pico laser",
    name: "Hikari Pico Clear",
    whatItIs: "A pico laser, used by our doctor.",
    feelsLike: "Feels like: quick snaps of warmth.",
    image: "/images/nurion-menu-skin.jpg",
    imageAlt: "Doctor-led precision laser and luminous skin treatment at NURION",
    imagePosition: "50% 38%",
  },
];

const EXPAND_DURATION_MS = 620;

interface ExpandingCardState {
  key: number;
  image: string;
  imagePosition: string;
  dx: number;
  dy: number;
  sx: number;
  sy: number;
}

/**
 * Edition 3 "THE TECHNOLOGY" widescreen interactive showcase directly below
 * "OUR FAVOURITE PAIRINGS". Features a full-bleed dark editorial stage, upcoming
 * preview cards on the right that physically FLIP-expand into the full stage on
 * selection, circular prev/next controls, sleek progress bar, and tabular index.
 */
export function E3TechnologySection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanding, setExpanding] = useState<ExpandingCardState | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const expanderRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const expandCounterRef = useRef(0);
  const expandTimerRef = useRef<number | null>(null);

  useSectionScrollProgress(sectionRef, { enterOffset: 0.08, enterSpan: 0.84 });

  const count = TECH_SLIDES.length;
  const activeSlide = TECH_SLIDES[activeIndex] ?? TECH_SLIDES[0];

  // Next 4 upcoming slides in cyclic order
  const upcomingIndices = [1, 2, 3, 4].map((offset) => (activeIndex + offset) % count);

  useEffect(() => {
    return () => {
      if (expandTimerRef.current !== null) {
        window.clearTimeout(expandTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    if (!expanding || !expanderRef.current) return;
    const node = expanderRef.current;

    const anim = node.animate(
      [
        {
          transform: `translate3d(${expanding.dx}px, ${expanding.dy}px, 0) scale(${expanding.sx}, ${expanding.sy})`,
          borderRadius: "28px",
          opacity: 0.96,
        },
        {
          transform: "translate3d(0px, 0px, 0) scale(1, 1)",
          borderRadius: "26px",
          opacity: 1,
        },
      ],
      {
        duration: EXPAND_DURATION_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      },
    );

    return () => {
      anim.cancel();
    };
  }, [expanding]);

  const goToSlide = useCallback(
    (nextIdx: number, sourceEl?: HTMLElement | null) => {
      const normalized = ((nextIdx % count) + count) % count;
      if (normalized === activeIndex) return;

      const targetSlide = TECH_SLIDES[normalized];
      const originEl = sourceEl ?? cardRefs.current.get(normalized) ?? null;

      if (!prefersReducedMotion() && originEl && stageRef.current) {
        const stageRect = stageRef.current.getBoundingClientRect();
        const fromRect = originEl.getBoundingClientRect();

        if (stageRect.width > 0 && stageRect.height > 0 && fromRect.width > 0) {
          const dx =
            fromRect.left + fromRect.width / 2 - (stageRect.left + stageRect.width / 2);
          const dy =
            fromRect.top + fromRect.height / 2 - (stageRect.top + stageRect.height / 2);
          const sx = fromRect.width / stageRect.width;
          const sy = fromRect.height / stageRect.height;

          const key = ++expandCounterRef.current;
          setExpanding({
            key,
            image: targetSlide.image,
            imagePosition: targetSlide.imagePosition,
            dx,
            dy,
            sx,
            sy,
          });

          if (expandTimerRef.current !== null) {
            window.clearTimeout(expandTimerRef.current);
          }
          expandTimerRef.current = window.setTimeout(() => {
            setExpanding((curr) => (curr?.key === key ? null : curr));
          }, EXPAND_DURATION_MS);
        }
      }

      setActiveIndex(normalized);
    },
    [activeIndex, count],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(activeIndex - 1);
    }
  };

  const progressPct = ((activeIndex + 1) / count) * 100;

  return (
    <section
      ref={sectionRef}
      id="technology"
      className="e3-tech is-opaque"
      data-scene="daylight"
      aria-labelledby="technology-title"
    >
      <div className="e3-tech__wrap">
        {/* Centered Header */}
        <header className="e3-tech__head">
          <span className="e3-tech__pill">The technology</span>
          <h2 id="technology-title" className="e3-tech__title">
            Proven technology, <em className="e3-tech__title-accent">in calm hands.</em>
          </h2>
          <p className="e3-tech__intro">
            Every machine here was chosen for a reason, and each is used by someone trained on it.
            We check that it suits you before we begin.
          </p>
        </header>
      </div>

      {/* Full-Bleed Edge-to-Edge Widescreen Interactive Dark Showcase Stage */}
      <div
        ref={stageRef}
        className={`e3-tech__stage${expanding ? " is-expanding" : ""}`}
        role="region"
        aria-roledescription="carousel"
        aria-label="NURION wellness and clinical technology"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
          {/* Stacked Full-Bleed Backgrounds */}
          <div className="e3-tech__bg-layer" aria-hidden="true">
            {TECH_SLIDES.map((slide, idx) => (
              <img
                key={slide.num}
                src={slide.image}
                alt={slide.imageAlt}
                className={`e3-tech__bg-img${idx === activeIndex ? " is-active" : ""}`}
                style={{ objectPosition: slide.imagePosition }}
                loading={idx === 0 ? "eager" : "lazy"}
                decoding="async"
              />
            ))}
          </div>

          {/* Physical FLIP Expansion Layer (selected preview card expands into full stage) */}
          {expanding ? (
            <div key={expanding.key} ref={expanderRef} className="e3-tech__expander" aria-hidden="true">
              <img
                src={expanding.image}
                alt=""
                className="e3-tech__expander-img"
                style={{ objectPosition: expanding.imagePosition }}
              />
            </div>
          ) : null}

          <div className="e3-tech__scrim" aria-hidden="true" />

          {/* Foreground Split Content: Left Editorial Copy | Right Preview Deck & Controls */}
          <div className="e3-tech__content">
            {/* Left Column: Active Technology Story */}
            <div key={activeSlide.num} className="e3-tech__info">
              <p className="e3-tech__eyebrow">
                <span className="e3-tech__eyebrow-rule" aria-hidden="true" />
                <span>{activeSlide.label}</span>
              </p>

              <h3 className="e3-tech__name">{activeSlide.name}</h3>

              <p className="e3-tech__what">{activeSlide.whatItIs}</p>
              <p className="e3-tech__feels">{activeSlide.feelsLike}</p>
            </div>

            {/* Right Column: Upcoming Preview Cards + Bottom Progress Bar & Counter */}
            <div className="e3-tech__deck-col">
              <div className="e3-tech__cards-viewport">
                <div className="e3-tech__cards-row" role="list">
                  {upcomingIndices.map((slideIdx, pos) => {
                    const item = TECH_SLIDES[slideIdx];
                    return (
                      <button
                        key={item.num}
                        ref={(node) => {
                          if (node) cardRefs.current.set(slideIdx, node);
                          else cardRefs.current.delete(slideIdx);
                        }}
                        type="button"
                        className={`e3-tech__card${pos === 3 ? " e3-tech__card--peek" : ""}`}
                        onClick={(e) => goToSlide(slideIdx, e.currentTarget)}
                        aria-label={`Show ${item.num} ${item.name}`}
                      >
                        <img
                          src={item.image}
                          alt={item.imageAlt}
                          className="e3-tech__card-img"
                          style={{ objectPosition: item.imagePosition }}
                          loading="lazy"
                          decoding="async"
                        />
                        <span className="e3-tech__card-scrim" aria-hidden="true" />
                        <span className="e3-tech__card-title">{item.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="e3-tech__controls">
                <div className="e3-tech__arrows">
                  <button
                    type="button"
                    className="e3-tech__arrow-btn"
                    onClick={() => goToSlide(activeIndex - 1)}
                    aria-label="Previous technology"
                  >
                    <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="e3-tech__arrow-btn"
                    onClick={() => goToSlide(activeIndex + 1)}
                    aria-label="Next technology"
                  >
                    <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>

                <div className="e3-tech__progress-track" aria-hidden="true">
                  <span
                    className="e3-tech__progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <span key={activeSlide.num} className="e3-tech__index" aria-live="polite">
                  {activeSlide.num}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Clinical Note + Dark CTA */}
        <div className="e3-tech__wrap">
          <footer className="e3-tech__foot">
            <p className="e3-tech__note">
              Everyone responds differently. Some treatments wait during pregnancy or with certain
              health conditions.
            </p>
            <Link to="/services" className="e3-tech__cta">
              <span>See the technology</span>
              <span className="e3-tech__cta-circle" aria-hidden="true">
                <ArrowRight size={14} strokeWidth={2} />
              </span>
            </Link>
          </footer>
        </div>
    </section>
  );
}
