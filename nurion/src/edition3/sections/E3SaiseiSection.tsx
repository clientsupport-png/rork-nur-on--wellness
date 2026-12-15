import { ArrowRight } from "lucide-react";

interface E3SaiseiSectionProps {
  onOpenBooking: () => void;
}

const MARQUEE_ITEMS: readonly string[] = [
  "Mul-gwang HydraFacial",
  "Hikari Pico Clear",
  "Yuki Silk",
  "Private Reformer",
  "Seoul Head Spa",
  "Infrared Onsen",
  "Nordic Fire & Ice",
  "Shirodhara",
  "BodySure Sculpt",
  "Power Suit",
];

/**
 * Edition 3 Saisei Editorial Statement + Marquee Band directly below the Hero.
 * Uses the site's original live WebGL2 moving water backdrop (identical to The NURÍON
 * Journal via `var(--water-open)`), paired with the centered Saisei (再生) emblem
 * watermark, frosted label pill, editorial headline, outlined consult CTA, and marquee.
 */
export function E3SaiseiSection({ onOpenBooking }: E3SaiseiSectionProps) {
  return (
    <section
      className="e3-saisei"
      data-scene="daylight"
      aria-labelledby="saisei-statement-heading"
    >
      <div className="e3-saisei__depth-scrim" aria-hidden="true" />

      <div className="e3-saisei__stage">
        <div className="e3-saisei__content">
          <span className="e3-saisei__pill">Saisei · 再生</span>

          <h2 id="saisei-statement-heading" className="e3-saisei__headline">
            Saisei means regeneration. Not a new you, but the same you, restored. Skin, hair, body
            and rest, cared for in one calm place.
          </h2>

          <button
            type="button"
            className="e3-saisei__btn"
            onClick={onOpenBooking}
          >
            <span>Book a Saisei Consult</span>
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom Translucent Marquee Strip */}
      <div className="e3-saisei__marquee" aria-label="Featured NURION treatments">
        <div className="e3-saisei__marquee-track">
          {[0, 1].map((dup) => (
            <ul
              key={dup}
              className="e3-saisei__marquee-list"
              aria-hidden={dup === 1 || undefined}
            >
              {MARQUEE_ITEMS.map((item) => (
                <li key={`${dup}-${item}`} className="e3-saisei__marquee-item">
                  <span>{item}</span>
                  <span className="e3-saisei__marquee-dot" aria-hidden="true">
                    •
                  </span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
