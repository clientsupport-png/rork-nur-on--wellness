import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";

import { useContent } from "@/cms/public";
import { serviceHref } from "@/content/catalogue";
import { conceptSources } from "@/content/imagery";
import { ivDripInquiry } from "@/lib/contactLink";
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/env";

import { useE3Booking } from "../components/E3BookingContext";
import { E3ScatterHeading } from "../components/E3ScatterHeading";
import { E3_POPULAR_SERVICE_IDS, e3PopularImages } from "../e3ServiceMedia";
import { e3ServiceHref, findServiceEntry } from "../data";

export function E3PopularServices() {
  const { title, cards } = useContent("popular-services");
  const { openBooking } = useE3Booking();
  const [viewport, api] = useEmblaCarousel({ align: "start", loop: true, slidesToScroll: 1, duration: 28 });
  const [paused, setPaused] = useState(false);
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY);

  useEffect(() => {
    if (!api || reduced || paused) return;
    const node = api.rootNode();
    const fine = window.matchMedia(FINE_POINTER_QUERY);
    let inView = !("IntersectionObserver" in window);
    let dragging = false;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (
        !inView ||
        document.hidden ||
        dragging ||
        (fine.matches && node.matches(":hover")) ||
        node.contains(document.activeElement)
      ) {
        return;
      }
      timer = window.setTimeout(() => {
        api.scrollNext();
        schedule();
      }, 3200);
    };
    const pointerDown = () => {
      dragging = true;
      schedule();
    };
    const pointerUp = () => {
      dragging = false;
      schedule();
    };
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
              schedule();
            },
            { threshold: 0.25 },
          )
        : null;
    observer?.observe(node);
    const events = ["pointerenter", "pointerleave", "focusin", "focusout"] as const;
    events.forEach((event) => node.addEventListener(event, schedule));
    document.addEventListener("focusin", schedule);
    document.addEventListener("visibilitychange", schedule);
    fine.addEventListener("change", schedule);
    api
      .on("pointerDown", pointerDown)
      .on("pointerUp", pointerUp)
      .on("select", schedule)
      .on("reInit", schedule);
    schedule();
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      events.forEach((event) => node.removeEventListener(event, schedule));
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("visibilitychange", schedule);
      fine.removeEventListener("change", schedule);
      api
        .off("pointerDown", pointerDown)
        .off("pointerUp", pointerUp)
        .off("select", schedule)
        .off("reInit", schedule);
    };
  }, [api, paused, reduced]);

  return (
    <section id="explore" className="popular is-opaque" data-scene="daylight" aria-labelledby="popular-title">
      <header className="wrap popular__head">
        <E3ScatterHeading
          as="h2"
          id="popular-title"
          className="title title--l"
          text={title}
          mode="scroll"
          scale={0.86}
        />
      </header>
      <div className="wrap" role="region" aria-roledescription="carousel" aria-labelledby="popular-title">
        <div ref={viewport} id="popular-cards" className="popular__viewport" data-lenis-prevent-horizontal="">
          <ul className="popular__track" role="list">
            {E3_POPULAR_SERVICE_IDS.map((id, index) => {
              const item = cards[id];
              const photo = e3PopularImages[id];
              const img = conceptSources(photo);
              const inquiry = id === ivDripInquiry.slug;
              const match = findServiceEntry(id);
              const href = inquiry
                ? "#consultation"
                : match
                  ? e3ServiceHref(match.area.id, match.item.slug)
                  : serviceHref(id) ?? "/services";
              const action = inquiry ? "Book a Consultation" : "Read more";
              return (
                <li className="popular__slide" key={id}>
                  <a
                    className="door"
                    href={href}
                    onClick={
                      inquiry
                        ? (e) => {
                            e.preventDefault();
                            openBooking({
                              interest: "pause",
                              service: id,
                              heading: "Book a Consultation",
                            });
                          }
                        : undefined
                    }
                    aria-label={inquiry ? `Book a consultation for ${item.name}` : `Read more about ${item.name}`}
                    aria-describedby={`popular-summary-${id}`}
                    draggable={false}
                  >
                    <span className="door__slot">
                      <span className="door__window">
                        <img
                          className="door__img"
                          srcSet={img.srcSet}
                          src={img.src}
                          width={img.width}
                          height={img.height}
                          alt=""
                          sizes="(min-width: 760px) 24vw, 46vw"
                          style={photo.focus ? { objectPosition: photo.focus } : undefined}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                        />
                      </span>
                      <span className="door__panel-clip" aria-hidden="true">
                        <span className="door__panel">
                          <span className="door__index t-label">{String(index + 1).padStart(2, "0")}</span>
                          <span className="door__panel-head">
                            <span className="door__name title">{item.name}</span>
                            <span className="door__read door__read--rest">
                              {action} <ArrowUpRight size={13} />
                            </span>
                          </span>
                          <span className="door__panel-body">
                            <span className="door__summary">{item.summary}</span>
                            <span className="door__read door__read--expanded">
                              {action} <ArrowUpRight size={14} />
                            </span>
                          </span>
                        </span>
                      </span>
                    </span>
                  </a>
                  <span id={`popular-summary-${id}`} className="sr-only">
                    {item.summary}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="lounge-gallery__controls" role="group" aria-label="Popular services controls">
          <button
            type="button"
            aria-label="Previous service"
            aria-controls="popular-cards"
            onClick={() => api?.scrollPrev(reduced)}
          >
            <ArrowLeft size={15} />
          </button>
          <button
            type="button"
            aria-label="Next service"
            aria-controls="popular-cards"
            onClick={() => api?.scrollNext(reduced)}
          >
            <ArrowRight size={15} />
          </button>
          {!reduced ? (
            <button
              type="button"
              aria-label={paused ? "Resume service carousel" : "Pause service carousel"}
              aria-controls="popular-cards"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
