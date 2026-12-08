import "@fontsource/cormorant-garamond/600.css";

import { ArrowUpRight } from "lucide-react";

import { SiteImage, useContent } from "@/cms/public";
import { aboutImage } from "@/content/imagery";

import "../styles/E2LocationMap.css";
import { useE3Booking } from "./E3BookingContext";
import { E2Reveal } from "./E2Reveal";

const AREA_QUERY = "Sector 12B, Dwarka, New Delhi, India";
const GOOGLE_MAP_EMBED =
  "https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1sSector+12B,+Dwarka,+New+Delhi,+India!6i15";
const GOOGLE_MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(AREA_QUERY)}`;

export function E2LocationMap() {
  const { openBooking } = useE3Booking();
  const about = useContent("about");
  const aboutPage = useContent("about-page");
  const footer = useContent("footer");
  const singleLineAddress = (footer.visit[0]?.value || "No. 58, Second Floor, Sector 12-B, Dwarka, New Delhi").replace(/\s*\n+\s*/g, ", ");

  return (
    <section id="locations" className="e2-atlas" aria-labelledby="e2-locations-title">
      {/* Centered Editorial Header Band */}
      <div className="e2-atlas__header">
        <div className="e2-container">
          <E2Reveal className="e2-atlas__head-inner">
            <h2 id="e2-locations-title" className="e2-atlas__heading">
              {aboutPage.locationHeading || "A Sanctuary In Dwarka, New Delhi."}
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
            title="Google Maps of NURION Beauty and Longevity Lounge in Sector 12B, Dwarka, New Delhi"
            src={GOOGLE_MAP_EMBED}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>

        {/* Floating White Editorial Destination Card (Right Side on Desktop, Overlapping Below on Mobile) */}
        <aside className="e2-atlas__card" aria-label="NURION Lounge location details">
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
            <h3 className="e2-atlas__card-title">Where Beauty Meets Longevity</h3>
            <p className="e2-atlas__card-desc">
              {singleLineAddress} — aesthetics, Pilates, recovery and Ayurveda under one roof.
            </p>

            <div className="e2-atlas__card-actions">
              <a
                href={GOOGLE_MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="e2-atlas__card-cta"
              >
                <span>{footer.mapCta || "Get Directions"}</span>
                <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
              </a>

              <button
                type="button"
                className="e2-atlas__card-secondary"
                onClick={() => openBooking({ heading: "Book a Consultation" })}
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
