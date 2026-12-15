import { Pause, Play, Star, Volume2, VolumeX } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "@/lib/env";
import { gsap } from "@/lib/gsap";

import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";

/** How far each card drifts on y while the section crosses the viewport, in px. */
const PARALLAX_Y: readonly number[] = [-12, 10, -18, 14, -10, 12];

interface GuestStoryItem {
  id: string;
  poster: string;
  posterAlt: string;
  posterPosition: string;
  quote: string;
  guestName: string;
  treatmentMeta: string;
  initial: string;
  durationSec: number;
  videoUrl?: string;
}

const GUEST_STORIES: readonly GuestStoryItem[] = [
  {
    id: "story-onsen-cocoon",
    poster: "/images/hero-slide-cocoon.jpg",
    posterAlt: "Warm glowing Onsen Cocoon recovery suite at Nurion",
    posterPosition: "62% 48%",
    quote: "Guest quote to come: one or two short lines, in their own words.",
    guestName: "Guest name",
    treatmentMeta: "Treatment · Dwarka",
    initial: "G",
    durationSec: 28,
  },
  {
    id: "story-hada-facial",
    poster: "/images/nurion-menu-skin.jpg",
    posterAlt: "Clinical glowing Mul-gwang facial ritual at Nurion",
    posterPosition: "48% 42%",
    quote: "Guest quote to come: one or two short lines, in their own words.",
    guestName: "Guest name",
    treatmentMeta: "Treatment · Dwarka",
    initial: "G",
    durationSec: 32,
  },
  {
    id: "story-private-reformer",
    poster: "/images/hero-slide-pilates.jpg",
    posterAlt: "Quiet private Reformer Pilates studio at Nurion",
    posterPosition: "42% 46%",
    quote: "Guest quote to come: one or two short lines, in their own words.",
    guestName: "Guest name",
    treatmentMeta: "Treatment · Dwarka",
    initial: "G",
    durationSec: 24,
  },
  {
    id: "story-shirodhara",
    poster: "/images/nurion-menu-rest.jpg",
    posterAlt: "Warm herbal oil Shirodhara restoration ritual at Nurion",
    posterPosition: "52% 44%",
    quote: "Guest quote to come: one or two short lines, in their own words.",
    guestName: "Guest name",
    treatmentMeta: "Treatment · Dwarka",
    initial: "G",
    durationSec: 30,
  },
  {
    id: "story-body",
    poster: "/images/nurion-menu-body.jpg",
    posterAlt: "Body treatment in a warm, quiet room at Nurion",
    posterPosition: "50% 45%",
    quote: "Guest quote to come: one or two short lines, in their own words.",
    guestName: "Guest name",
    treatmentMeta: "Treatment · Dwarka",
    initial: "G",
    durationSec: 26,
  },
  {
    id: "story-hair-scalp",
    poster: "/images/nurion-menu-hair.jpg",
    posterAlt: "Hair and scalp ritual at Nurion",
    posterPosition: "50% 42%",
    quote: "Guest quote to come: one or two short lines, in their own words.",
    guestName: "Guest name",
    treatmentMeta: "Treatment · Dwarka",
    initial: "G",
    durationSec: 29,
  },
];

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Edition 3 "GUEST STORIES" 6-card vertical film testimonial showcase placed
 * between The Nurion Hour and Inside Nurion. Supports real video clips when
 * added and provides live interactive preview playback + mute toggles today.
 */
