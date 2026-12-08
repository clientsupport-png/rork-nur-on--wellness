import useEmblaCarousel from "embla-carousel-react";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { BookVisit } from "@/components/BookVisit";
import { useContent, useMediaUrl, useVideoUrl } from "@/cms/public";
import type { MediaSlot } from "@/cms/registry";
import { HOUR_CUTS, HOUR_FILM, HOUR_RATE } from "@/content/hourFilm";
import { prefersReducedMotion, REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import { E3ScatterHeading } from "../components/E3ScatterHeading";
import { E3ScrambleText } from "../components/E3ScrambleText";

type FallbackPreview = {
  title: string;
  poster: string;
  alt: string;
  focus?: string;
  clip?: { start: number; end?: number };
};

const FALLBACK_PREVIEWS: readonly FallbackPreview[] = [
  {
    title: "Arrival",
    poster: "/images/editorial-hour-1-v1.webp",
    alt: "A silhouetted figure enters a softly lit room.",
    clip: { start: 0, end: HOUR_CUTS[0] },
  },
  {
    title: "Treatment Suite",
    poster: "/images/editorial-hour-2-v1.webp",
    alt: "A person holding a cup beside sheer curtains.",
    focus: "42% 50%",
    clip: { start: HOUR_CUTS[0], end: HOUR_CUTS[1] },
  },
  {
    title: "Recovery Sanctuary",
    poster: "/images/deck-treatment-blush-sm.webp",
    alt: "A proposed treatment room in blush tones.",
    focus: "61% 50%",
  },
  {
    title: "Movement Studio",
    poster: "/images/editorial-hour-3-v1.webp",
    alt: "A hand on a stone ledge, reflected in still water.",
    clip: { start: HOUR_CUTS[1], end: HOUR_CUTS[2] },
  },
  {
    title: "Quiet Suite",
    poster: "/images/editorial-hour-4-v1.webp",
    alt: "Daylight beyond an arched doorway.",
    clip: { start: HOUR_CUTS[2] },
  },
  {
    title: "Considered Details",
    poster: "/images/begin_conversation_warm-sm.webp",
    alt: "Two armchairs beside a curtained window.",
  },
];

type StoryCardItem = {
  title: string;
  image: MediaSlot;
  videoUrl: string;
};

function PreviewCard({
  card,
  fallback,
  hourFilmSrc,
  reduced,
}: {
  card: StoryCardItem;
  fallback?: FallbackPreview;
  hourFilmSrc: string;
  reduced: boolean;
}) {
  const customPoster = useMediaUrl(card.image);
  const customVideo = useVideoUrl(card.videoUrl, "");
  const posterSrc = customPoster ?? fallback?.poster ?? FALLBACK_PREVIEWS[0].poster;
  const focus = card.image.focus || fallback?.focus;
  const alt = card.image.alt || fallback?.alt || card.title;
  const clip = customVideo
    ? { src: customVideo, start: 0, end: undefined as number | undefined }
    : fallback?.clip
      ? { src: hourFilmSrc, start: fallback.clip.start, end: fallback.clip.end }
      : undefined;

  const video = useRef<HTMLVideoElement>(null);
  const visible = useRef(false);
  const preference = useRef<"auto" | "play" | "pause">("auto");
  const [playing, setPlaying] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setFailed(false);
    setHasFrame(false);
    setNotice("");
  }, [clip?.src]);

  useEffect(() => {
    const player = video.current;
    if (!player || failed) return;
    visible.current = !("IntersectionObserver" in window);
    const sync = () => {
      const wantsPlayback = preference.current === "play" || (preference.current === "auto" && !reduced);
      if (visible.current && !document.hidden && wantsPlayback) void player.play().catch(() => {});
      else player.pause();
    };
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              visible.current = entry.isIntersecting && entry.intersectionRatio >= 0.3;
              sync();
            },
            { threshold: 0.3 },
          )
        : null;
    observer?.observe(player);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      player.pause();
    };
  }, [failed, reduced, clip?.src]);

  const toggle = () => {
    const player = video.current;
    if (!clip || !player) return;
    if (!player.paused) {
      preference.current = "pause";
      player.pause();
      return;
    }
    preference.current = "play";
    setNotice("");
    if (player.readyState > 0 && (player.ended || (clip.end !== undefined && player.currentTime >= clip.end))) {
      player.currentTime = clip.start;
    }
    void player.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setNotice("Could not play. Try again.");
    });
  };

  return (
    <article className="stories__card">
      <header className="stories__strip">
        <h3>{card.title}</h3>
      </header>
      <div className="stories__media" style={{ "--story-focus": focus } as CSSProperties}>
        <img src={posterSrc} alt={alt} loading="lazy" decoding="async" draggable={false} />
        {clip && !failed ? (
          <>
            <video
              key={clip.src}
              ref={video}
              src={clip.src}
              preload="none"
              playsInline
              muted
              loop={clip.end === undefined && clip.start === 0}
              aria-hidden="true"
              data-ready={hasFrame}
              onLoadedMetadata={({ currentTarget }) => {
                if (!customVideo) {
                  currentTarget.defaultPlaybackRate = HOUR_RATE;
                  currentTarget.playbackRate = HOUR_RATE;
                }
                currentTarget.currentTime = clip.start;
              }}
              onPlay={() => setPlaying(true)}
              onPlaying={() => setHasFrame(true)}
              onPause={() => setPlaying(false)}
              onEnded={({ currentTarget }) => {
                setPlaying(false);
                currentTarget.currentTime = clip.start;
                const wantsPlayback = preference.current === "play" || (preference.current === "auto" && !reduced);
                if (visible.current && !document.hidden && wantsPlayback) {
                  void currentTarget.play().catch(() => {});
                }
              }}
              onTimeUpdate={({ currentTarget }) => {
                if (!currentTarget.paused && clip.end !== undefined && currentTarget.currentTime >= clip.end) {
                  currentTarget.currentTime = clip.start;
                }
              }}
              onError={() => {
                setFailed(true);
                setNotice("Preview unavailable.");
              }}
            />
            <button
              type="button"
              className="stories__play"
              aria-label={`${playing ? "Pause" : "Play"} ${card.title} film`}
              onClick={toggle}
            >
              {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            </button>
          </>
        ) : null}
        <p className="stories__notice" role="status">{notice}</p>
      </div>
    </article>
  );
}

