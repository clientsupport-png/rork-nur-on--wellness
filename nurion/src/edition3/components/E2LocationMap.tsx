import { ArrowUpRight } from "lucide-react";

import { SiteImage, useContent } from "@/cms/public";
import { aboutImage } from "@/content/imagery";

import "../styles/E2LocationMap.css";
import { useE3Booking } from "./E3BookingContext";
import { E2Reveal } from "./E2Reveal";

const AREA_QUERY = "Sector 12B, Dwarka, New Delhi, India";
export const GOOGLE_MAP_EMBED =
  "https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1sSector+12B,+Dwarka,+New+Delhi,+India!6i15";
/** "NO.58, SECOND FLOOR" reads as shouting in a sentence; set it in sentence-style capitals. */
export function toReadableAddress(value: string) {
  const letters = value.replace(/[^A-Za-z]/g, "");
  if (!letters || letters !== letters.toUpperCase()) return value;
  return value
    .toLowerCase()
    .replace(/(^|[\s,\-(])([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase())
    .replace(/\bNo\.\s*(\d)/g, "No. $1");
}

/** Last word of the heading carries the serif italic accent, as in the brand type guideline. */
function splitAccent(heading: string) {
  const trimmed = heading.trim();
  const cut = trimmed.lastIndexOf(" ");
  if (cut < 0) return { lead: "", accent: trimmed };
  return { lead: trimmed.slice(0, cut), accent: trimmed.slice(cut + 1) };
}

export const GOOGLE_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(AREA_QUERY)}`;

export function E2LocationMap() {
  const { openBooking } = useE3Booking();
  const about = useContent("about");
  const aboutPage = useContent("about-page");
  const footer = useContent("footer");
  const singleLineAddress = toReadableAddress(
    (footer.visit[0]?.value || "No. 58, Second Floor, Sector 12-B, Dwarka, New Delhi").replace(/\s*\n+\s*/g, ", "),
  );
  const heading = splitAccent(aboutPage.locationHeading || "Our Dwarka lounge.");

  return (
    <section id="locations" className="e2-atlas" aria-labelledby="e2-locations-title">
      {/* Centered Editorial Header Band */}
      <div className="e2-atlas__header">
        <div className="e2-container">
          <E2Reveal className="e2-atlas__head-inner">
            <span className="e2-atlas__pill">Visit us</span>
            <h2 id="e2-locations-title" className="e2-atlas__heading">
              {heading.lead ? `${heading.lead} ` : null}
              <em className="e2-atlas__heading-accent">{heading.accent}</em>
            </h2>
            <p className="e2-atlas__sub">
              Discover a calmer pace at {singleLineAddress}.
            </p>
          </E2Reveal>
        </div>
      </div>

      {/* Full-Screen Live Google Map + Floating Destination Card */}
      <div className="e2-atlas__stage">
        <div className="e2-atlas__viewport">
          <iframe
            className="e2-atlas__iframe"
            title="Google Maps of Nurion Beauty and Longevity Lounge in Sector 12B, Dwarka, New Delhi"
            src={GOOGLE_MAP_EMBED}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>

        {/* Floating White Editorial Destination Card (Right Side on Desktop, Overlapping Below on Mobile) */}
        <aside className="e2-atlas__card" aria-label="Nurion Lounge location details">
          <div className="e2-atlas__card-media">
            <SiteImage
              image={aboutImage}
              slot={{
                ...about.image,
                focus: about.image.url ? about.image.focus : "50% 34%",
              }}
              sizes="(min-width: 960px) 320px, 90vw"
              className="e2-atlas__card-img"
            />
          </div>

          <div className="e2-atlas__card-body">
            <p className="e2-atlas__card-kicker">{(footer.location || "Dwarka, New Delhi").toUpperCase()}</p>
            <h3 className="e2-atlas__card-title">
              Where beauty <em className="e2-atlas__heading-accent">meets longevity.</em>
            </h3>
            <p className="e2-atlas__card-desc">
              {singleLineAddress}. Aesthetics, Pilates, recovery and Ayurveda under one roof.
            </p>

            <div className="e2-atlas__card-actions">
              <a
                href={GOOGLE_MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="e2-atlas__card-cta"
              >
                <span>{footer.mapCta || "Get directions"}</span>
                <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" />
              </a>

              <button
                type="button"
                className="e2-atlas__card-secondary"
                onClick={() => openBooking({ heading: "Book a consultation" })}
                style={{
                  background: "none",
                  borderTop: 0,
                  borderRight: 0,
                  borderLeft: 0,
                  paddingTop: 0,
                  paddingRight: 0,
                  paddingLeft: 0,
                  cursor: "pointer",
                }}
              >
                Book a visit
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
