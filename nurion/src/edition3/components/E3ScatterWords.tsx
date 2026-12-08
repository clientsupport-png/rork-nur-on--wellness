import type { CSSProperties } from "react";
import { SiteImage } from "@/cms/public";
import { ideas, philosophy, values } from "@/content/brand";
import { journalImages } from "@/content/imagery";
import { localSlot } from "@/content/visit";

const HEADLINE = values.title.join(" ");
const SCATTER = [
  [[-0.7, -0.55, -8], [0.5, 0.38, 7]],
  [[-0.4, 0.55, -6], [0.22, -0.62, 8], [0.54, 0.41, -7]],
] as const;
const NOTES = [...values.items, ideas[0], ideas[2]];

export function E3ScatterWords({ style }: { style: CSSProperties }) {
  return (
    <section className="about-layer about-values" style={style} id="values" aria-labelledby="values-title">
      <div className="about-inset about-values__inner">
        <div className="about-values__lead" data-about-motion="ink">
          <p className="t-label">{values.label}</p>
          <h2 className="about-title" id="values-title">
            <span className="sr-only">{HEADLINE}</span>
            <span className="about-values__headline" aria-hidden="true">
              {values.title.map((line, lineIndex) => (
                <span className="about-values__line" key={line}>
                  {line.split(" ").map((word, index) => {
                    const [x, y, rotate] = SCATTER[lineIndex]?.[index] ?? [0, 0, 0];
                    const motion = { "--word-x": `${x}em`, "--word-y": `${y}em`, "--word-turn": `${rotate}deg` } as CSSProperties;
                    return <span className="about-values__word" key={index} data-about-word="" style={motion}>{word}</span>;
                  })}
                </span>
              ))}
            </span>
          </h2>
          <p className="about-copy">{philosophy.manifesto[0]} {philosophy.manifesto[1]}</p>
          <p className="about-values__aside">{philosophy.manifesto[2]}</p>
        </div>
        <div className="about-values__image">
          <SiteImage image={journalImages.petal} slot={localSlot(journalImages.petal)} sizes="(min-width: 760px) 33vw, 90vw" loading="lazy" decoding="async" />
        </div>
        <dl className="about-values__notes">
          {NOTES.map(({ name, line }) => <div key={name}><dt>{name}</dt><dd>{line}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}