export function E3StoriesSection() {
  const stories = useContent("stories");
  const hour = useContent("hour");
  const hourFilmSrc = useVideoUrl(hour.videoUrl, HOUR_FILM);
  const cards = stories.cards.length > 0 ? stories.cards : FALLBACK_PREVIEWS.map((p) => ({
    title: p.title,
    image: { url: "", alt: p.alt, focus: p.focus ?? "50% 50%", concept: true },
    videoUrl: "",
  }));

  const [viewport, api] = useEmblaCarousel({
    align: "center",
    loop: true,
    slidesToScroll: 3,
    duration: 26,
    breakpoints: {
      "(max-width: 1023px)": { slidesToScroll: 2 },
      "(max-width: 619px)": { slidesToScroll: 1 },
    },
  });
  const [pagination, setPagination] = useState({ count: 0, current: 0 });
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);

  useEffect(() => {
    if (!api) return;
    const update = () => setPagination({ count: api.scrollSnapList().length, current: api.selectedScrollSnap() });
    update();
    api.on("select", update).on("reInit", update);
    return () => {
      api.off("select", update).off("reInit", update);
    };
  }, [api]);

  return (
    <section id="client-stories" className="stories is-opaque on-brown" aria-labelledby="stories-title">
      <header className="wrap stories__head">
        <p className="t-label">
          <E3ScrambleText text={stories.label || "Dwarka, New Delhi"} trigger="view" replayOnHover duration={740} />
        </p>
        <E3ScatterHeading
          as="h2"
          id="stories-title"
          className="title title--l"
          text={stories.heading || "Assessed, Practitioner-Led Care Under One Roof"}
          mode="scroll"
          scale={0.82}
        />
      </header>
      <div role="region" aria-roledescription="carousel" aria-label="Spaces and atmosphere previews">
        <div ref={viewport} id="stories-rail" className="stories__viewport">
          <div className="stories__track">
            {cards.map((card, index) => (
              <div
                key={`${index}-${card.title}`}
                className="stories__slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${cards.length}`}
              >
                <PreviewCard
                  card={card}
                  fallback={FALLBACK_PREVIEWS[index]}
                  hourFilmSrc={hourFilmSrc}
                  reduced={reduced}
                />
              </div>
            ))}
          </div>
        </div>
        {pagination.count > 1 ? (
          <div className="stories__pagination" role="group" aria-label="Carousel pages">
            {Array.from({ length: pagination.count }, (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Show preview page ${index + 1} of ${pagination.count}`}
                aria-current={index === pagination.current ? "page" : undefined}
                aria-controls="stories-rail"
                onClick={() => api?.scrollTo(index, prefersReducedMotion())}
              />
            ))}
          </div>
        ) : null}
      </div>
      <div className="wrap section-book"><BookVisit dark /></div>
    </section>
  );
}
