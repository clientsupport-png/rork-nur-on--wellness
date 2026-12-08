import { Button } from "@/components/Button";
import { Picture } from "@/components/Picture";
import { useContent } from "@/cms/public";

import { E3Reveal } from "../components/E3Reveal";
import { E3ScatterHeading } from "../components/E3ScatterHeading";
import { E3ScrambleText } from "../components/E3ScrambleText";
import { e3JournalHeroImage } from "../e3ServiceMedia";

export function E3JournalSection() {
  const journal = useContent("journal");
  return (
    <section id="journal" className="journal is-opaque" data-scene="daylight" aria-labelledby="journal-title">
      <div className="journal__grid wrap">
        <E3Reveal variant="veil">
          <Picture
            className="journal__pic"
            image={e3JournalHeroImage}
            slot={journal.images.water}
            ratio="1 / 1"
            sizes="(min-width: 760px) 46vw, 92vw"
            drift={0}
          />
        </E3Reveal>
        <div className="journal__intro">
          <p className="t-label">
            <E3ScrambleText text={journal.eyebrow || "Editorial Guides"} trigger="view" replayOnHover duration={720} />
          </p>
          <E3ScatterHeading
            as="h2"
            id="journal-title"
            className="title title--m"
            text={journal.label}
            mode="scroll"
            scale={0.9}
          />
          <E3Reveal delay={90}>
            <p className="journal__lead">
              {journal.lead ||
                "Step into the world of NURÍON, where considered aesthetics meets everyday movement and restorative calm. The NURÍON Journal shares plain-spoken guides, practical questions to bring to your first consultation, and grounded perspectives on skin, heat, cold and habits."}
            </p>
            <Button variant="outline" href="/blogs">
              {journal.cta || "Discover The NURÍON Journal"}
            </Button>
          </E3Reveal>
        </div>
      </div>
    </section>
  );
}
