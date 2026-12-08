import type { CSSProperties } from "react";
import { SiteImage, useContent } from "@/cms/public";
import { journalImages } from "@/content/imagery";

const SCATTER = [
  [[-0.7, -0.55, -8], [0.5, 0.38, 7]],
  [[-0.4, 0.55, -6], [0.22, -0.62, 8], [0.54, 0.41, -7]],
] as const;

export function E3ScatterWords({ style }: { style: CSSProperties }) {
  const aboutPage = useContent("about-page");
  const titleLines = aboutPage.scatterTitle;
  const headline = titleLines.join(" ");

  return (
    <section className="about-layer about-values" style={style} id="values" aria-labelledby="values-title">
      <div className="about-inset about-values__inner">
        <div className="about-values__lead" data-about-motion="ink">
          <p className="t-label">{aboutPage.scatterLabel}</p>
          <h2 className="about-title" id="values-title">
            <span className="sr-only">{headline}</span>
            <span className="about-values__headline" aria-hidden="true">
              {titleLines.map((line, lineIndex) => (
                <span className="about-values__line" key={`${lineIndex}-${line}`}>
                  {line.split(" ").map((word, index) => {
                    const [x, y, rotate] = SCATTER[lineIndex]?.[index] ?? [0, 0, 0];
                    const motion = { "--word-x": `${x}em`, "--word-y": `${y}em`, "--word-turn": `${rotate}deg` } as CSSProperties;
                    return <span className="about-values__word" key={index} data-about-word="" style={motion}>{word}</span>;
                  })}
                </span>
              ))}
            </span>
          </h2>
          <p className="about-copy">{aboutPage.scatterBody}</p>
          <p className="about-values__aside">{aboutPage.scatterAside}</p>
        </div>
        <div className="about-values__image">
          <SiteImage image={journalImages.petal} slot={aboutPage.scatterImage} sizes="(min-width: 760px) 33vw, 90vw" loading="lazy" decoding="async" />
        </div>
        <dl className="about-values__notes">
          {aboutPage.scatterNotes.map(({ name, line }, idx) => (
            <div key={`${idx}-${name}`}><dt>{name}</dt><dd>{line}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}
