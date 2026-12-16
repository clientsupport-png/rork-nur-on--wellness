import { ArrowRight } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

import { prefersReducedMotion } from "@/lib/env";
import { gsap } from "@/lib/gsap";

import { Words } from "../motion/words";

const STATEMENT =
  "Saisei means regeneration. Not a new you, but the same you, restored. Skin, hair, body and rest, cared for in one calm place.";

interface E3SaiseiSectionProps {
  onOpenBooking: () => void;
}

const MARQUEE_ITEMS: readonly string[] = [
  "Mul-gwang HydraFacial",
  "Hikari Pico Clear",
  "Yuki Silk",
  "Private Reformer",
  "Seoul Head Spa",
  "Infrared Onsen",
  "Nordic Fire & Ice",
  "Shirodhara",
  "BodySure Sculpt",
  "Power Suit",
];

/**
 * Edition 3 Saisei Editorial Statement + Marquee Band directly below the Hero.
 * Uses the site's original live WebGL2 moving water backdrop (identical to The Nurion
 * Journal via `var(--water-open)`), paired with the centered Saisei (再生) emblem
 * watermark, frosted label pill, editorial headline, outlined consult CTA, and marquee.
 */
export function E3SaiseiSection({ onOpenBooking }: E3SaiseiSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  // Scroll fill: the words start faint and come to full ink in reading order as the section rises
  // from 80% to 35% of the viewport. Inside the sticky deck the section itself stops moving once it
  // pins, so progress is read from the deck's in-flow anchor just before it.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const headline = headlineRef.current;
    if (!section || !headline || prefersReducedMotion()) return undefined;
    const words = Array.from(headline.querySelectorAll("[data-word]"));
    if (words.length === 0) return undefined;
    const before = section.previousElementSibling;
    const trigger = before?.classList.contains("e3-sticky-anchor") ? before : section;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { opacity: 0.22 },
        {
          opacity: 1,
          duration: 0.5,
          stagger: 0.12,
          ease: "none",
          scrollTrigger: { trigger, start: "top 80%", end: "top 35%", scrub: 0.6 },
        },
      );
    }, section);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="e3-saisei"
      data-scene="daylight"
      aria-labelledby="saisei-statement-heading"
    >
      <div className="e3-saisei__depth-scrim" aria-hidden="true" />

      <div className="e3-saisei__stage">
        <div className="e3-saisei__content">
          <span className="e3-saisei__pill">Saisei · 再生</span>

          <h2
            ref={headlineRef}
            id="saisei-statement-heading"
            className="e3-saisei__headline"
            aria-label={STATEMENT}
          >
            <span aria-hidden="true">
              <Words text={STATEMENT} />
            </span>
          </h2>

          <button
            type="button"
            className="e3-saisei__btn"
            onClick={onOpenBooking}
          >
            <span>Book a Saisei consult</span>
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Translucent Marquee Strip */}
      <E3SaiseiMarquee />
    </section>
  );
}

/**
 * The moving strip of treatment names. The Saisei band carries one in its own flow; on the home
 * page the sticky deck shows a second copy above the rising menu card (see E3StickyOverlapDeck).
 */
export function E3SaiseiMarquee() {
  return (
    <div className="e3-saisei__marquee" aria-label="Featured Nurion treatments">
      <div className="e3-saisei__marquee-track">
        {[0, 1].map((dup) => (
          <ul
            key={dup}
            className="e3-saisei__marquee-list"
            aria-hidden={dup === 1 || undefined}
          >
            {MARQUEE_ITEMS.map((item) => (
              <li key={`${dup}-${item}`} className="e3-saisei__marquee-item">
                <span>{item}</span>
                <span className="e3-saisei__marquee-dot" aria-hidden="true">
                  •
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
