import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { loungeDetails } from "@/content/brand";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import "../styles/e3-inside.css";

interface InsideTile {
  id: string;
  name: string;
  /** Path under /images. Photographs with a small rendition list it in `small`. */
  src: string;
  small?: string;
  alt: string;
  focus?: string;
}

const TILES: readonly InsideTile[] = [
  {
    id: "arrival",
    name: "Arrival lounge",
    src: "/images/env_arrival_warm.webp",
    small: "/images/env_arrival_warm-sm.webp",
    alt: "A stone reception desk and a bare branch in a vase, in soft daylight",
  },
  {
    id: "skin",
    name: "Skin studio",
    src: "/images/category-facials-client-v1.webp",
    small: "/images/category-facials-client-v1-sm.webp",
    alt: "A facial mask being brushed onto a guest's cheek",
    focus: "60% 40%",
  },
  {
    id: "movement",
    name: "Movement studio",
    src: "/images/env_studio_warm.webp",
    small: "/images/env_studio_warm-sm.webp",
    alt: "Pilates reformers arranged in a sunlit studio",
    focus: "45% 60%",
  },
  {
    id: "cocoon",
    name: "Onsen Cocoon",
    src: "/images/hero-slide-cocoon.jpg",
    alt: "The Onsen Cocoon pod glowing with red light",
    focus: "62% 50%",
  },
  {
    id: "recovery",
    name: "Recovery sanctuary",
    src: "/images/env_recovery_warm.webp",
    small: "/images/env_recovery_warm-sm.webp",
    alt: "A linen daybed in an arched alcove beside a still pool",
    focus: "50% 60%",
  },
  {
    id: "reformer",
    name: "Reformer Pilates",
    src: "/images/hero-slide-pilates.jpg",
    alt: "A guest in a bridge position on a Pilates reformer",
    focus: "60% 55%",
  },
  {
    id: "corridor",
    name: "The corridor",
    src: "/images/env_corridor_warm.webp",
    small: "/images/env_corridor_warm-sm.webp",
    alt: "An arched corridor striped with sunlight",
  },
  {
    id: "ayurveda",
    name: "Ayurveda suite",
    src: "/images/category-ayurveda-client-v1.webp",
    small: "/images/category-ayurveda-client-v1-sm.webp",
    alt: "Warm oil poured over a guest's forehead from a clay vessel",
    focus: "55% 55%",
  },
  {
    id: "treatment",
    name: "Treatment room",
    src: "/images/env_treatment_warm.webp",
    small: "/images/env_treatment_warm-sm.webp",
    alt: "A made treatment bed beside a paper lantern",
  },
];

const STEP_MS = 2600;
/** How many photographs a phone shows at once; the strip slides to keep the open one in view. */
const PHONE_WINDOW = 5;

const formatIndex = (index: number) => `(${String(index + 1).padStart(2, "0")})`;

/**
 * Inside Nurion: one row of the lounge's photographs. One stands open, taller and wider, with its
 * number and name above it; the rest wait as small tiles. The open photograph moves along the row
 * by itself, and hovering, focusing or tapping a tile opens that one instead.
 */
export function E3EnvironmentSection() {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const [active, setActive] = useState(2);
  const [hovering, setHovering] = useState(false);
  const [taken, setTaken] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = rowRef.current;
    if (!node || !("IntersectionObserver" in window)) {
      setOnScreen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduced || hovering || taken || !onScreen) return undefined;
    const timer = window.setTimeout(() => setActive((value) => (value + 1) % TILES.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [active, hovering, onScreen, reduced, taken]);

  const windowStart = Math.min(
    Math.max(active - Math.floor(PHONE_WINDOW / 2), 0),
    TILES.length - PHONE_WINDOW,
  );
  const instagramHref = loungeDetails.social[0].href;

  return (
    <section
      id="gallery"
      className="lounge-gallery is-opaque e3-inside"
      data-scene="daylight"
      aria-labelledby="gallery-title"
    >
      <header className="e3-inside__head">
        <span className="e3-inside__pill">Inside Nurion · @nurionlife</span>
        <h2 id="gallery-title" className="e3-inside__title">
          See what a day here <em className="e3-inside__title-accent">looks like.</em>
        </h2>
        <p className="e3-inside__lead">
          Rooms, rituals and small moments from the lounge, on our Instagram.
        </p>
      </header>

      <div
        ref={rowRef}
        className="e3-inside__row"
        role="group"
        aria-label="Photographs from the lounge"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovering(true);
        }}
        onPointerLeave={() => setHovering(false)}
      >
        {TILES.map((tile, index) => {
          const isActive = index === active;
          const inPhoneWindow = index >= windowStart && index < windowStart + PHONE_WINDOW;
          return (
            <button
              key={tile.id}
              type="button"
              className={`e3-inside__tile${isActive ? " is-active" : ""}${
                inPhoneWindow ? "" : " is-outside"
              }`}
              aria-pressed={isActive}
              aria-label={`${tile.name}, photograph ${index + 1} of ${TILES.length}`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setActive(index);
              }}
              onFocus={() => setActive(index)}
              onClick={() => {
                setActive(index);
                setTaken(true);
              }}
            >
              <span className="e3-inside__caption" aria-hidden="true">
                <span className="e3-inside__count">{formatIndex(index)}</span>
                <span className="e3-inside__name">{tile.name}</span>
              </span>
              <span className="e3-inside__frame">
                <img
                  src={tile.src}
                  {...(tile.small
                    ? {
                        srcSet: `${tile.small} 700w, ${tile.src} 1400w`,
                        sizes: "(min-width: 768px) 24vw, 48vw",
                      }
                    : {})}
                  alt={tile.alt}
                  style={tile.focus ? { objectPosition: tile.focus } : undefined}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </span>
            </button>
          );
        })}
      </div>

      <div className="e3-inside__foot">
        <a
          className="e3-inside__follow"
          href={instagramHref}
          target="_blank"
          rel="noreferrer"
          aria-label="Follow @nurionlife on Instagram (opens in a new tab)"
        >
          <span>Follow @nurionlife</span>
          <span className="e3-inside__follow-circle" aria-hidden="true">
            <ArrowRight size={15} />
          </span>
        </a>
      </div>
    </section>
  );
}
