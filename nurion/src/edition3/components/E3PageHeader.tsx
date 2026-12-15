import type { ReactNode } from "react";

import { SiteImage } from "@/cms/public";
import type { MediaSlot } from "@/cms/registry";
import { conceptSources, environmentRooms, type ConceptImage } from "@/content/imagery";

import { E3ScatterHeading } from "./E3ScatterHeading";
import { E3ScrambleText } from "./E3ScrambleText";

interface E3PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  image?: ConceptImage;
  slot?: MediaSlot;
  src?: string;
  objectPosition?: string;
  children?: ReactNode;
}

export function E3PageHeader({
  eyebrow,
  title,
  image = environmentRooms[0].wide,
  slot,
  src,
  objectPosition,
  children,
}: E3PageHeaderProps) {
  const sources = conceptSources(image);

  return (
    <section className="e3-page-header e3-page-header--with-image">
      <div className="e3-page-header__frame">
        <div className="e3-page-header__media" aria-hidden="true">
          {src ? (
            <img
              src={src}
              alt=""
              className="e3-page-header__img"
              style={{ objectPosition: objectPosition ?? "50% 50%" }}
              loading="eager"
              decoding="async"
            />
          ) : slot ? (
            <SiteImage
              image={image}
              slot={{
                ...slot,
                focus: slot.url ? slot.focus : (image.focus ?? slot.focus),
              }}
              alt=""
              className="e3-page-header__img"
              sizes="100vw"
              loading="eager"
              decoding="async"
            />
          ) : (
            <img
              key={sources.src}
              src={sources.src}
              srcSet={sources.srcSet}
              sizes="100vw"
              alt=""
              className="e3-page-header__img"
              style={image.focus ? { objectPosition: image.focus } : undefined}
              loading="eager"
              decoding="async"
            />
          )}
          <div className="e3-page-header__scrim" />
        </div>

        <div className="e3-container">
          <div className="e3-bracket-box">
            <span className="e3-bracket-corner e3-bracket-corner--tl" aria-hidden="true" />
            <span className="e3-bracket-corner e3-bracket-corner--tr" aria-hidden="true" />
            <span className="e3-bracket-corner e3-bracket-corner--bl" aria-hidden="true" />
            <span className="e3-bracket-corner e3-bracket-corner--br" aria-hidden="true" />

            <div className="e3-pill-eyebrow">
              <span className="e3-card__badge-dot" aria-hidden="true" />
              <E3ScrambleText
                text={eyebrow}
                trigger="mount"
                replayOnHover
                duration={680}
                delay={80}
              />
            </div>

            {typeof title === "string" ? (
              <E3ScatterHeading
                as="h1"
                className="e3-page-h1"
                text={title}
                mode="reveal"
                scale={0.82}
              />
            ) : (
              <h1 className="e3-page-h1 e3-page-h1--enter">{title}</h1>
            )}

            <div className="e3-diamond-divider" aria-hidden="true">
              <span className="e3-diamond-divider__gem" />
            </div>

            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
