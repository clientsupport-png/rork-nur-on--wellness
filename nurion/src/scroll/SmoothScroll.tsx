import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";

import { hasFinePointer, prefersReducedMotion } from "@/lib/env";
import { gsap } from "@/lib/gsap";

import { page } from "./page";
import { bindLenis, onAnchorClick } from "./scroller";

/**
 * Starts the page's clock, and gives a mouse wheel or a trackpad inertia (Lenis, stepped at the head of
 * every frame so the words and the water read one scroll position).
 *
 * A finger keeps the platform's own scrolling: it already runs off the main thread at the screen's full
 * refresh rate, and nothing written in script improves on it. Reduced motion scrolls natively too.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.addEventListener("click", onAnchorClick);

    const reduced = prefersReducedMotion();
    // A frame that arrives late is shown where it should be by now, not where it would have been.
    if (!reduced) gsap.ticker.lagSmoothing(0);

    let detach = (): void => undefined;
    if (!reduced && hasFinePointer()) {
      const instance = new Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false, autoRaf: false });
      const release = page.before((time) => instance.raf(time * 1000));
      bindLenis(instance);
      detach = () => {
        release();
        bindLenis(null);
        instance.destroy();
      };
    }

    const stop = page.start();

    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) page.invalidate();
    });

    return () => {
      alive = false;
      document.removeEventListener("click", onAnchorClick);
      detach();
      stop();
    };
  }, []);

  return <>{children}</>;
}