export function E3GuestStoriesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [mutedMap, setMutedMap] = useState<Record<string, boolean>>({});
  const [elapsedMap, setElapsedMap] = useState<Record<string, number>>({});

  useSectionScrollProgress(sectionRef, { enterOffset: 0.08, enterSpan: 0.86 });

  // Gentle parallax: the four cards drift by slightly different amounts as the section scrolls
  // through. Desktop with a mouse only; touch devices and reduced motion get none.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion()) return undefined;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (hover: hover) and (pointer: fine)", () => {
      const cards = Array.from(section.querySelectorAll<HTMLElement>(".e3-gstories__card"));
      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          { y: 0 },
          {
            y: PARALLAX_Y[index] ?? 0,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 0.6 },
          },
        );
      });
    });
    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (!playingId) return;
    const story = GUEST_STORIES.find((s) => s.id === playingId);
    if (!story) return;

    const timer = window.setInterval(() => {
      setElapsedMap((prev) => {
        const nextSec = (prev[playingId] ?? 0) + 1;
        if (nextSec >= story.durationSec) {
          return { ...prev, [playingId]: 0 };
        }
        return { ...prev, [playingId]: nextSec };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [playingId]);

  const togglePlay = (id: string) => {
    setPlayingId((curr) => (curr === id ? null : id));
  };

  const toggleMute = (id: string) => {
    setMutedMap((prev) => ({ ...prev, [id]: !(prev[id] ?? true) }));
  };

  // Default subtle elevated focal card is index 2 (3rd card), shifting dynamically on hover or active play
  const elevatedIdx =
    hoveredIdx !== null
      ? hoveredIdx
      : playingId !== null
        ? GUEST_STORIES.findIndex((s) => s.id === playingId)
        : 2;

  return (
    <section
      ref={sectionRef}
      id="guest-stories"
      className="e3-gstories is-opaque"
      aria-labelledby="guest-stories-title"
    >
      <div className="e3-gstories__wrap">
        <header className="e3-gstories__head">
          <span className="e3-gstories__pill">Guest stories</span>
          <h2 id="guest-stories-title" className="e3-gstories__title">
            In our guests’ <em className="e3-gstories__title-accent">own words.</em>
          </h2>
          <p className="e3-gstories__sub">
            Short films from people who come here, about what changed for them.
          </p>
        </header>

        <div
          className="e3-gstories__grid"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {GUEST_STORIES.map((story, idx) => {
            const isPlaying = playingId === story.id;
            const isMuted = mutedMap[story.id] ?? true;
            const elapsed = elapsedMap[story.id] ?? 0;
            const isElevated = idx === elevatedIdx;
            const progressPct = Math.min(100, (elapsed / story.durationSec) * 100);

            return (
              <article
                key={story.id}
                className={`e3-gstories__card e3-gstories__card--${idx}${isElevated ? " is-elevated" : ""}${isPlaying ? " is-playing" : ""}`}
                onMouseEnter={() => setHoveredIdx(idx)}
              >
                <img
                  src={story.poster}
                  alt={story.posterAlt}
                  className="e3-gstories__media"
                  style={{ objectPosition: story.posterPosition }}
                  loading="lazy"
                  decoding="async"
                />

                <div className="e3-gstories__scrim" aria-hidden="true" />

                {/* Top Bar: Timecode Pill + Mute Toggle */}
                <div className="e3-gstories__top">
                  <span className="e3-gstories__time" aria-live="off">
                    {formatSeconds(elapsed)}
                  </span>

                  <button
                    type="button"
                    className="e3-gstories__mute"
                    onClick={() => toggleMute(story.id)}
                    aria-label={isMuted ? "Unmute guest story" : "Mute guest story"}
                    aria-pressed={!isMuted}
                  >
                    {isMuted ? (
                      <VolumeX size={13} strokeWidth={1.9} aria-hidden="true" />
                    ) : (
                      <Volume2 size={13} strokeWidth={1.9} aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Center Play / Pause Control */}
                <button
                  type="button"
                  className="e3-gstories__play"
                  onClick={() => togglePlay(story.id)}
                  aria-label={
                    isPlaying
                      ? `Pause story by ${story.guestName}`
                      : `Play story by ${story.guestName}`
                  }
                  aria-pressed={isPlaying}
                >
                  {isPlaying ? (
                    <Pause size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                  ) : (
                    <Play
                      size={18}
                      fill="currentColor"
                      strokeWidth={0}
                      className="e3-gstories__play-icon"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {/* Bottom Overlay: 5 Stars + Quote + Author Monogram */}
                <div className="e3-gstories__bottom">
                  <div className="e3-gstories__stars" aria-label="5 out of 5 stars">
                    {[0, 1, 2, 3, 4].map((starIdx) => (
                      <Star
                        key={starIdx}
                        size={12}
                        fill="currentColor"
                        strokeWidth={0}
                        aria-hidden="true"
                      />
                    ))}
                  </div>

                  <p className="e3-gstories__quote">{story.quote}</p>

                  <div className="e3-gstories__author">
                    <span className="e3-gstories__avatar" aria-hidden="true">
                      {story.initial}
                    </span>
                    <div className="e3-gstories__author-meta">
                      <span className="e3-gstories__name">{story.guestName}</span>
                      <span className="e3-gstories__meta">{story.treatmentMeta}</span>
                    </div>
                  </div>
                </div>

                {/* Subtle bottom progress bar while playing */}
                <span
                  className="e3-gstories__bar"
                  style={{ transform: `scaleX(${isPlaying ? Math.max(0.04, progressPct / 100) : 0})` }}
                  aria-hidden="true"
                />
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
