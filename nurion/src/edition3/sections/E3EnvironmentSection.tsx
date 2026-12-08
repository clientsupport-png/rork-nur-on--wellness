import AutoScroll from "embla-carousel-auto-scroll";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { SiteImage, useContent } from "@/cms/public";
import { environmentImages } from "@/content/imagery";
import { prefersReducedMotion } from "@/lib/env";

import { E3ScatterHeading } from "../components/E3ScatterHeading";

const IMAGES = ["arrival", "corridor", "studio", "recovery", "treatment", "detail"] as const;

export function E3EnvironmentSection() {
  const { images, label, exploreCta } = useContent("environment");
  const [autoScroll] = useState(() =>
    AutoScroll({
      direction: "forward",
      speed: 0.34,
      playOnInit: false,
      stopOnInteraction: true,
      stopOnFocusIn: false,
    }),
  );
  const [viewport, api] = useEmblaCarousel({ align: "center", loop: true, duration: 28 }, [autoScroll]);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(prefersReducedMotion);
  const afterManual = useRef<(step: number) => void>(() => {});

  useEffect(() => {
    if (!api) return;
    const node = api.rootNode();
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const hoverQuery = matchMedia("(hover: hover)");
    let hovered = hoverQuery.matches && node.matches(":hover");
    let visible = !("IntersectionObserver" in window);
    let dragging = false;
    let notBefore = 0;
    const sync = () => {
      if (visible && !document.hidden && !hovered && !dragging && !paused && !query.matches && api.scrollSnapList().length > 1) {
        autoScroll.play(Math.max(0, notBefore - performance.now()));
      } else autoScroll.stop();
    };
    const suspend = () => {
      autoScroll.stop();
      notBefore = performance.now() + 1400;
    };
    const down = () => {
      dragging = true;
      autoScroll.stop();
    };
    const up = () => {
      dragging = false;
      suspend();
      sync();
    };
    const enter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        hovered = true;
        sync();
      }
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        hovered = false;
        sync();
      }
    };
    const motion = () => {
      setReduced(query.matches);
      sync();
    };
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            sync();
          })
        : null;
    afterManual.current = (step) => {
      suspend();
      if (step < 0) api.scrollPrev(query.matches);
      else api.scrollNext(query.matches);
      sync();
    };
    observer?.observe(node);
    query.addEventListener("change", motion);
    document.addEventListener("visibilitychange", sync);
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointerleave", leave);
    api.on("pointerDown", down).on("pointerUp", up).on("reInit", sync);
    motion();
    return () => {
      observer?.disconnect();
      autoScroll.stop();
      api.off("pointerDown", down).off("pointerUp", up).off("reInit", sync);
      query.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", sync);
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
      afterManual.current = () => {};
    };
  }, [api, autoScroll, paused]);

  return (
    <section id="gallery" className="lounge-gallery is-opaque" data-scene="daylight" aria-labelledby="gallery-title">
      <header className="wrap lounge-gallery__head">
        <E3ScatterHeading
          as="h2"
          id="gallery-title"
          className="title title--l"
          text={label}
          mode="scroll"
          scale={0.85}
        />
      </header>
      <div className="lounge-gallery__carousel" role="region" aria-roledescription="carousel" aria-label="Lounge imagery">
        <div ref={viewport} id="gallery-images" className="lounge-gallery__viewport">
          <div className="lounge-gallery__track">
            {IMAGES.map((id, index) => (
              <div
                key={id}
                className="lounge-gallery__image"
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${IMAGES.length}`}
              >
                <SiteImage
                  image={environmentImages[id]}
                  slot={images[id]}
                  sizes="(min-width: 1050px) 21vw, (min-width: 620px) 33vw, 64vw"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}
          </div>
        </div>
        <div className="lounge-gallery__controls">
          <button type="button" aria-label="Previous gallery image" aria-controls="gallery-images" onClick={() => afterManual.current(-1)}>
            <ArrowLeft size={15} aria-hidden="true" />
          </button>
          <button type="button" aria-label="Next gallery image" aria-controls="gallery-images" onClick={() => afterManual.current(1)}>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
          {!reduced ? (
            <button
              type="button"
              aria-label={paused ? "Resume gallery autoplay" : "Pause gallery autoplay"}
              aria-controls="gallery-images"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          ) : null}
        </div>
      </div>
      <div className="wrap section-book">
        <Button variant="outline" href="/lounge">{exploreCta || "Explore The Lounge"}</Button>
      </div>
    </section>
  );
}
