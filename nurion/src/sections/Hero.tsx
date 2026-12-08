import { useEffect, useRef, useState } from "react";
import { useContent, useMediaUrl, useVideoUrl } from "@/cms/public";
import { useExperience } from "@/state/experience";

const DEFAULT_FILM = "/videos/hero-opening-v1.mp4";
const DEFAULT_POSTER = "/images/editorial-hero-v1.webp";

export function Hero() {
  const hero = useContent("hero");
  const [lead, ...lines] = hero.filmCopy;
  const filmSrc = useVideoUrl(hero.videoUrl, DEFAULT_FILM);
  const posterSrc = useMediaUrl(hero.poster) ?? DEFAULT_POSTER;
  const player = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const entered = useExperience((state) => state.phase === "ready");

  useEffect(() => {
    setFailed(false);
  }, [filmSrc]);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const video = player.current;
    if (!video || !entered || reduced || failed) { video?.pause(); return; }
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.15 });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); video.pause(); };
  }, [entered, reduced, failed, filmSrc]);

  return (
    <section className="landscape is-opaque" id="top" aria-label="NURION opening landscape">
      <div className="landscape__frame">
        <img
          className="landscape__poster"
          src={posterSrc}
          alt=""
          style={hero.poster.focus ? { objectPosition: hero.poster.focus } : undefined}
          fetchPriority="high"
        />
        {reduced || failed ? null : (
          <video key={filmSrc} ref={player} className="landscape__film" src={filmSrc} poster={posterSrc}
            muted playsInline loop preload="auto" aria-hidden="true"
            onError={() => setFailed(true)} />
        )}
        <div className="landscape__caption">
          <p className="landscape__lead">{lead}</p>
          <p className="landscape__lines">{lines.join("\n")}</p>
        </div>
      </div>
    </section>
  );
}
