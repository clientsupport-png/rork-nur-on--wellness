import { BookVisit } from "@/components/BookVisit";
import { Emblem } from "@/components/Logo";
import { useContent } from "@/cms/public";
import { E3Reveal } from "@/edition3/components/E3Reveal";
import { E3ScatterHeading } from "@/edition3/components/E3ScatterHeading";
import { E3ScrambleText } from "@/edition3/components/E3ScrambleText";

export function Philosophy() {
  const { copy } = useContent("renewal");
  const hero = useContent("hero");
  const symbol = useContent("meaning");
  return (
    <section id="philosophy" className="renewal is-opaque" data-scene="daylight" aria-labelledby="renewal-title">
      <div className="wrap renewal__inner">
        <E3ScatterHeading
          as="h1"
          id="renewal-title"
          className="title renewal__title"
          text={hero.title.join(" ")}
          mode="scroll"
          scale={1}
        />
        <E3Reveal delay={60}>
          <p className="renewal__copy">{copy}</p>
        </E3Reveal>
        <E3Reveal delay={130}>
          <div id="meaning" className="renewal__symbol">
            <details>
              <summary>
                <Emblem className="renewal__emblem" />
                <E3ScrambleText
                  text={`${symbol.label} · ${symbol.name}`}
                  trigger="view"
                  replayOnHover
                  duration={760}
                />
              </summary>
              <p>{symbol.beats.map((beat) => `${beat.glyph} (${beat.reading}) — ${beat.word}`).join(" ")}</p>
            </details>
          </div>
        </E3Reveal>
        <E3Reveal delay={180}>
          <BookVisit />
        </E3Reveal>
      </div>
    </section>
  );
}
