import { ArrowRight } from "lucide-react";
import { type CSSProperties, type PointerEvent, useEffect, useRef, useState } from "react";

import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";

import "../styles/e3-method.css";

const VIDEO = "/videos/saisei-method-scroll-v1.mp4";
const VIDEO_SMALL = "/videos/saisei-method-scroll-v1-sm.mp4";
const POSTER = "/images/saisei-method-scroll-poster.jpg";
/** The section pins only where the whole board fits on one screen. */
const PIN_QUERY = "(min-width: 1025px) and (min-height: 600px)";

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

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

/**
 * Edition 3 "HOW WE WORK · THE SAISEI METHOD" interactive 4-step journey section
 * with hover-sliding espresso capsule, living floating cellular motifs, continuous
 * ambient hairline traveler, and gentle cursor-responsive depth parallax.
 *
 * The board keeps its design; only what is behind it changed. A full-width film sits behind
 * the board under an ivory wash and plays with the scroll: forwards going down, backwards going
 * up. On desktop the section pins while the four stages take their turn.
 */
export function E3SaiseiMethodSection({ onOpenBooking }: E3SaiseiMethodSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [pulseKey, setPulseKey] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  useSectionScrollProgress(sectionRef, { enterOffset: 0.08, enterSpan: 0.86, includeRaw: true });
  const activeStep = METHOD_STEPS[activeIndex] ?? METHOD_STEPS[0];

  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const pinned = useMediaQuery(PIN_QUERY) && !reduced;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoSrc] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? VIDEO_SMALL : VIDEO,
  );

  // The film follows the scroll, eased so it glides between wheel notches. While pinned, the
  // scroll also moves the stages on, one quarter of the run each.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video || reduced) return undefined;

    let top = 0;
    let height = 1;
    let target = 0;
    let current = 0;
    let frame = 0;
    let onScreen = false;
    let lastStep = -1;

    const measure = (): void => {
      const rect = section.getBoundingClientRect();
      top = rect.top + window.scrollY;
      height = section.offsetHeight;
    };

    const draw = (): void => {
      frame = 0;
      current += (target - current) * 0.16;
      if (Math.abs(target - current) < 0.0004) current = target;
      section.style.setProperty("--e3-film", current.toFixed(4));
      const duration = video.duration;
      if (Number.isFinite(duration) && duration > 0 && !video.seeking) {
        const time = current * Math.max(0, duration - 0.08);
        if (Math.abs(video.currentTime - time) > 0.03) video.currentTime = time;
      }
      if (current !== target && onScreen) frame = window.requestAnimationFrame(draw);
    };

    const update = (): void => {
      const viewport = window.innerHeight;
      target = pinned
        ? clamp01((window.scrollY - top) / Math.max(1, height - viewport))
        : clamp01((window.scrollY - top + viewport) / Math.max(1, height + viewport));
      if (pinned) {
        const step = Math.min(METHOD_STEPS.length - 1, Math.floor(target * METHOD_STEPS.length));
        if (step !== lastStep) {
          const forwards = step > lastStep;
          lastStep = step;
          setDirection(forwards ? 1 : -1);
          setActiveIndex(step);
          setPulseKey((k) => k + 1);
        }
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
        if (onScreen) onResize();
      },
      { rootMargin: "25% 0px" },
    );
    const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;

    onResize();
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
  }, [reduced, pinned]);

  const selectStep = (nextIndex: number) => {
    if (nextIndex === activeIndex) return;
    setDirection(nextIndex > activeIndex ? 1 : -1);
    setActiveIndex(nextIndex);
    setPulseKey((k) => k + 1);
  };

  const handleBoardMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    boardRef.current.style.setProperty("--mx", nx.toFixed(3));
    boardRef.current.style.setProperty("--my", ny.toFixed(3));
  };

  const handleBoardLeave = () => {
    if (!boardRef.current) return;
    boardRef.current.style.setProperty("--mx", "0");
    boardRef.current.style.setProperty("--my", "0");
  };

  return (
    <section
      ref={sectionRef}
      id="saisei-method"
      className={`e3-method e3-method--film${pinned ? " is-pinned" : ""} is-opaque`}
      aria-labelledby="saisei-method-title"
    >
      <div className="e3-method__pin">
      <video
        ref={videoRef}
        className="e3-method__film"
        src={videoSrc}
        poster={POSTER}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
      />
      <div className="e3-method__wash" aria-hidden="true" />
      <div className="e3-method__outer">
        <div
          ref={boardRef}
          className="e3-method__board"
          onPointerMove={handleBoardMove}
          onPointerLeave={handleBoardLeave}
        >
          {/* Desktop Continuous Hairline Journey Track & Floating Cellular Motifs */}
          <svg
            className="e3-method__track-svg"
            viewBox="0 0 1180 680"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Left target node down -> bottom U-turn -> up into step pills */}
            <path
              d="M 88 286 L 88 544 Q 88 606 150 606 L 382 606 Q 444 606 444 544 L 444 470"
              pathLength={1}
              className="e3-method__line e3-method__line--seg1"
            />
            <path
              d="M 88 286 L 88 544 Q 88 606 150 606 L 382 606 Q 444 606 444 544 L 444 470"
              pathLength={1}
              className="e3-method__ambient-traveler e3-method__ambient-traveler--1"
            />

            {/* Top of step pills -> tall arch -> step horizontally into portrait card */}
            <path
              d="M 444 214 L 444 134 Q 444 58 524 58 Q 604 58 604 134 L 604 340 L 664 340"
              pathLength={1}
              className="e3-method__line e3-method__line--seg2"
            />
            <path
              d="M 444 214 L 444 134 Q 444 58 524 58 Q 604 58 604 134 L 604 340 L 664 340"
              pathLength={1}
              className="e3-method__ambient-traveler e3-method__ambient-traveler--2"
            />
            {pulseKey > 0 ? (
              <path
                key={pulseKey}
                d="M 444 214 L 444 134 Q 444 58 524 58 Q 604 58 604 134 L 604 340 L 664 340"
                pathLength={1}
                className="e3-method__pulse-path"
              />
            ) : null}

            {/* Bottom of portrait card -> U-turn -> up into CTA button */}
            <path
              d="M 796 520 L 796 566 Q 796 616 846 616 L 986 616 Q 1036 616 1036 566 L 1036 344"
              pathLength={1}
              className="e3-method__line e3-method__line--seg3"
            />
            <path
              d="M 796 520 L 796 566 Q 796 616 846 616 L 986 616 Q 1036 616 1036 566 L 1036 344"
              pathLength={1}
              className="e3-method__ambient-traveler e3-method__ambient-traveler--3"
            />

            {/* Subtle vertical spine behind the 4 step pills */}
            <line
              x1="444"
              y1="224"
              x2="444"
              y2="460"
              pathLength={1}
              className="e3-method__line e3-method__line--seg2"
            />

            {/* Start Target Node with gentle pulse ring */}
            <circle
              cx="88"
              cy="286"
              r="16"
              fill="#f4f0ea"
              stroke="#8b6952"
              strokeWidth="1.25"
              className="e3-method__target-ring"
            />
            <circle cx="88" cy="286" r="6.5" fill="#6d4834" className="e3-method__target-dot" />

            {/* Left Downward Chevrons (flowing ripple) */}
            <g
              className="e3-method__chev-down"
              stroke="#8b6952"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 103 332 L 109 339 L 115 332" />
              <path d="M 103 356 L 109 363 L 115 356" />
              <path d="M 103 380 L 109 387 L 115 380" />
            </g>

            {/* Right Upward Chevrons (flowing ripple upward to CTA) */}
            <g
              className="e3-method__chev-up"
              stroke="#8b6952"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M 1051 478 L 1057 471 L 1063 478" />
              <path d="M 1051 454 L 1057 447 L 1063 454" />
              <path d="M 1051 430 L 1057 423 L 1063 430" />
            </g>

            {/* Floating Stylized DNA / Cellular Ladder Motif (Left) */}
            <g className="e3-method__dna-wrap">
              <g
                transform="translate(214 404) rotate(-17)"
                stroke="#cbb49f"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="#cbb49f"
              >
                <line x1="-26" y1="-58" x2="26" y2="-58" />
                <circle cx="-26" cy="-58" r="3.4" />
                <circle cx="26" cy="-58" r="3.4" />

                <line x1="-15" y1="-41" x2="15" y2="-41" />
                <circle cx="-15" cy="-41" r="2.8" />
                <circle cx="15" cy="-41" r="2.8" />

                <circle cx="0" cy="-24" r="3.8" />

                <line x1="-16" y1="-7" x2="16" y2="-7" />
                <circle cx="-16" cy="-7" r="2.8" />
                <circle cx="16" cy="-7" r="2.8" />

                <line x1="-26" y1="10" x2="26" y2="10" />
                <circle cx="-26" cy="10" r="3.4" />
                <circle cx="26" cy="10" r="3.4" />

                <line x1="-14" y1="27" x2="14" y2="27" />
                <circle cx="-14" cy="27" r="2.8" />
                <circle cx="14" cy="27" r="2.8" />

                <circle cx="0" cy="44" r="3.8" />

                <line x1="-18" y1="61" x2="18" y2="61" />
                <circle cx="-18" cy="61" r="3" />
                <circle cx="18" cy="61" r="3" />

                <line x1="-26" y1="78" x2="26" y2="78" />
                <circle cx="-26" cy="78" r="3.4" />
                <circle cx="26" cy="78" r="3.4" />
              </g>
            </g>

            {/* Floating Ascending Dot Clusters */}
            <g className="e3-method__dots-a" fill="#cbb49f">
              <circle cx="264" cy="526" r="8.5" />
              <circle cx="288" cy="505" r="5" />
              <circle cx="305" cy="491" r="3" />
            </g>

            <g className="e3-method__dots-b" fill="#cbb49f">
              <circle cx="601" cy="544" r="8.5" />
              <circle cx="624" cy="524" r="5" />
              <circle cx="641" cy="510" r="3" />
            </g>
          </svg>

          {/* Header (Top-Left) */}
          <header className="e3-method__head">
            <span className="e3-method__pill">How we work · The Saisei Method</span>
            <h2 id="saisei-method-title" className="e3-method__title">
              Every journey starts
              <span className="e3-method__title-line2">
                with <em className="e3-method__title-accent">a conversation.</em>
              </span>
            </h2>
          </header>

          {/* Interactive Journey Stage */}
          <div className="e3-method__stage">
            {/* Step Selector Pills (hover or click to switch) */}
            <div
              className="e3-method__steps"
              role="tablist"
              aria-label="The four steps of The Saisei Method"
              style={{ "--step-idx": activeIndex } as CSSProperties}
            >
              <span className="e3-method__active-pill" aria-hidden="true" />
              {METHOD_STEPS.map((step, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={step.num}
                    type="button"
                    role="tab"
                    id={`saisei-tab-${step.num}`}
                    aria-selected={isActive}
                    aria-controls={`saisei-panel-${step.num}`}
                    className={`e3-method__step-btn${isActive ? " is-active" : ""}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse" || e.pointerType === "pen") {
                        selectStep(index);
                      }
                    }}
                    onFocus={() => selectStep(index)}
                    onClick={() => selectStep(index)}
                  >
                    <span className="e3-method__step-num">{step.num}</span>
                    <span className="e3-method__step-name">{step.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Portrait Card with Frosted Bottom Caption */}
            <div
              id={`saisei-panel-${activeStep.num}`}
              role="tabpanel"
              aria-labelledby={`saisei-tab-${activeStep.num}`}
              className="e3-method__visual-card"
              data-dir={direction}
            >
              {METHOD_STEPS.map((step, index) => (
                <img
                  key={step.num}
                  src={step.image}
                  alt={step.imageAlt}
                  className={`e3-method__visual-img${index === activeIndex ? " is-active" : ""}`}
                  style={{ objectPosition: step.imagePosition }}
                  loading="lazy"
                  decoding="async"
                />
              ))}

              <div
                key={activeStep.num}
                className={`e3-method__glass-box e3-method__glass-box--${direction > 0 ? "fwd" : "bwd"}`}
              >
                <span className="e3-method__counter">
                  {activeStep.num} / 0{METHOD_STEPS.length}
                </span>
                <h3 className="e3-method__card-title">{activeStep.name}</h3>
                <p className="e3-method__card-line">{activeStep.line}</p>
              </div>
            </div>

            {/* Right Action Column: Floating Cellular Emblem Tile + Book CTA */}
            <div className="e3-method__right-col">
              <div
                className="e3-method__emblem-tile"
                aria-hidden="true"
                data-step={activeIndex}
              >
                <svg
                  width="116"
                  height="116"
                  viewBox="0 0 120 120"
                  fill="none"
                  className="e3-method__emblem-svg"
                >
                  {/* Diagonal cellular regeneration metaball symbol */}
                  <circle cx="24" cy="96" r="3.4" fill="#472518" />
                  <circle cx="34" cy="86" r="5.2" fill="#472518" />
                  <path
                    d="M 42 64 C 48 54 64 52 72 44 C 77 39 85 37 90 42 C 95 47 93 56 87 61 C 80 67 74 58 66 64 C 58 70 66 80 57 86 C 48 92 36 86 35 76 C 34 71 38 68 42 64 Z"
                    fill="#472518"
                  />
                  <circle cx="51" cy="72" r="13.5" fill="#472518" />
                  <circle cx="80" cy="46" r="9.5" fill="#472518" />
                  <circle cx="94" cy="32" r="4.8" fill="#472518" />
                  <circle cx="102" cy="24" r="2.8" fill="#472518" />
                </svg>
              </div>

              <button
                type="button"
                className="e3-method__cta-btn"
                onClick={onOpenBooking}
              >
                <span>Book a Saisei consult</span>
                <ArrowRight size={15} strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
      {pinned ? (
        <div className="e3-method__scroll" aria-hidden="true">
          <span>Scroll to discover</span>
          <span className="e3-method__scroll-track">
            <span className="e3-method__scroll-fill" />
          </span>
        </div>
      ) : null}
      </div>
    </section>
  );
}
