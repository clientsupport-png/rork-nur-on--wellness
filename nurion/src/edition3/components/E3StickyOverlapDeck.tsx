import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import { prefersReducedMotion } from "@/lib/env";
import { page } from "@/scroll/page";

interface E3StickyOverlapDeckProps {
  saisei: ReactNode;
  /** Stays in place above the menu card while that card slides up over the Saisei band. */
  strip?: ReactNode;
  menu: ReactNode;
  next: ReactNode;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/**
 * Sticky stacking deck orchestrating three distinct scroll-scrubbed transitions:
 * 1) Hero -> Saisei: sunlit water horizon emergence (--e3-p0-enter)
 * 2) Saisei -> THE Nurion MENU: sticky water curtain + 3D tilt-to-flat sheet & live fan (--e3-p1, --e3-p1-enter)
 * 3) THE Nurion MENU -> EIGHT AREAS OF CARE: sticky menu recession + architectural iris shutter (--e3-p2, --e3-p2-enter)
 */
export function E3StickyOverlapDeck({ saisei, strip, menu, next }: E3StickyOverlapDeckProps) {
  const deckRef = useRef<HTMLDivElement>(null);
  const saiseiSentinelRef = useRef<HTMLSpanElement>(null);
  const menuSentinelRef = useRef<HTMLSpanElement>(null);
  const nextSentinelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const deck = deckRef.current;
    const saiseiSentinel = saiseiSentinelRef.current;
    const menuSentinel = menuSentinelRef.current;
    const nextSentinel = nextSentinelRef.current;
    if (!deck || !saiseiSentinel || !menuSentinel || !nextSentinel) return;

    if (prefersReducedMotion()) {
      deck.style.setProperty("--e3-p0-enter", "1");
      deck.style.setProperty("--e3-p1", "0");
      deck.style.setProperty("--e3-p1-enter", "1");
      deck.style.setProperty("--e3-p2", "0");
      deck.style.setProperty("--e3-p2-enter", "1");
      return;
    }

    let vh = window.innerHeight || 900;
    let saiseiY = 0;
    let menuY = 0;
    let nextY = 0;
    let lastP0Enter = -1;
    let lastP1 = -1;
    let lastEnter1 = -1;
    let lastP2 = -1;
    let lastEnter2 = -1;

    const stop = page.follow({
      measure() {
        vh = Math.max(1, window.innerHeight || 900);
        const band = deck.querySelector<HTMLElement>(":scope > .e3-saisei");
        if (band) deck.style.setProperty("--e3-saisei-h", `${band.offsetHeight}px`);
        const scrollY = window.scrollY;
        saiseiY = saiseiSentinel.getBoundingClientRect().top + scrollY;
        menuY = menuSentinel.getBoundingClientRect().top + scrollY;
        nextY = nextSentinel.getBoundingClientRect().top + scrollY;
      },
      frame(y) {
        const raw0 = clamp01((y + vh - saiseiY) / (vh * 0.72));
        const enter0 = easeOutCubic(raw0);

        const raw1 = clamp01((y + vh - menuY) / vh);
        const enter1 = easeOutCubic(clamp01(raw1 / 0.72));

        const raw2 = clamp01((y + vh - nextY) / vh);
        const enter2 = easeOutCubic(clamp01(raw2 / 0.7));

        if (Math.abs(enter0 - lastP0Enter) > 0.0005) {
          lastP0Enter = enter0;
          deck.style.setProperty("--e3-p0-enter", enter0.toFixed(4));
        }
        if (Math.abs(raw1 - lastP1) > 0.0005) {
          lastP1 = raw1;
          deck.style.setProperty("--e3-p1", raw1.toFixed(4));
        }
        if (Math.abs(enter1 - lastEnter1) > 0.0005) {
          lastEnter1 = enter1;
          deck.style.setProperty("--e3-p1-enter", enter1.toFixed(4));
        }
        if (Math.abs(raw2 - lastP2) > 0.0005) {
          lastP2 = raw2;
          deck.style.setProperty("--e3-p2", raw2.toFixed(4));
        }
        if (Math.abs(enter2 - lastEnter2) > 0.0005) {
          lastEnter2 = enter2;
          deck.style.setProperty("--e3-p2-enter", enter2.toFixed(4));
        }
      },
    });

    page.invalidate();
    return stop;
  }, []);

  return (
    <div ref={deckRef} className="e3-sticky-deck">
      <span ref={saiseiSentinelRef} id="philosophy" className="e3-sticky-anchor" aria-hidden="true" />
      {saisei}
      {strip ? <div className="e3-sticky-strip">{strip}</div> : null}
      <span ref={menuSentinelRef} id="services" className="e3-sticky-anchor" aria-hidden="true" />
      <span id="experiences" className="e3-sticky-anchor" aria-hidden="true" />
      {menu}
      <span ref={nextSentinelRef} className="e3-sticky-anchor" aria-hidden="true" />
      {next}
    </div>
  );
}
