import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cmsKey, cmsUrl } from "@/cms/config";
import { loungeDetails } from "@/content/brand";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import "../styles/e3-inside.css";

interface InsideTile {
  id: string;
  name: string;
  /** Path under /images or live HTTPS Instagram media URL. */
  src: string;
  small?: string;
  alt: string;
  focus?: string;
  permalink: string;
  mediaType?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  isLive?: boolean;
}

interface InstagramFeedItem {
  id?: string;
  caption?: string;
  title?: string;
  mediaType?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  imageUrl?: string;
  permalink?: string;
}

interface InstagramFeedPayload {
  ok?: boolean;
  posts?: InstagramFeedItem[];
}

const DEFAULT_INSTAGRAM_URL = loungeDetails.social[0].href;
const DEFAULT_SUPABASE_URL = "https://adyqrhnavkudwijnfcvv.supabase.co";
const FEED_LIMIT = 9;

const FALLBACK_TILES: readonly InsideTile[] = [
  {
    id: "arrival",
    name: "Arrival lounge",
    src: "/images/env_arrival_warm.webp",
    small: "/images/env_arrival_warm-sm.webp",
    alt: "A stone reception desk and a bare branch in a vase, in soft daylight",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "skin",
    name: "Skin studio",
    src: "/images/category-facials-client-v1.webp",
    small: "/images/category-facials-client-v1-sm.webp",
    alt: "A facial mask being brushed onto a guest's cheek",
    focus: "60% 40%",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "movement",
    name: "Movement studio",
    src: "/images/env_studio_warm.webp",
    small: "/images/env_studio_warm-sm.webp",
    alt: "Pilates reformers arranged in a sunlit studio",
    focus: "45% 60%",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "cocoon",
    name: "Onsen Cocoon",
    src: "/images/hero-slide-cocoon.jpg",
    alt: "The Onsen Cocoon pod glowing with red light",
    focus: "62% 50%",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "recovery",
    name: "Recovery sanctuary",
    src: "/images/env_recovery_warm.webp",
    small: "/images/env_recovery_warm-sm.webp",
    alt: "A linen daybed in an arched alcove beside a still pool",
    focus: "50% 60%",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "reformer",
    name: "Reformer Pilates",
    src: "/images/hero-slide-pilates.jpg",
    alt: "A guest in a bridge position on a Pilates reformer",
    focus: "60% 55%",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "corridor",
    name: "The corridor",
    src: "/images/env_corridor_warm.webp",
    small: "/images/env_corridor_warm-sm.webp",
    alt: "An arched corridor striped with sunlight",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "ayurveda",
    name: "Ayurveda suite",
    src: "/images/category-ayurveda-client-v1.webp",
    small: "/images/category-ayurveda-client-v1-sm.webp",
    alt: "Warm oil poured over a guest's forehead from a clay vessel",
    focus: "55% 55%",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
  {
    id: "treatment",
    name: "Treatment room",
    src: "/images/env_treatment_warm.webp",
    small: "/images/env_treatment_warm-sm.webp",
    alt: "A made treatment bed beside a paper lantern",
    permalink: DEFAULT_INSTAGRAM_URL,
  },
];

const STEP_MS = 2600;
/** How many photographs a phone shows at once; the strip slides to keep the open one in view. */
const PHONE_WINDOW = 5;

const formatIndex = (index: number) => `(${String(index + 1).padStart(2, "0")})`;

function isSafeHttpsUrl(value: string | undefined): value is string {
  return typeof value === "string" && /^https:\/\//i.test(value.trim());
}

/**
 * Inside Nurion: a single row of 4:5 Instagram photographs pulled from our Supabase
 * `instagram-feed` Edge Function (with curated lounge photography as seamless fallback).
 * One tile stands open at a time, advancing automatically; clicking any post opens it
 * directly on Instagram.
 */
export function E3EnvironmentSection() {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const [tiles, setTiles] = useState<readonly InsideTile[]>(FALLBACK_TILES);
  const [active, setActive] = useState(2);
  const [hovering, setHovering] = useState(false);
  const [taken, setTaken] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [failedIds, setFailedIds] = useState<Record<string, true>>({});
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const baseUrl = (cmsUrl || DEFAULT_SUPABASE_URL).replace(/\/+$/, "");
    const headers: Record<string, string> = { Accept: "application/json" };
    if (cmsKey) {
      headers.apikey = cmsKey;
    }

    fetch(`${baseUrl}/functions/v1/instagram-feed?limit=${FEED_LIMIT}`, {
      method: "GET",
      headers,
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<InstagramFeedPayload>) : null))
      .then((payload) => {
        if (!payload?.ok || !Array.isArray(payload.posts) || payload.posts.length === 0) return;
        const liveTiles: InsideTile[] = [];
        for (const post of payload.posts) {
          if (!post.id || !isSafeHttpsUrl(post.imageUrl) || !isSafeHttpsUrl(post.permalink)) {
            continue;
          }
          const title =
            post.title?.trim() || `Moment ${String(liveTiles.length + 1).padStart(2, "0")}`;
          const alt = post.caption?.trim() || `${title} on @nurionlife`;
          liveTiles.push({
            id: post.id,
            name: title,
            src: post.imageUrl,
            alt,
            permalink: post.permalink,
            mediaType: post.mediaType ?? "IMAGE",
            isLive: true,
          });
        }
        if (liveTiles.length >= 3) {
          setTiles(liveTiles);
          setActive((prev) => Math.min(prev, Math.floor(liveTiles.length / 2)));
        }
      })
      .catch(() => {
        // Keep curated fallback tiles silently if offline or Edge Function is not yet deployed.
      });

    return () => controller.abort();
  }, []);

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
    if (reduced || hovering || taken || !onScreen || tiles.length <= 1) return undefined;
    const timer = window.setTimeout(
      () => setActive((value) => (value + 1) % tiles.length),
      STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [active, hovering, onScreen, reduced, taken, tiles.length]);

  const phoneCount = Math.min(PHONE_WINDOW, tiles.length);
  const windowStart = Math.min(
    Math.max(active - Math.floor(phoneCount / 2), 0),
    Math.max(0, tiles.length - phoneCount),
  );

  return (
    <section
      id="gallery"
      className="e3-inside is-opaque"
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
        aria-label="Instagram posts from @nurionlife"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovering(true);
        }}
        onPointerLeave={() => setHovering(false)}
      >
        {tiles.map((tile, index) => {
          const isActive = index === active;
          const inPhoneWindow = index >= windowStart && index < windowStart + phoneCount;
          const fallback = FALLBACK_TILES[index % FALLBACK_TILES.length];
          const useFallbackImg = Boolean(failedIds[tile.id]);
          const imgSrc = useFallbackImg ? fallback.src : tile.src;
          const imgSmall = useFallbackImg ? fallback.small : tile.small;

          return (
            <a
              key={tile.id}
              href={tile.permalink}
              target="_blank"
              rel="noopener noreferrer"
              className={`e3-inside__tile${isActive ? " is-active" : ""}${
                inPhoneWindow ? "" : " is-outside"
              }`}
              aria-label={`${tile.name} — view post on Instagram (opens in a new tab)`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setActive(index);
              }}
              onFocus={() => setActive(index)}
              onClick={(event) => {
                // On touch screens, first tap opens the tile; tapping the open tile opens Instagram.
                const isCoarse =
                  typeof window !== "undefined" &&
                  window.matchMedia("(hover: none) and (pointer: coarse)").matches;
                if (isCoarse && !isActive) {
                  event.preventDefault();
                  setActive(index);
                  setTaken(true);
                }
              }}
            >
              <span className="e3-inside__caption" aria-hidden="true">
                <span className="e3-inside__count">{formatIndex(index)}</span>
                <span className="e3-inside__name">{tile.name}</span>
              </span>
              <span className="e3-inside__frame">
                <img
                  src={imgSrc}
                  {...(imgSmall
                    ? {
                        srcSet: `${imgSmall} 700w, ${imgSrc} 1400w`,
                        sizes: "(min-width: 768px) 24vw, 48vw",
                      }
                    : {})}
                  alt={tile.alt}
                  style={tile.focus ? { objectPosition: tile.focus } : undefined}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onError={() => {
                    if (tile.isLive && !failedIds[tile.id]) {
                      setFailedIds((prev) => ({ ...prev, [tile.id]: true }));
                    }
                  }}
                />
                {tile.mediaType === "VIDEO" ? (
                  <span className="e3-inside__badge e3-inside__badge--video" aria-hidden="true">
                    <Play size={12} fill="currentColor" strokeWidth={1.6} />
                  </span>
                ) : null}
                <span className="e3-inside__badge e3-inside__badge--link" aria-hidden="true">
                  <ArrowUpRight size={14} strokeWidth={1.9} />
                </span>
              </span>
            </a>
          );
        })}
      </div>

      <div className="e3-inside__foot">
        <a
          className="e3-inside__follow"
          href={DEFAULT_INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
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
