import { ArrowRight } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";
import { scroller } from "@/scroll/scroller";

import "../styles/e3-method.css";

interface E3SaiseiMethodSectionProps {
  onOpenBooking: () => void;
}

interface MethodStep {
  num: string;
  name: string;
  line: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
}

const METHOD_STEPS: readonly MethodStep[] = [
  {
    num: "01",
    name: "Consult",
    line: "Sit with our doctor and tell us what matters to you.",
    image: "/images/saisei-method-consult.jpg",
    imageAlt: "Doctor and guest reviewing a private Saisei consultation",
    imagePosition: "56% 22%",
  },
  {
    num: "02",
    name: "Map",
    line: "We read your skin, scalp and body with Hada Mapping and a Body Blueprint scan.",
    image: "/images/saisei-method-map.jpg",
    imageAlt: "Precision Hada Mapping skin diagnostic analysis",
    imagePosition: "50% 34%",
  },
  {
    num: "03",
    name: "Plan",
    line: "You get your plan in writing: what will help, what won't, and how long it takes.",
    image: "/images/saisei-method-plan.jpg",
    imageAlt: "Tailored clinical formulations planned in writing",
    imagePosition: "50% 28%",
  },
  {
    num: "04",
    name: "Renew",
    line: "Small, regular care adds up. That is 再生, life once more.",
    image: "/images/saisei-method-renew.jpg",
    imageAlt: "Calm restorative care session at Nurion",
    imagePosition: "50% 32%",
  },
];

const VIDEO = "/videos/saisei-method-scroll-v1.mp4";
const VIDEO_SMALL = "/videos/saisei-method-scroll-v1-sm.mp4";
const POSTER = "/images/saisei-method-scroll-poster.jpg";
const STEPS = METHOD_STEPS.length;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * "How we work · The Saisei Method".
 *
 * The section pins for the length of four screens of scrolling. Over that distance a full-width
 * film plays forwards as the page scrolls down and backwards as it scrolls up, and the four stages
 * (Consult, Map, Plan, Renew) take the lead one after another. An ivory wash sits between the film
 * and the words, so the copy always reads. Under reduced motion nothing pins or plays: the stages
 * are chosen by hand over a still frame.
 */
