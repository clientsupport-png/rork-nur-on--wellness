import { Minus, Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/Button";
import { SiteImage, useContent } from "@/cms/public";
import { categoryHref, homepageCategories, type AreaLetter } from "@/content/catalogue";
import { serviceVisuals } from "@/content/home";
import { serviceCopy } from "@/content/serviceCopy";

import { E3ScatterHeading } from "../components/E3ScatterHeading";
import { e3CategoryCovers } from "../e3ServiceMedia";

export function E3MenuSection() {
  const { notes } = useContent("menu");
  const { title, cta, exploreAllCta, panels } = useContent("service-panels");
  const [active, setActive] = useState(0);

  return (
    <section id="services" className="service-menu is-opaque" data-scene="daylight" aria-labelledby="services-title">
      <span id="experiences" className="service-menu__alias" aria-hidden="true" />
      <div className="wrap">
        <header className="service-menu__head">
          <E3ScatterHeading
            as="h2"
            id="services-title"
            className="title title--l"
            text={title}
            mode="scroll"
            scale={0.86}
          />
        </header>
        <div className="service-menu__panels">
          {(Object.keys(homepageCategories) as AreaLetter[]).map((letter, index) => {
            const expanded = index === active;
            const item = panels[letter];
            const categoryId = homepageCategories[letter];
            const name = item.name || serviceCopy.find((category) => category.id === categoryId)?.name || "";
            const cover = e3CategoryCovers[categoryId] ?? serviceVisuals[letter].image;
            return (
              <article key={letter} className="service-panel" data-expanded={expanded}>
                <h3 className="service-panel__heading">
                  <button
                    id={`service-toggle-${letter}`}
                    type="button"
                    className="service-panel__toggle"
                    aria-expanded={expanded}
                    aria-disabled={expanded || undefined}
                    aria-controls={`service-panel-${letter}`}
                    aria-label={name}
                    onClick={() => setActive(index)}
                  >
                    <span className="t-label service-panel__letter" aria-hidden="true">{letter}</span>
                    <span className="service-panel__short-title" aria-hidden="true">{name}</span>
                    <span className="service-panel__icon" aria-hidden="true">
                      {expanded ? <Minus size={16} /> : <Plus size={16} />}
                    </span>
                  </button>
                </h3>
                <div className="service-panel__arch" aria-hidden={!expanded}>
                  <SiteImage
                    image={cover}
                    slot={{
                      ...item.image,
                      focus: item.image.url ? item.image.focus : (cover.focus ?? item.image.focus),
                      alt: item.image.url ? item.image.alt : cover.shows,
                      concept: item.image.url ? item.image.concept : false,
                    }}
                    alt=""
                    sizes="(min-width: 900px) 42vw, 90vw"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div id={`service-panel-${letter}`} className="service-panel__copy" hidden={!expanded}>
                  <p className="service-panel__name t-serif">{name}</p>
                  <p>{item.line}</p>
                  <Button href={categoryHref(categoryId)}>{cta}</Button>
                </div>
              </article>
            );
          })}
        </div>
        <div className="service-menu__foot t-note">
          <p>{notes.status}</p>
        </div>
      </div>
      <div className="wrap section-book">
        <Button variant="outline" href="/services">{exploreAllCta || "Explore Services"}</Button>
      </div>
    </section>
  );
}
