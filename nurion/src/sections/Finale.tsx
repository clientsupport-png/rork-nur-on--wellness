import { useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { Lines } from "@/components/Lines";
import { useContent } from "@/cms/public";
import { useScene } from "@/hooks/useScene";
import { prefersReducedMotion } from "@/lib/env";
import { createInk, type Ink } from "@/lib/ink";
import { useExperience } from "@/state/experience";
import { useOptionalE3Booking } from "@/edition3/components/E3BookingContext";
import { bookLink } from "@/lib/contactLink";

/** A closing line not yet read. The same number stands in `sections.css`. */
const FAINT = 0.18;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** The close. Night over the water, the symbol lit from beneath, and the campaign line above it. */
export function Finale() {
  const finale = useContent('finale');
  const booking = useOptionalE3Booking();
  const ready = useExperience((state) => state.glReady && !state.glFailed);
  const ref = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(0);
  const inkRef = useRef<Ink | null>(null);
  const [state, setState] = useState(0);

  // Reduced motion: the closing lines are simply there, in full ink.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (frame === null || prefersReducedMotion()) return undefined;
    const ink = createInk(Array.from(frame.querySelectorAll<HTMLElement>(".finale__closing li")), FAINT);
    inkRef.current = ink;
    return () => {
      inkRef.current = null;
      ink.kill();
    };
  }, []);

  useScene(ref, (t, enter, leave) => {
    inkRef.current?.set(clamp01((t - 0.1) / 0.46), enter > 0 && leave < 1);
    // 0: not yet here. 1: the title stands. 2: the invitation follows.
    const next = enter < 0.6 ? 0 : t < 0.5 ? 1 : 2;
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
  });

  return (
    <section ref={ref} className="scene finale on-brown" data-scene="finale" data-masthead-tone="finale" data-water-ready={ready} aria-labelledby="finale-title">
      <div ref={frameRef} className="scene__frame" data-frame="">
        <div className="finale__copy">
          <Lines
            as="h2"
            id="finale-title"
            className="title title--xl"
            lines={finale.title}
            play={state >= 1}
            delay={0.1}
          />

          <ul className="finale__closing t-lead" data-on={state >= 1}>
            {finale.closing.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>

          <div className="finale__cta" data-on={state >= 2}>
            {booking ? (
              <Button tone="yellow" onClick={() => booking.openBooking()}>
                {finale.cta}
              </Button>
            ) : (
              <Button tone="yellow" href={bookLink()}>
                {finale.cta}
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