export function E3SaiseiMethodSection({ onOpenBooking }: E3SaiseiMethodSectionProps) {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const marksRef = useRef<(HTMLSpanElement | null)[]>([]);
  const activeStep = METHOD_STEPS[activeIndex] ?? METHOD_STEPS[0];

  // The film is chosen once, by screen width: the smaller cut for phones.
  const [videoSrc] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? VIDEO_SMALL : VIDEO,
  );

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video || reduced) return undefined;

    let top = 0;
    let span = 1;
    let target = 0;
    let current = 0;
    let frame = 0;
    let onScreen = false;
    let lastStep = -1;

    const measure = (): void => {
      const rect = section.getBoundingClientRect();
      top = rect.top + window.scrollY;
      span = Math.max(1, section.offsetHeight - window.innerHeight);
    };

    const draw = (): void => {
      frame = 0;
      // Ease towards where the scroll is, so the film glides between wheel notches.
      current += (target - current) * 0.16;
      if (Math.abs(target - current) < 0.0004) current = target;
      section.style.setProperty("--e3m-progress", current.toFixed(4));

      const duration = video.duration;
      if (Number.isFinite(duration) && duration > 0 && !video.seeking) {
        const time = current * Math.max(0, duration - 0.08);
        if (Math.abs(video.currentTime - time) > 0.03) video.currentTime = time;
      }
      if (current !== target && onScreen) frame = window.requestAnimationFrame(draw);
    };

    const update = (): void => {
      target = clamp01((window.scrollY - top) / span);
      const step = Math.min(STEPS - 1, Math.floor(target * STEPS));
      if (step !== lastStep) {
        lastStep = step;
        setActiveIndex(step);
      }
      if (!frame && onScreen) frame = window.requestAnimationFrame(draw);
    };

    const onResize = (): void => {
      measure();
      update();
    };

    // Some phones will not show a frame until the film has been started once.
    const prime = (): void => {
      video.pause();
      const started = video.play();
      if (started) started.then(() => video.pause()).catch(() => undefined);
      update();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen) {
          measure();
          update();
        }
      },
      { rootMargin: "25% 0px" },
    );
    const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;

    measure();
    update();
    observer.observe(section);
    resizeObserver?.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    if (video.readyState >= 1) prime();
    else video.addEventListener("loadedmetadata", prime, { once: true });

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
      video.removeEventListener("loadedmetadata", prime);
    };
  }, [reduced]);

  const selectStep = (index: number): void => {
    if (reduced) {
      setActiveIndex(index);
      return;
    }
    // Scrolling is what moves the stages: go to that stage's place in the pinned run.
    const mark = marksRef.current[index];
    if (mark) scroller.scrollTo(mark);
  };

  return (
    <section
      ref={sectionRef}
      id="saisei-method"
      className={`e3m is-opaque${reduced ? " e3m--still" : ""}`}
      aria-labelledby="saisei-method-title"
    >
      {/* Where each stage sits along the pinned run; a stage button scrolls to its mark. */}
      {METHOD_STEPS.map((step, index) => (
        <span
          key={step.num}
          ref={(node) => {
            marksRef.current[index] = node;
          }}
          className="e3m__mark"
          style={{ "--e3m-at": (index + 0.5) / STEPS } as CSSProperties}
          aria-hidden="true"
        />
      ))}

      <div className="e3m__pin">
        <video
          ref={videoRef}
          className="e3m__film"
          src={videoSrc}
          poster={POSTER}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
        />
        <div className="e3m__wash" aria-hidden="true" />

        <div className="e3m__inner">
          <div className="e3m__copy">
            <header className="e3m__head">
              <span className="e3m__pill">How we work · The Saisei Method</span>
              <h2 id="saisei-method-title" className="e3m__title">
                Every journey starts <span className="e3m__title-line">with <em>a conversation.</em></span>
              </h2>
            </header>

            <div className="e3m__steps" role="tablist" aria-label="The four steps of The Saisei Method">
              {METHOD_STEPS.map((step, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={step.num}
                    type="button"
                    role="tab"
                    id={`saisei-tab-${step.num}`}
                    aria-selected={isActive}
                    aria-controls="saisei-panel"
                    className={`e3m__step${isActive ? " is-active" : ""}`}
                    onClick={() => selectStep(index)}
                  >
                    <span className="e3m__step-num">{step.num}</span>
                    <span className="e3m__step-name">{step.name}</span>
                  </button>
                );
              })}
            </div>

            <button type="button" className="e3m__cta" onClick={onOpenBooking}>
              <span>Book a Saisei consult</span>
              <span className="e3m__cta-dot" aria-hidden="true">
                <ArrowRight size={15} strokeWidth={1.75} />
              </span>
            </button>
          </div>

          <div
            id="saisei-panel"
            role="tabpanel"
            aria-labelledby={`saisei-tab-${activeStep.num}`}
            className="e3m__visual"
          >
            {METHOD_STEPS.map((step, index) => (
              <img
                key={step.num}
                src={step.image}
                alt={index === activeIndex ? step.imageAlt : ""}
                aria-hidden={index === activeIndex ? undefined : true}
                className={`e3m__photo${index === activeIndex ? " is-active" : ""}`}
                style={{ objectPosition: step.imagePosition }}
                loading="lazy"
                decoding="async"
              />
            ))}
            <div className="e3m__caption" aria-live="polite">
              <span className="e3m__counter">
                {activeStep.num} / 0{STEPS}
              </span>
              <h3 className="e3m__caption-title">{activeStep.name}</h3>
              <p className="e3m__caption-line">{activeStep.line}</p>
            </div>
          </div>
        </div>

        {!reduced ? (
          <div className="e3m__scroll" aria-hidden="true">
            <span>Scroll to discover</span>
            <span className="e3m__scroll-track">
              <span className="e3m__scroll-fill" />
            </span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
