import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";

import { loadStage } from "@/gl/loadStage";
import { REDUCED_MOTION_QUERY, supportsWebGL2, useMediaQuery } from "@/lib/env";
import { experience, useExperience } from "@/state/experience";

// Eagerly warm the 3D water chunk so the live WebGL2 stage is ready from the start of the intro.
if (typeof window !== "undefined" && supportsWebGL2()) {
  void loadStage();
}
const Stage = lazy(loadStage);

/** How many times a lost water stage is rebuilt before the page settles for its still stand-ins. */
const MAX_WATER_RETRIES = 3;

/** If the water cannot be drawn (a failed chunk, a driver problem) the page carries on with its stand-ins. */
class StageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(): void {
    experience.set({ glFailed: true });
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

/** The still is always there. Live water starts once a scene comes within a screen of the viewport. */
function Water({ variant }: { variant: WaterVariant }) {
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  // The homepage has its own frozen shader composition for the finale under reduced motion.
  const still = variant === "lost" || (reduced && variant !== "home");
  const phase = useExperience((state) => state.phase);
  const glFailed = useExperience((state) => state.glFailed);
  const [enabled, setEnabled] = useState(
    () => variant === "home" && !still && !glFailed && supportsWebGL2(),
  );

  useEffect(() => {
    if (still || enabled || glFailed) return;
    if (variant !== "home" && phase !== "ready") return;
    const enable = () => {
      if (supportsWebGL2()) setEnabled(true);
      else experience.set({ glFailed: true });
    };
    // Boot immediately on the homepage so the live WebGL2 water runs behind the opening intro and Saisei.
    if (variant === "home") {
      enable();
      return;
    }
    const scenes = stage.current?.parentElement?.querySelectorAll('[data-scene="daylight"], [data-scene="finale"]');
    if (!scenes?.length) return;
    if (!("IntersectionObserver" in window)) { enable(); return; }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      enable();
    }, { rootMargin: `${window.innerHeight}px 0px` });
    scenes.forEach((scene) => observer.observe(scene));
    return () => observer.disconnect();
  }, [still, phase, enabled, glFailed, variant]);

  // A browser with many tabs open takes the oldest WebGL contexts away and does not hand them back.
  // That is not a reason to leave the closing scene flat for the rest of the visit: build the water
  // again, a few times at most, once the page is in front of the visitor.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!glFailed || still || !enabled || attempt >= MAX_WATER_RETRIES || !supportsWebGL2()) return;
    let timer = 0;
    const retry = () => {
      if (document.hidden) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        experience.set({ glFailed: false, glReady: false });
        setAttempt((value) => value + 1);
      }, 1200);
    };
    retry();
    document.addEventListener("visibilitychange", retry);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [glFailed, still, enabled, attempt]);

  return (
    <div ref={stage} className="water-stage" aria-hidden="true">
      {/* A stage that fails takes itself out of the page once the GPU has finished with it. */}
      {enabled && !still ? (
        <StageBoundary key={attempt}>
          <Suspense fallback={null}>
            <Stage />
          </Suspense>
        </StageBoundary>
      ) : null}
    </div>
  );
}

type WaterVariant = "home" | "page" | "book" | "lost";

/** Wrap only the public content; the fixed masthead and dialogs keep their own stacking order. */
export function WaterScroll({ variant, inert, children }: {
  variant: WaterVariant;
  inert?: boolean;
  children: ReactNode;
}) {
  const page = variant === "home" || variant === "page";
  return (
    <div className={`water-scroll water-scroll--${variant}${page ? " page" : ""}`} inert={inert}>
      <Water variant={variant} />
      {children}
    </div>
  );
}
