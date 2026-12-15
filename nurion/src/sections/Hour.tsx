import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BookVisit } from "@/components/BookVisit";
import { useContent, useMediaUrl, useVideoUrl } from "@/cms/public";
import { HOUR_CUTS, HOUR_PLAYBACK, HOUR_RATE } from "@/content/hourFilm";
import { E3ScatterHeading } from "@/edition3/components/E3ScatterHeading";
import { E3ScrambleText } from "@/edition3/components/E3ScrambleText";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

const POSTER = "/images/nurion-hour-poster.jpg";

function playFilm(video: HTMLVideoElement, trigger: "auto" | "tap") {
  video.defaultPlaybackRate = HOUR_RATE;
  video.playbackRate = HOUR_RATE;
  video.muted = true;
  if (import.meta.env.DEV) console.debug(`hour_film_play_requested trigger=${trigger}`);
  return video.play();
}

function wasInterrupted(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

export function Hour() {
  const hour = useContent("hour");
  const filmSrc = useVideoUrl(hour.videoUrl, HOUR_PLAYBACK);
  const posterSrc = useMediaUrl(hour.poster) ?? POSTER;
  const player = useRef<HTMLVideoElement>(null);
  // The film waits behind its still and a play sign; it starts only when the guest asks.
  const preference = useRef<"auto" | "play" | "pause">("pause");
  const autoplayBlocked = useRef(false);
  const [step, setStep] = useState(0);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [playback, setPlayback] = useState<"paused" | "loading" | "playing">("paused");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const staticStages = failed || (reduced && !hasPlayed);
  const active = playback !== "paused";

  useEffect(() => {
    setFailed(false);
    setNotice("");
  }, [filmSrc]);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    let visible = !("IntersectionObserver" in window);
    const sync = () => {
      const wantsPlayback = preference.current === "play" || (preference.current === "auto" && !reduced);
      if (visible && !document.hidden && wantsPlayback) {
        if (video.paused && !video.error && !autoplayBlocked.current) {
          void playFilm(video, "auto").catch((error: unknown) => {
            if (wasInterrupted(error)) return;
            autoplayBlocked.current = true;
            if (import.meta.env.DEV) console.debug("hour_film_autoplay_blocked");
          });
        }
      } else video.pause();
    };
    const observer = "IntersectionObserver" in window ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      sync();
    }, { threshold: 0.25 }) : null;
    observer?.observe(video);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [reduced, filmSrc]);

  const togglePlayback = () => {
    const video = player.current;
    if (!video) return;
    if (!video.paused && !video.error) {
      preference.current = "pause";
      video.pause();
      return;
    }
    preference.current = "play";
    autoplayBlocked.current = false;
    setNotice("");
    if (video.error) video.load();
    // Keep play() in the tap itself so Safari can use the user gesture.
    void playFilm(video, "tap").catch((error: unknown) => {
      if (wasInterrupted(error)) return;
      autoplayBlocked.current = true;
      setPlayback("paused");
      if (!video.error) setNotice("Couldn’t start the film. Try again.");
      if (import.meta.env.DEV) console.debug("hour_film_manual_play_rejected");
    });
  };

  return (
    <section className="hour is-opaque on-brown" aria-labelledby="hour-title">
      <div className="hour__frame">
        <header className="hour__head">
          <p><E3ScrambleText text={hour.label} trigger="view" replayOnHover duration={720} /></p>
          <E3ScatterHeading as="h2" id="hour-title" text={hour.title.join(" ")} mode="scroll" scale={0.82} />
          <BookVisit dark className="hour__book" />
        </header>
        <div className="hour__picture">
          <video key={filmSrc} aria-hidden="true" ref={player} className="hour__film" src={filmSrc} poster={posterSrc}
            width={1600} height={900} preload="none" muted playsInline loop
            onPlay={() => setPlayback("loading")}
            onPlaying={() => {
              setHasPlayed(true);
              setFailed(false);
              setNotice("");
              setPlayback("playing");
              if (import.meta.env.DEV) console.debug("hour_film_playing");
            }}
            onWaiting={({ currentTarget }) => { if (!currentTarget.paused) setPlayback("loading"); }}
            onPause={() => {
              setPlayback("paused");
              if (import.meta.env.DEV) console.debug("hour_film_paused");
            }}
            onTimeUpdate={({ currentTarget }) => {
              const nextCut = HOUR_CUTS.findIndex(cut => currentTarget.currentTime < cut);
              setStep(nextCut === -1 ? HOUR_CUTS.length : nextCut);
            }}
            onError={({ currentTarget }) => {
              setFailed(true);
              setPlayback("paused");
              setNotice("The film couldn’t load. Try again.");
              if (import.meta.env.DEV) console.debug(`hour_film_error code=${currentTarget.error?.code ?? "unknown"}`);
            }} />
          <div className="hour__grade" aria-hidden="true" />
          {!active ? (
            <button type="button" className="hour__play" onClick={togglePlayback}
              aria-label={failed ? "Retry the Nurion hour film" : "Play the Nurion hour film"}>
              <Play size={26} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <div className="hour__details">
          <ol className="hour__stages" data-static={staticStages} role="list">
            {hour.stages.map((stage, index) => (
              <li key={stage.id} className="hour__stage" data-on={index === step} aria-hidden={!staticStages && index !== step}>
                <h3 className="hour__name">{stage.name}</h3>
                <p className="hour__line">{stage.line}</p>
              </li>
            ))}
          </ol>
          <button type="button" className="hour__control" onClick={togglePlayback}
            aria-label={playback === "loading" ? "Loading film. Pause playback" : undefined}>
            {active ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {playback === "loading" ? "Loading film…" : active ? "Pause film" : failed ? "Retry film" : "Play film"}
          </button>
          <p className="hour__notice" role="status">{notice}</p>
        </div>
      </div>
    </section>
  );
}
