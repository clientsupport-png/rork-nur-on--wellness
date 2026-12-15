import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { SiteImage, useContent } from "@/cms/public";
import { environmentImages } from "@/content/imagery";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import { E3ScatterHeading } from "../components/E3ScatterHeading";

type ImageId = "arrival" | "corridor" | "studio" | "recovery" | "treatment" | "detail";

/** The same six photographs in both rows; the lower row starts half-way round so neighbours differ. */
const ROWS: readonly { id: "top" | "bottom"; images: readonly ImageId[] }[] = [
  { id: "top", images: ["arrival", "corridor", "studio", "recovery", "treatment", "detail"] },
  { id: "bottom", images: ["recovery", "treatment", "detail", "arrival", "corridor", "studio"] },
];

/**
 * Inside Nurion: two rows of the lounge photographs drifting slowly in opposite directions
 * (top row left, bottom row right), one loop a minute. Each row holds its photographs twice so the
 * loop has no seam. The drift rests on hover, when paused, and while the section is off screen.
 */
export function E3EnvironmentSection() {
  const { images, label, exploreCta } = useContent("environment");
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const rowsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = rowsRef.current;
    if (!node || !("IntersectionObserver" in window)) {
      setOnScreen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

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
      <div className="lounge-gallery__carousel" role="region" aria-label="Lounge imagery">
        <div
          ref={rowsRef}
          id="gallery-images"
          className={`lounge-gallery__rows${paused ? " is-paused" : ""}${onScreen ? "" : " is-offscreen"}`}
        >
          {ROWS.map((row, rowIndex) => (
            <div
              key={row.id}
              className={`lounge-gallery__row lounge-gallery__row--${row.id}`}
              // The lower row repeats the upper row's photographs: one reading of them is enough.
              aria-hidden={rowIndex === 1 || undefined}
            >
              <div className="lounge-gallery__belt">
                {[0, 1].map((copy) =>
                  row.images.map((id) => (
                    <div
                      key={`${copy}-${id}`}
                      className="lounge-gallery__image"
                      aria-hidden={copy === 1 || undefined}
                    >
                      <SiteImage
                        image={environmentImages[id]}
                        slot={images[id]}
                        sizes="(min-width: 1050px) 21vw, (min-width: 620px) 33vw, 64vw"
                        loading="lazy"
                        decoding="async"
                        {...(copy === 1 || rowIndex === 1 ? { alt: "" } : {})}
                      />
                    </div>
                  )),
                )}
              </div>
            </div>
          ))}
        </div>
        {!reduced ? (
          <div className="lounge-gallery__controls">
            <button
              type="button"
              aria-label={paused ? "Resume gallery motion" : "Pause gallery motion"}
              aria-controls="gallery-images"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          </div>
        ) : null}
      </div>
      <div className="wrap section-book">
        <Button variant="outline" href="/lounge">{exploreCta || "Explore the lounge"}</Button>
      </div>
    </section>
  );
}
