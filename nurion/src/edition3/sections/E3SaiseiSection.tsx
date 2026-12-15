import { ArrowRight } from "lucide-react";
import { useEffect, useRef } from "react";

import { Emblem } from "@/components/Logo";

interface E3SaiseiSectionProps {
  onOpenBooking: () => void;
}

const MARQUEE_ITEMS: readonly string[] = [
  "Mul-gwang HydraFacial",
  "Hikari Pico Clear",
  "Yuki Silk",
  "Private Reformer",
  "Seoul Head Spa",
  "Infrared Onsen",
  "Nordic Fire & Ice",
  "Shirodhara",
  "BodySure Sculpt",
  "Power Suit",
];

/**
 * Lightweight real-time sunlit water caustics over warm travertine stone.
 * Draws analytical intersecting ripple filaments at a smooth low internal grid
 * that GPU-scales with organic optical softness, pausing off-screen.
 */
function SunlitCausticsCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 240;
    const H = 136;
    canvas.width = W;
    canvas.height = H;

    const imageData = ctx.createImageData(W, H);
    const data = imageData.data;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Precompute gentle organic limestone mottling so the floor looks tactile, never flat.
    const stone = new Float32Array(W * H);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const nx = x * 0.045;
        const ny = y * 0.045;
        const grain =
          Math.sin(nx * 1.7 + Math.cos(ny * 1.3)) * 0.5 +
          Math.sin(nx * 3.9 - ny * 2.7) * 0.3 +
          Math.cos(nx * 7.1 + ny * 6.3) * 0.2;
        stone[y * W + x] = grain * 7.5;
      }
    }

    let rafId = 0;
    let inView = true;
    let time = 1.6;

    const draw = (t: number) => {
      let ptr = 0;
      for (let y = 0; y < H; y += 1) {
        const v = (y / H) * 6.2;
        for (let x = 0; x < W; x += 1) {
          const u = (x / W) * 10.6;

          // Layered organic wave-interference caustic ridges
          const w1 = Math.sin(u * 1.15 + v * 0.85 + t * 0.42 + Math.sin(v * 0.9 - t * 0.28));
          const w2 = Math.sin(u * 0.95 - v * 1.25 - t * 0.36 + Math.cos(u * 0.8 + t * 0.22));
          const w3 = Math.sin((u + v) * 1.45 - t * 0.31 + Math.sin((u - v) * 0.75 + t * 0.19));
          const w4 = Math.cos(u * 1.65 - v * 0.65 + t * 0.27);

          const c1 = Math.pow(Math.max(0, 1 - Math.abs(w1 + w2 * 0.65) * 0.72), 4.6);
          const c2 = Math.pow(Math.max(0, 1 - Math.abs(w3 + w4 * 0.55) * 0.74), 5.2);
          const caustic = Math.min(1, c1 * 0.72 + c2 * 0.58);

          // Soft sunlit limestone base + luminous warm cream-white caustic highlights
          const m = stone[y * W + x];
          const baseR = 229 + m;
          const baseG = 214 + m * 0.92;
          const baseB = 194 + m * 0.8;

          const r = Math.min(255, baseR + caustic * 32);
          const g = Math.min(254, baseG + caustic * 42);
          const b = Math.min(248, baseB + caustic * 54);

          data[ptr] = r;
          data[ptr + 1] = g;
          data[ptr + 2] = b;
          data[ptr + 3] = 255;
          ptr += 4;
        }
      }
      ctx.putImageData(imageData, 0, 0);
    };

    const tick = () => {
      if (!inView) {
        rafId = 0;
        return;
      }
      time += 0.018;
      draw(time);
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !reducedMotion && !rafId) {
          rafId = window.requestAnimationFrame(tick);
        }
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);

    draw(time);
    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="e3-saisei__caustics" aria-hidden="true" />;
}

/**
 * Edition 3 Saisei Editorial Statement + Marquee Band directly below the Hero.
 * Features sunlit water caustics, centered submerged Saisei (再生) emblem watermark,
 * frosted label pill, editorial statement, outlined consult CTA, and smooth marquee.
 */
export function E3SaiseiSection({ onOpenBooking }: E3SaiseiSectionProps) {
  return (
    <section
      className="e3-saisei is-opaque"
      data-scene="daylight"
      aria-labelledby="saisei-statement-heading"
    >
      <SunlitCausticsCanvas />
      <div className="e3-saisei__veil" aria-hidden="true" />
      <div className="e3-saisei__depth-scrim" aria-hidden="true" />

      <div className="e3-saisei__stage">
        <Emblem className="e3-saisei__watermark" />

        <div className="e3-saisei__content">
          <span className="e3-saisei__pill">Saisei · 再生</span>

          <h2 id="saisei-statement-heading" className="e3-saisei__headline">
            Saisei means regeneration. Not a new you, but the same you, restored. Skin, hair, body
            and rest, cared for in one calm place.
          </h2>

          <button
            type="button"
            className="e3-saisei__btn"
            onClick={onOpenBooking}
          >
            <span>Book a Saisei Consult</span>
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Translucent Marquee Strip */}
      <div className="e3-saisei__marquee" aria-label="Featured NURION treatments">
        <div className="e3-saisei__marquee-track">
          {[0, 1].map((dup) => (
            <ul
              key={dup}
              className="e3-saisei__marquee-list"
              aria-hidden={dup === 1 || undefined}
            >
              {MARQUEE_ITEMS.map((item) => (
                <li key={`${dup}-${item}`} className="e3-saisei__marquee-item">
                  <span>{item}</span>
                  <span className="e3-saisei__marquee-dot" aria-hidden="true">
                    •
                  </span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
