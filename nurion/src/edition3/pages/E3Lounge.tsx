import { ArrowRight, MapPin, MessageCircle, Pause, Phone, Play, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useContent } from "@/cms/public";
import { loungeDetails } from "@/content/brand";
import { HOUR_CUTS, HOUR_PLAYBACK, HOUR_RATE } from "@/content/hourFilm";
import { conceptSources, environmentImages } from "@/content/imagery";
import { loungePage } from "@/content/pages";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import { E3Layout, useE3Booking } from "../components/E3Layout";
import { E3PageHeader } from "../components/E3PageHeader";
import { E3Reveal } from "../components/E3Reveal";

const HOUR_POSTER = "/images/editorial-hour-1-v1.webp";

function playHourFilm(video: HTMLVideoElement) {
  video.defaultPlaybackRate = HOUR_RATE;
  video.playbackRate = HOUR_RATE;
  video.muted = true;
  return video.play();
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

function E3LoungeHourFilm() {
  const hour = useContent("hour");
  const player = useRef<HTMLVideoElement>(null);
  const preference = useRef<"auto" | "play" | "pause">("auto");
  const autoplayBlocked = useRef(false);
  const [step, setStep] = useState(0);
  const [playback, setPlayback] = useState<"paused" | "loading" | "playing">("paused");
  const [failed, setFailed] = useState(false);
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const active = playback !== "paused";
  const currentStage = hour.stages[step] ?? hour.stages[0];

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    let visible = !("IntersectionObserver" in window);

    const sync = () => {
      const wantsPlayback =
        preference.current === "play" || (preference.current === "auto" && !reduced);
      if (visible && !document.hidden && wantsPlayback) {
        if (video.paused && !video.error && !autoplayBlocked.current) {
          void playHourFilm(video).catch((error: unknown) => {
            if (isAbortError(error)) return;
            autoplayBlocked.current = true;
          });
        }
      } else {
        video.pause();
      }
    };

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
              sync();
            },
            { threshold: 0.25 },
          )
        : null;

    observer?.observe(video);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [reduced]);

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
    setFailed(false);
    if (video.error) video.load();
    void playHourFilm(video).catch((error: unknown) => {
      if (isAbortError(error)) return;
      autoplayBlocked.current = true;
      setPlayback("paused");
    });
  };

  return (
    <div className="e3-lounge-film-stage">
      <div className="e3-metal-stage__glow" aria-hidden="true" />

      <div className="e3-lounge-film">
        <div className="e3-lounge-film__viewport">
          <video
            ref={player}
            className="e3-lounge-film__video"
            src={HOUR_PLAYBACK}
            poster={HOUR_POSTER}
            width={1600}
            height={900}
            preload="metadata"
            muted
            playsInline
            loop
            onPlay={() => setPlayback("loading")}
            onPlaying={() => {
              setFailed(false);
              setPlayback("playing");
            }}
            onWaiting={({ currentTarget }) => {
              if (!currentTarget.paused) setPlayback("loading");
            }}
            onPause={() => setPlayback("paused")}
            onTimeUpdate={({ currentTarget }) => {
              const nextCut = HOUR_CUTS.findIndex((cut) => currentTarget.currentTime < cut);
              setStep(nextCut === -1 ? HOUR_CUTS.length : nextCut);
            }}
            onError={() => {
              setFailed(true);
              setPlayback("paused");
            }}
          />
          <div className="e3-lounge-film__vignette" aria-hidden="true" />

          <div className="e3-lounge-film__top">
            <span className="e3-lounge-film__badge">
              <span className="e3-lounge-film__dot" aria-hidden="true" />
              <span>{loungePage.hour.label}</span>
            </span>
            <span className="e3-lounge-film__glyph" aria-hidden="true">
              再生
            </span>
          </div>

          <button
            type="button"
            className="e3-lounge-film__toggle"
            onClick={togglePlayback}
            aria-label={
              playback === "loading"
                ? "Loading film. Pause playback"
                : active
                  ? "Pause film"
                  : failed
                    ? "Retry film"
                    : "Play film"
            }
          >
            {active ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span>
              {playback === "loading"
                ? "Loading"
                : active
                  ? "Pause"
                  : failed
                    ? "Retry"
                    : "Play"}
            </span>
          </button>
        </div>

        <div className="e3-lounge-film__footer">
          <div className="e3-lounge-film__chapters" aria-hidden="true">
            {hour.stages.map((stage, index) => (
              <span
                key={stage.id}
                className={`e3-lounge-film__chapter-bar${index === step ? " is-active" : ""}`}
              />
            ))}
          </div>

          <div className="e3-lounge-film__meta">
            <div className="e3-lounge-film__stage">
              <span className="e3-lounge-film__stage-index">
                {currentStage.index} · {currentStage.name}
              </span>
              <span className="e3-lounge-film__stage-line">{currentStage.line}</span>
            </div>
            <span className="e3-lounge-film__location">Dwarka · New Delhi</span>
          </div>
        </div>
      </div>

      <div className="e3-metal-bar e3-lounge-film__bar">
        <Sparkles size={15} style={{ color: "var(--e3-clay)", flexShrink: 0 }} />
        <span>{loungePage.plan.bring.value}</span>
      </div>
    </div>
  );
}

