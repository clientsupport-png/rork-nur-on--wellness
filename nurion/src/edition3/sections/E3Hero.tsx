import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

import { useContent } from "@/cms/public";
import { Hero } from "@/sections/Hero";
import { useExperience } from "@/state/experience";

import { E3ScrambleText } from "../components/E3ScrambleText";

interface E3HeroProps {
  onOpenBooking: () => void;
}

/**
 * Edition 3's opening landscape: the shared film hero with Edition 3's own
 * caption — "Redefining Modern Wellness." — and its two calls to action.
 * The shared caption is hidden strictly inside this wrapper, so Edition 1
 * and Edition 2 heroes are untouched.
 */
export function E3Hero({ onOpenBooking }: E3HeroProps) {
  const hero = useContent("hero");
  const ready = useExperience((state) => state.phase === "ready");
  const headline = (hero.filmCopy[0] || "Redefining Modern Wellness.").trim();
  const words = headline.split(/\s+/).filter(Boolean);
  const primaryCta = hero.primaryCta || "Explore Services";
  const secondaryCta = hero.secondaryCta || "Book a Consultation";

  return (
    <div className="e3-hero" data-ready={ready}>
      <Hero />
      <div className="e3-hero__caption">
        <p className="e3-hero__lead" aria-label={headline}>
          {words.map((word, index) => (
            <span key={`${index}-${word}`} className="e3-hero__word-mask" aria-hidden="true">
              <span
                className="e3-hero__word"
                style={{ "--e3-hero-i": index } as CSSProperties}
              >
                {word}
              </span>
              {index < words.length - 1 ? " " : null}
            </span>
          ))}
        </p>
        <div className="e3-hero__ctas">
          <Link to="/services" className="e3-btn e3-btn--primary">
            <E3ScrambleText text={primaryCta} trigger="hover" duration={420} />
          </Link>
          <button
            type="button"
            className="e3-btn e3-btn--outline"
            onClick={onOpenBooking}
          >
            <E3ScrambleText text={secondaryCta} trigger="hover" duration={440} />
          </button>
        </div>
      </div>
    </div>
  );
}
