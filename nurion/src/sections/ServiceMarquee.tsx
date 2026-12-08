import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useContent } from "@/cms/public";
import { E3Reveal } from "@/edition3/components/E3Reveal";
import { E3ScatterHeading } from "@/edition3/components/E3ScatterHeading";

export function ServiceIntro() {
  const { startHeading, startCopy } = useContent("renewal");
  return (
    <section className="service-intro is-opaque" data-scene="daylight" aria-labelledby="service-intro-title">
      <div className="wrap">
        <E3ScatterHeading
          as="h2"
          id="service-intro-title"
          className="title title--s"
          text={startHeading}
          mode="scroll"
          scale={0.92}
        />
        <E3Reveal delay={80}>
          <p className="service-intro__copy">{startCopy}</p>
        </E3Reveal>
      </div>
    </section>
  );
}

const highlights = [
  "Chemical Peels", "HydraFacial", "Pico Laser", "PRP for Hair", "Laser Hair Reduction",
  "Skin Boosters", "Body Contouring", "Reformer Pilates", "Cold Plunge", "Shirodhara",
];

export function ServiceMarquee() {
  const { marqueeItems } = useContent("renewal");
  const items = marqueeItems.length > 0 ? marqueeItems : highlights;
  const viewport = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const node = viewport.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const action = paused ? "Play services marquee" : "Pause services marquee";
  return (
    <div className="service-marquee is-opaque">
      <div className="service-marquee__viewport" ref={viewport}>
        <div className="service-marquee__track" data-running={visible && !paused}>
          {[false, true].map((duplicate) => (
            <ul key={String(duplicate)} className="service-marquee__list" role="list"
              aria-hidden={duplicate || undefined} aria-label={duplicate ? undefined : "Service highlights"}>
              {items.map((name, idx) => (
                <li key={`${idx}-${name}`}>{name}<span aria-hidden="true">✦</span></li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button type="button" className="service-marquee__control" aria-label={action} title={action}
        onClick={() => setPaused((previous) => !previous)}>
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
      </button>
    </div>
  );
}