const GALLERY = [
  { key: "arrival", title: "Arrival", img: environmentImages.arrival },
  { key: "treatment", title: "Treatment Suite", img: environmentImages.treatment },
  { key: "recovery", title: "Recovery Sanctuary", img: environmentImages.recovery },
  { key: "studio", title: "Movement Studio", img: environmentImages.studio },
  { key: "corridor", title: "Quiet Suite", img: environmentImages.corridor },
  { key: "detail", title: "Considered Details", img: environmentImages.detail },
] as const;

function E3LoungeContent() {
  const { openBooking } = useE3Booking();
  const footer = useContent("footer");
  const address = footer.visit[0]?.value || loungeDetails.address;

  return (
    <>
      <E3PageHeader
        eyebrow={loungePage.label}
        title={loungePage.title}
        image={environmentImages.recovery}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 24 }}>
          <button
            type="button"
            className="e3-btn e3-btn--gold e3-btn--lg"
            onClick={() => openBooking({ heading: loungePage.cta })}
          >
            <span>{loungePage.cta}</span>
            <ArrowRight size={15} />
          </button>
          <a
            href={loungeDetails.whatsAppHref}
            target="_blank"
            rel="noreferrer"
            className="e3-btn e3-btn--outline e3-btn--lg"
          >
            <MessageCircle size={15} />
            <span>Message on WhatsApp</span>
          </a>
        </div>
      </E3PageHeader>

      {/* The NURÍON Hour + Floating Signature Card */}
      <section id="hour" className="e3-section e3-grid-bg">
        <div className="e3-container">
          <div className="e3-lounge-split">
            <E3Reveal>
              <div>
                <div className="e3-eyebrow">{loungePage.hour.label}</div>
                <h2 className="e3-h2">{loungePage.hour.title}</h2>
                <p className="e3-lead">
                  Every visit follows an unhurried rhythm: arrive without rush, confirm what suits
                  you today, experience attentive practitioner-led care, and rest before returning
                  to your day.
                </p>

                <div style={{ marginTop: 28 }}>
                  <div className="e3-eyebrow" style={{ marginBottom: 4 }}>
                    Your Visit, Step by Step
                  </div>
                  <h3 className="e3-serif" style={{ fontSize: 28, fontWeight: 400, margin: "0 0 14px", color: "var(--e3-fg)" }}>
                    Five Quiet Moments
                  </h3>
                  <div className="e3-steps">
                    {loungePage.hour.steps.map((step) => (
                      <div key={step.mark} className="e3-step">
                        <span className="e3-step__num">0{step.mark}</span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 15.5, color: "var(--e3-fg)" }}>
                            {step.title}
                          </div>
                          <div style={{ fontSize: 14, color: "var(--e3-muted)" }}>{step.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </E3Reveal>

            <E3Reveal delay={90}>
              <E3LoungeHourFilm />
            </E3Reveal>
          </div>
        </div>
      </section>

      {/* Spaces & Atmosphere Gallery */}
      <section className="e3-section e3-soft-band">
        <div className="e3-container">
          <E3Reveal>
            <div className="e3-section-head">
              <div>
                <div className="e3-eyebrow">Spaces &amp; Atmosphere</div>
                <h2 className="e3-h2">Inside NURÍON</h2>
              </div>
            </div>
          </E3Reveal>

          <div className="e3-card-grid-3">
            {GALLERY.map((item, idx) => {
              const src = conceptSources(item.img);
              return (
                <E3Reveal key={item.key} delay={idx * 55}>
                  <figure className="e3-card" style={{ margin: 0 }}>
                    <div className="e3-card__media" style={{ aspectRatio: "4 / 3" }}>
                      <img
                        src={src.src}
                        srcSet={src.srcSet}
                        sizes="(max-width: 640px) 100vw, 33vw"
                        alt={src.alt}
                        loading="lazy"
                        style={item.img.focus ? { objectPosition: item.img.focus } : undefined}
                      />
                    </div>
                    <figcaption
                      style={{
                        padding: "16px 20px",
                        fontFamily: "var(--e3-font-serif)",
                        fontSize: 22,
                        color: "var(--e3-fg)",
                      }}
                    >
                      {item.title}
                    </figcaption>
                  </figure>
                </E3Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Plan Your Visit */}
      <section className="e3-section e3-grid-bg" id="visit">
        <div className="e3-container">
          <div className="e3-location-card" style={{ maxWidth: 820, margin: "0 auto" }}>
            <div className="e3-eyebrow">Practical Details</div>
            <h2 className="e3-h2" style={{ marginBottom: 22 }}>
              {loungePage.plan.title}
            </h2>

            <div className="e3-card-grid-2">
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <MapPin size={18} style={{ color: "var(--e3-clay)", marginTop: 3, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--e3-subtle)" }}>
                    Address
                  </div>
                  <div style={{ whiteSpace: "pre-line", fontSize: 15, color: "var(--e3-fg)", marginTop: 4 }}>
                    {address}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <Phone size={18} style={{ color: "var(--e3-clay)", marginTop: 3, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--e3-subtle)" }}>
                    Concierge
                  </div>
                  <div style={{ fontSize: 15, color: "var(--e3-fg)", marginTop: 4 }}>
                    <a
                      href={loungeDetails.phoneHref}
                      style={{ fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}
                    >
                      {loungeDetails.phoneDisplay}
                    </a>{" "}
                    ·{" "}
                    <a
                      href={loungeDetails.whatsAppHref}
                      target="_blank"
                      rel="noreferrer"
                      style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
                    >
                      Message on WhatsApp
                    </a>
                  </div>
                  <div style={{ fontSize: 14.5, color: "var(--e3-fg)", marginTop: 6 }}>
                    <a
                      href={loungeDetails.emailHref}
                      style={{ textDecoration: "underline", textUnderlineOffset: 4 }}
                    >
                      {loungeDetails.email}
                    </a>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--e3-subtle)", marginTop: 14 }}>
                    {loungePage.plan.bring.term}
                  </div>
                  <div style={{ fontSize: 13.5, color: "var(--e3-muted)", marginTop: 4 }}>
                    {loungePage.plan.bring.value}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
              <button
                type="button"
                className="e3-btn e3-btn--primary"
                onClick={() => openBooking({ heading: "Book a Consultation" })}
              >
                <span>Book a Consultation</span>
                <ArrowRight size={15} />
              </button>
              <Link to="/services" className="e3-btn e3-btn--outline">
                <span>Explore Services</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function E3Lounge() {
  return (
    <E3Layout title="The Lounge — NURÍON Beauty & Longevity Lounge">
      <E3LoungeContent />
    </E3Layout>
  );
}
