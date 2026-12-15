import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import { prefersReducedMotion } from "@/lib/env";

interface E3AboutBelieveSectionProps {
  onOpenBooking: () => void;
}

interface BeliefItem {
  numeral: "I" | "II" | "III";
  title: string;
  body: string;
  /** Reticle position over the glowing-skin portrait (%). */
  box: { top: string; left: string; size: string };
  /** Subtle 3D head tilt (deg) when this belief is focused. */
  tilt: { rx: number; ry: number };
}

const BELIEFS: readonly BeliefItem[] = [
  {
    numeral: "I",
    title: "Renewal is the philosophy.",
    body: "Care for how you look, feel, move and age, as one practice.",
    box: { top: "28%", left: "31%", size: "19%" },
    tilt: { rx: 3.8, ry: -6.2 },
  },
  {
    numeral: "II",
    title: "Considered care is the difference.",
    body: "We listen first, assess before treating, and explain every option.",
    box: { top: "46%", left: "52%", size: "18%" },
    tilt: { rx: -1.4, ry: 6.8 },
  },
  {
    numeral: "III",
    title: "Feeling well is the promise.",
    body: "A calm space you want to come back to, not a clinic you rush through.",
    box: { top: "61%", left: "26%", size: "20%" },
    tilt: { rx: -4.2, ry: -4.4 },
  },
];

export function E3AboutBelieveSection({ onOpenBooking }: E3AboutBelieveSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [userLocked, setUserLocked] = useState(false);
  const [inView, setInView] = useState(true);
  const [pointer, setPointer] = useState<{ rx: number; ry: number; tx: number; ty: number }>({
    rx: 0,
    ry: 0,
    tx: 0,
    ty: 0,
  });

  // Trigger entrance reveal when scrolled into view.
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Continuous automatic scan cycle across I -> II -> III so the face & reticles always stay alive.
  useEffect(() => {
    if (userLocked || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % BELIEFS.length);
    }, 2700);
    return () => window.clearInterval(timer);
  }, [userLocked]);

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || prefersReducedMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setPointer({
      rx: -ny * 4.2,
      ry: nx * 5.8,
      tx: nx * 8,
      ty: ny * 5,
    });
  };

  const handlePointerLeave = () => {
    setPointer({ rx: 0, ry: 0, tx: 0, ty: 0 });
    setUserLocked(false);
  };

  const active = BELIEFS[activeIndex];
  const stageStyle = {
    "--believe-rx": `${(pointer.rx + active.tilt.rx).toFixed(2)}deg`,
    "--believe-ry": `${(pointer.ry + active.tilt.ry).toFixed(2)}deg`,
    "--believe-tx": `${pointer.tx.toFixed(1)}px`,
    "--believe-ty": `${pointer.ty.toFixed(1)}px`,
    "--about-row": 4,
  } as CSSProperties;

  return (
    <section
      ref={sectionRef}
      id="what-we-believe"
      className={`about-layer about-believe${inView ? " is-visible" : ""}`}
      style={stageStyle}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-labelledby="about-believe-title"
    >
      <div className="about-believe__wrap">
        {/* Left Column: Eyebrow, Display Headline, Copy, CTA */}
        <div className="about-believe__intro">
          <span className="about-believe__pill">What we believe</span>
          <h2 id="about-believe-title" className="about-believe__title">
            <span>Three</span>
            <span>ideas we</span>
            <em className="about-believe__title-accent">hold on to.</em>
          </h2>
          <p className="about-believe__copy">
            They shape how we look at you, what we suggest, and what we leave out.
          </p>
          <button
            type="button"
            className="about-believe__cta"
            onClick={onOpenBooking}
          >
            <span>Book a consultation</span>
            <span className="about-believe__cta-circle" aria-hidden="true">
              <ArrowRight size={14} strokeWidth={2} />
            </span>
          </button>
        </div>

        {/* Center Column: 3D Breathing / Pointer-Responsive Portrait + Floating I / II / III Scan Reticles */}
        <div className="about-believe__portrait-col">
          <div className="about-believe__portrait-stage">
            <div className="about-believe__portrait-rig">
              <div className="about-believe__portrait-drift">
                <img
                  src="/images/e3-pin-glass-skin-editorial-v1.webp"
                  alt="Luminous glowing skin portrait mapped with NURION care focal zones"
                  className="about-believe__portrait-img"
                  loading="lazy"
                  decoding="async"
                />

                {/* Moving studio key-light reflection that glides across skin in sync with 3D head turn */}
                <span className="about-believe__portrait-sheen" aria-hidden="true" />

                {/* Interactive floating diagnostic reticles synced with the 3 beliefs */}
                {BELIEFS.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.numeral}
                      type="button"
                      className={`about-believe__reticle${isActive ? " is-active" : ""}`}
                      style={{
                        top: item.box.top,
                        left: item.box.left,
                        width: item.box.size,
                      }}
                      aria-label={`Highlight belief ${item.numeral}: ${item.title}`}
                      aria-pressed={isActive}
                      onMouseEnter={() => {
                        setUserLocked(true);
                        setActiveIndex(idx);
                      }}
                      onFocus={() => {
                        setUserLocked(true);
                        setActiveIndex(idx);
                      }}
                      onClick={() => {
                        setUserLocked(true);
                        setActiveIndex(idx);
                      }}
                    >
                      <span className="about-believe__reticle-scan" aria-hidden="true" />
                      <span className="about-believe__reticle-num">{item.numeral}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Soft pure-white radial & edge vignette blending portrait seamlessly into page */}
            <div className="about-believe__vignette" aria-hidden="true" />
          </div>
        </div>

        {/* Right Column: Three Roman-Numeral Beliefs */}
        <ol className="about-believe__list" role="list">
          {BELIEFS.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <li
                key={item.numeral}
                className={`about-believe__item${isActive ? " is-active" : ""}`}
                onMouseEnter={() => {
                  setUserLocked(true);
                  setActiveIndex(idx);
                }}
                onMouseLeave={() => setUserLocked(false)}
                onClick={() => {
                  setUserLocked(true);
                  setActiveIndex(idx);
                }}
              >
                <span className="about-believe__numeral" aria-hidden="true">
                  {item.numeral}
                </span>
                <div className="about-believe__item-body">
                  <h3 className="about-believe__item-title">{item.title}</h3>
                  <p className="about-believe__item-copy">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
