import { useLayoutEffect, useRef } from "react";

import { LOGO_BOX, LOGO_ENSO, LOGO_KANJI, LOGO_RING } from "@/brand/logo";
import { useContent } from "@/cms/public";
import { gsap } from "@/lib/gsap";
import { scroller } from "@/scroll/scroller";
import { experience } from "@/state/experience";

const [sx, sy, sw, sh] = LOGO_BOX.symbol;
const [kx, ky, kw, kh] = LOGO_BOX.kanji;
const { cx, cy, r } = LOGO_ENSO;

/** One drawing and one camera from the first brushstroke to the O in the masthead. */
export function Loader({ onDone }: { onDone: () => void }) {
  const { label, beats } = useContent("meaning");
  const rootRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<(focus?: boolean) => void>(() => {});

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nav = document.querySelector<HTMLElement>(".e3-header, .nav");
    const wordmark = nav?.querySelector<SVGSVGElement>(".e3-logo__wordmark, .nav__wordmark");
    const mark = nav?.querySelector<SVGSVGElement>(".nav__mark");
    const ink = root.querySelector<SVGGElement>(".opening__ink");
    if (!ink) return;
    const cards = Array.from(root.querySelectorAll<HTMLElement>(".opening__beat"));
    const camera = { x: 0, y: 0, scale: 1 };
    const timeline = gsap.timeline({ paused: true });
    let done = false;

    const resume = (focus = false) => {
      if (done) return;
      done = true;
      timeline.kill();
      delete document.documentElement.dataset.landing;
      scroller.unlock("loader");
      experience.set({ phase: "ready" });
      onDone();
      if (focus) requestAnimationFrame(() => {
        const hash = window.location.hash;
        (hash.length > 1 && hash !== "#top" ? document.getElementById(hash.slice(1)) : null)?.focus({ preventScroll: true });
        if (document.activeElement === document.body) nav?.querySelector<HTMLElement>(".e3-logo, .nav__brand")?.focus({ preventScroll: true });
      });
    };
    stopRef.current = resume;

    if (motion.matches || (location.hash.length > 1 && location.hash !== "#top") || window.scrollY > 4) {
      resume();
      return;
    }
    scroller.lock("loader");
    const { width, height } = root.getBoundingClientRect();
    const narrow = width < 700;
    const scale = Math.min(width * (narrow ? 0.63 : 0.39), height * (narrow ? 0.38 : 0.56)) / sw;
    const frame = (x: number, y: number, wide: number, high: number, zoom: number) => ({ x: wide - x * zoom, y: high - y * zoom, scale: zoom });
    const wide = frame(sx + sw / 2, sy + sh / 2, width / 2, height * (narrow ? 0.43 : 0.51), scale);
    const glance = (fraction: number) => frame(kx + kw / 2, ky + kh * fraction, width * (narrow ? 0.5 : 0.65), height * (narrow ? 0.39 : 0.48), scale * (narrow ? 1.65 : 2));
    const renewal = frame(sx + sw / 2, sy + sh / 2, width * (narrow ? 0.5 : 0.65), height * (narrow ? 0.43 : 0.5), scale);
    const paint = () => {
      ink.setAttribute("transform", `matrix(${camera.scale} 0 0 ${camera.scale} ${camera.x} ${camera.y})`);
    };
    Object.assign(camera, wide);
    paint();

    timeline
      .to(".opening__brush", { attr: { "stroke-dashoffset": 0.18 }, duration: 0.76, ease: "power2.out" }, 0.06)
      .to(".opening__leaf", { attr: { r: r * 1.1 }, duration: 0.45 }, 0.48)
      .to(".opening__glyph", { opacity: 1, duration: 0.45 }, 0.65);
    [glance(0.25), glance(0.75), renewal].forEach((shot, index) => {
      const at = 1.22 + index * 1.46;
      timeline.to(camera, { ...shot, duration: 1.0, ease: "sine.inOut", onUpdate: paint }, at)
        .fromTo(cards[index], { opacity: 0, y: 9 }, { opacity: 1, y: 0, duration: 0.34, ease: "power2.out" }, at + 0.6)
        .to(cards[index], { opacity: 0, duration: 0.25 }, at + 1.3);
    });
    const target = wordmark?.getBoundingClientRect().width ? wordmark : mark;
    const transform = target?.getScreenCTM();
    if (!transform) { resume(); return; }
    const bounds = root.getBoundingClientRect();
    // The standalone emblem and the wordmark share the same vector coordinates.
    timeline.call(() => ink.querySelector("[mask]")?.removeAttribute("mask"), undefined, 1.15)
      .to(camera, {
        x: transform.e - bounds.left,
        y: transform.f - bounds.top,
        scale: transform.a, duration: 1.05, ease: "power3.inOut", onUpdate: paint,
      }, 5.72)
      .call(() => {
        document.documentElement.dataset.landing = "true";
        experience.set({ phase: "opening" });
      }, undefined, 6.18)
      .to(root.querySelector(".opening__paper"), { opacity: 0, duration: 0.56 }, 6.18)
      .to(root.querySelector(".opening__skip"), { opacity: 0, duration: 0.25 }, 6.18)
      .call(() => resume(), undefined, 6.78);
    let started = false;
    let startFallback = 0;
    const startTimeline = () => {
      if (started || done) return;
      started = true;
      window.clearTimeout(startFallback);
      window.removeEventListener("nurion:water-ready", startTimeline);
      timeline.play();
    };

    const glAlreadyReady =
      document.documentElement.classList.contains("no-webgl") ||
      experience.get().glFailed ||
      document.querySelector('.water-stage .gl-root[data-ready="true"]') !== null;

    if (glAlreadyReady) {
      startTimeline();
    } else {
      window.addEventListener("nurion:water-ready", startTimeline, { once: true });
      startFallback = window.setTimeout(startTimeline, 900);
    }

    const resize = () => { if (Math.abs(root.clientWidth - width) > 2 || Math.abs(root.clientHeight - height) > 2) resume(); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") resume(true); };
    const reduced = () => { if (motion.matches) resume(); };
    window.addEventListener("resize", resize);
    const hashChange = () => resume();
    window.addEventListener("hashchange", hashChange);
    window.addEventListener("keydown", escape);
    motion.addEventListener("change", reduced);
    return () => {
      window.clearTimeout(startFallback);
      window.removeEventListener("nurion:water-ready", startTimeline);
      timeline.kill();
      scroller.unlock("loader");
      delete document.documentElement.dataset.landing;
      window.removeEventListener("resize", resize);
      window.removeEventListener("hashchange", hashChange);
      window.removeEventListener("keydown", escape);
      motion.removeEventListener("change", reduced);
    };
  }, [onDone]);

  return (
    <div ref={rootRef} className="opening" aria-label="NURION introduction">
      <div className="opening__paper" aria-hidden="true" />
      <svg className="opening__drawing" fill="currentColor" aria-hidden="true" focusable="false">
        <defs>
          <mask id="opening-brush" maskUnits="userSpaceOnUse" x={sx} y={sy} width={sw} height={sh}>
            <circle className="opening__brush" cx={cx} cy={cy} r={r * 0.88} fill="none" stroke="white" strokeWidth={r * 0.4}
              pathLength={1} strokeDasharray={1} strokeDashoffset={1} transform={`rotate(48 ${cx} ${cy})`} />
            <circle className="opening__leaf" cx={cx + r * 0.36} cy={cy + r * 0.77} r={0} fill="white" />
          </mask>
        </defs>
        <g className="opening__ink">
          <path d={LOGO_RING} mask="url(#opening-brush)" />
          <path className="opening__glyph" d={LOGO_KANJI} opacity={0} />
        </g>
      </svg>
      <div className="opening__caption" aria-hidden="true">
        {beats.map((beat, index) => (
          <div className="opening__beat" key={beat.glyph}>
            <p className="t-label">{label}</p>
            <p className="t-serif it">{beat.reading}</p>
            <p className="title">{beat.word}</p>
            <p className="t-label">0{index + 1} / 0{beats.length}</p>
          </div>
        ))}
      </div>
      <button className="opening__skip t-label" type="button" onClick={() => stopRef.current(true)}>Skip intro <span aria-hidden="true">↗</span></button>
    </div>
  );
}
