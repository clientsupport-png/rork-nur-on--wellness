import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";

import { cmsKey, cmsUrl } from "@/cms/config";
import { loungeDetails } from "@/content/brand";

import "../styles/e3-inside.css";

interface InsideTile {
  id: string;
  name: string;
  /** Path under /images or live HTTPS Instagram image/poster URL. */
  src: string;
  small?: string;
  /** Direct HTTPS MP4 video URL for Instagram Reels/Videos (auto-played muted in loop). */
  videoUrl?: string;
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
  videoUrl?: string;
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

function isSafeHttpsUrl(value: string | undefined): value is string {
  return typeof value === "string" && /^https:\/\//i.test(value.trim());
}

/**
 * Inside Nurion: continuous right-to-left Instagram carousel pulling live posts & Reels
 * from Supabase (`instagram-feed`). All videos auto-play muted in a seamless loop (never
 * shown paused), and clicking any card redirects directly to that post on Instagram.
 */
export function E3EnvironmentSection() {
  const [tiles, setTiles] = useState<readonly InsideTile[]>(FALLBACK_TILES);
  const [failedImgIds, setFailedImgIds] = useState<Record<string, true>>({});
  const [failedVideoIds, setFailedVideoIds] = useState<Record<string, true>>({});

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
            videoUrl:
              post.mediaType === "VIDEO" && isSafeHttpsUrl(post.videoUrl)
                ? post.videoUrl
                : undefined,
            alt,
            permalink: post.permalink,
            mediaType: post.mediaType ?? "IMAGE",
            isLive: true,
          });
        }
        if (liveTiles.length >= 3) {
          setTiles(liveTiles);
        }
      })
      .catch(() => {
        // Keep curated fallback tiles silently if offline or Edge Function is unreachable.
      });

    return () => controller.abort();
  }, []);

  const renderTile = (tile: InsideTile, index: number, copyIndex: number) => {
    const fallback = FALLBACK_TILES[index % FALLBACK_TILES.length];
    const useFallbackImg = Boolean(failedImgIds[tile.id]);
    const imgSrc = useFallbackImg ? fallback.src : tile.src;
    const imgSmall = useFallbackImg ? fallback.small : tile.small;
    const showVideo = Boolean(tile.videoUrl && !failedVideoIds[tile.id]);

    return (
      <a
        key={`${copyIndex}-${tile.id}`}
        href={tile.permalink}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={copyIndex === 1 ? -1 : undefined}
        aria-hidden={copyIndex === 1 || undefined}
        className="e3-inside__tile"
        aria-label={
          copyIndex === 0
            ? `${tile.name} — view post on Instagram (opens in a new tab)`
            : undefined
        }
      >
        <span className="e3-inside__frame">
          {showVideo ? (
            <video
              className="e3-inside__media"
              src={tile.videoUrl}
              poster={imgSrc}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              onCanPlay={(e) => {
                const v = e.currentTarget;
                if (v.paused) {
                  v.play().catch(() => {});
                }
              }}
              onError={() => {
                if (!failedVideoIds[tile.id]) {
                  setFailedVideoIds((prev) => ({ ...prev, [tile.id]: true }));
                }
              }}
            />
          ) : (
            <img
              className="e3-inside__media"
              src={imgSrc}
              {...(imgSmall
                ? {
                    srcSet: `${imgSmall} 700w, ${imgSrc} 1400w`,
                    sizes: "(min-width: 768px) 22vw, 56vw",
                  }
                : {})}
              alt={copyIndex === 0 ? tile.alt : ""}
              style={tile.focus ? { objectPosition: tile.focus } : undefined}
              loading="eager"
              decoding="async"
              draggable={false}
              onError={() => {
                if (tile.isLive && !failedImgIds[tile.id]) {
                  setFailedImgIds((prev) => ({ ...prev, [tile.id]: true }));
                }
              }}
            />
          )}
          <span className="e3-inside__badge e3-inside__badge--link" aria-hidden="true">
            <ArrowUpRight size={14} strokeWidth={1.9} />
          </span>
        </span>
      </a>
    );
  };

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
        className="e3-inside__marquee"
        role="region"
        aria-label="Instagram posts from @nurionlife"
      >
        <div className="e3-inside__track">
          <div className="e3-inside__group">
            {tiles.map((tile, index) => renderTile(tile, index, 0))}
          </div>
          <div className="e3-inside__group" aria-hidden="true">
            {tiles.map((tile, index) => renderTile(tile, index, 1))}
          </div>
        </div>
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
