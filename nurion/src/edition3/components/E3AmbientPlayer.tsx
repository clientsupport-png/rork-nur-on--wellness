import { Headphones, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Self-contained Web Audio ambient harmonic drone + gentle pentatonic handpan shimmer.
 * Zero external audio requests, smooth fade-in/out, respects pause & volume controls.
 */
export function E3AmbientPlayer() {
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [muted, setMuted] = useState(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);

  const stopAudio = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.25);
    }
    oscillatorsRef.current.forEach((osc) => {
      try {
        osc.stop((ctxRef.current?.currentTime ?? 0) + 0.6);
      } catch {
        // Already stopped
      }
    });
    oscillatorsRef.current = [];
    setPlaying(false);
  }, []);

  const triggerHandpanNote = useCallback((ctx: AudioContext, dest: AudioNode, freq: number) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const env = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, now);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.18, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

    osc.connect(filter);
    harmonic.connect(hGain);
    hGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 4.6);
    harmonic.stop(now + 4.6);
  }, []);

  const startAudio = useCallback(async () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = ctxRef.current ?? new AudioCtx();
    ctxRef.current = ctx;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const master = ctx.createGain();
    const effective = muted ? 0.0001 : Math.max(0.02, volume * 0.45);
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(effective, ctx.currentTime + 1.4);
    master.connect(ctx.destination);
    masterGainRef.current = master;

    // Warm D-minor/A ambient pad drone (D3, A3, F4)
    const freqs = [146.83, 220.0, 293.66];
    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(420, ctx.currentTime);
      gain.gain.setValueAtTime(idx === 0 ? 0.14 : 0.045, ctx.currentTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start();
      oscs.push(osc);
    });
    oscillatorsRef.current = oscs;

    // Gentle D-Kurd pentatonic handpan notes
    const scale = [293.66, 329.63, 349.23, 440.0, 523.25, 587.33];
    let step = 0;
    triggerHandpanNote(ctx, master, scale[0]);
    timerRef.current = window.setInterval(() => {
      if (!ctxRef.current || !masterGainRef.current) return;
      step = (step + 1 + (step % 2)) % scale.length;
      triggerHandpanNote(ctxRef.current, masterGainRef.current, scale[step]);
    }, 3200);

    setPlaying(true);
  }, [muted, triggerHandpanNote, volume]);

  const togglePlay = () => {
    if (playing) {
      stopAudio();
    } else {
      void startAudio();
    }
  };

  useEffect(() => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (ctx && master && playing) {
      const target = muted ? 0.0001 : Math.max(0.02, volume * 0.45);
      master.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
    }
  }, [volume, muted, playing]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, [stopAudio]);

  return (
    <section className="e3-ambient" aria-label="Ambient pause">
      <div className="e3-ambient__glow" aria-hidden="true" />
      <div className="e3-container" style={{ position: "relative", zIndex: 2, textAlign: "center" }}>
        <div className="e3-eyebrow e3-eyebrow--center e3-eyebrow--gold">Take A Breath</div>
        <h2
          className="e3-h2"
          style={{ color: "#faf8f3", maxWidth: 680, margin: "14px auto 0" }}
        >
          Pause Before You <em style={{ color: "var(--e3-gold)" }}>Choose</em>
        </h2>
        <p
          style={{
            color: "rgba(250, 248, 243, 0.72)",
            maxWidth: 560,
            margin: "14px auto 0",
            fontSize: 15.5,
            lineHeight: 1.7,
          }}
        >
          Looking after yourself should never feel hurried. Press play for a quiet minute of
          harmonic stillness — the same unhurried pace we hold inside the NURÍON lounge.
        </p>

        <div className="e3-ambient__card">
          <div style={{ display: "flex", alignItems: "center", gap: 18, textAlign: "left" }}>
            <button
              type="button"
              className="e3-ambient__play"
              onClick={togglePlay}
              aria-label={playing ? "Pause ambient soundbath" : "Play ambient soundbath"}
            >
              {playing ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 2 }} />}
            </button>
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: "var(--e3-gold)",
                  fontWeight: 600,
                }}
              >
                {playing ? "Now Playing · Harmonic Stillness" : "Soundbath Pause · D-Kurd Drone"}
              </div>
              <div
                className="e3-serif"
                style={{ fontSize: 25, color: "#faf8f3", lineHeight: 1.2, marginTop: 3 }}
              >
                The NURÍON Moment
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 12,
                  color: "rgba(250, 248, 243, 0.58)",
                  marginTop: 4,
                }}
              >
                <Headphones size={13} />
                <span>Best experienced quietly with headphones</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div className={`e3-eq${playing ? " is-playing" : ""}`} aria-hidden="true">
              <span className="e3-eq__bar" />
              <span className="e3-eq__bar" />
              <span className="e3-eq__bar" />
              <span className="e3-eq__bar" />
              <span className="e3-eq__bar" />
              <span className="e3-eq__bar" />
            </div>

            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Unmute soundbath" : "Mute soundbath"}
                style={{
                  background: "transparent",
                  border: 0,
                  color: "rgba(250, 248, 243, 0.82)",
                  cursor: "pointer",
                  display: "inline-flex",
                }}
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Ambient volume"
                className="e3-ambient__slider"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setMuted(false);
                  setVolume(next);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
