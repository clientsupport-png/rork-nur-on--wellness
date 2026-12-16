import { ArrowRight, Clock, Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { toReadableAddress } from "./E2LocationMap";
import { Link } from "react-router-dom";
import { useContent } from "@/cms/public";
import { brand, careNotice, loungeDetails } from "@/content/brand";
import { SHOW_JOURNAL_PAGE, SHOW_LOUNGE_PAGE } from "../featureFlags";
import { E3BrandLogo } from "./E3BrandLogo";

interface E3FooterProps {
  onOpenBooking: () => void;
}

const QUICK_LINKS: readonly ({ label: string; to: string } | { label: string; action: "booking" })[] = [
  { label: "Home", to: "/" },
  { label: "Our philosophy", to: "/about#philosophy" },
  { label: "Our founders", to: "/about#founders" },
  { label: "All services", to: "/services" },
  ...(SHOW_LOUNGE_PAGE ? [{ label: "The Lounge", to: "/lounge" }] : []),
  ...(SHOW_JOURNAL_PAGE ? [{ label: "The Nurion Journal", to: "/blogs" }] : []),
  { label: "Book a consultation", action: "booking" as const },
  { label: "Ask a question", to: "/contact#question" },
];

export function E3Footer({ onOpenBooking }: E3FooterProps) {
  const footer = useContent("footer");
  const navigation = useContent("navigation");

  // Sentence case even when the saved address was typed in capitals.
  const address = (footer.visit[0]?.value || loungeDetails.address)
    .split("\n")
    .map((line) => toReadableAddress(line))
    .join("\n");
  const phoneDisplay = footer.phoneDisplay || loungeDetails.phoneDisplay;
  const email = footer.email || loungeDetails.email;
  const phoneHref = footer.contact[0]?.href || loungeDetails.phoneHref;
  const whatsAppHref = footer.contact[1]?.href || loungeDetails.whatsAppHref;
  const emailHref = footer.contact[2]?.href || (email ? `mailto:${email}` : loungeDetails.emailHref);
  const instagramHref = footer.follow[0]?.href || loungeDetails.social[0].href;
  const bookLabel = navigation.bookLabel || "Book a consultation";

  return (
    <footer className="e3-footer" data-masthead-tone="finale">
      <div className="e3-container">
        <div className="e3-footer__grid">
          {/* Column 1: Brand + Consultation CTA + Social */}
          <div>
            <E3BrandLogo dark />
            <p
              style={{
                marginTop: 18,
                fontSize: 14.5,
                lineHeight: 1.7,
                color: "rgba(250, 248, 243, 0.72)",
                maxWidth: 380,
              }}
            >
              {footer.blurb ||
                "Step into Nurion, a space where beauty, wellness and longevity come together. Discover a more considered approach to caring for how you look, how you feel, how you move and how you age."}
            </p>

            <div style={{ marginTop: 24 }}>
              <button type="button" className="e3-btn e3-btn--white" onClick={onOpenBooking}>
                <span>{bookLabel}</span>
                <ArrowRight size={15} />
              </button>
            </div>

            <div className="e3-social-row">
              <a
                href={instagramHref}
                target="_blank"
                rel="noreferrer"
                className="e3-social-btn"
                aria-label="Follow Nurion on Instagram"
              >
                <Instagram size={17} />
              </a>
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noreferrer"
                className="e3-social-btn"
                aria-label="WhatsApp Concierge"
              >
                <MessageCircle size={17} />
              </a>
              <a
                href={phoneHref}
                className="e3-social-btn"
                aria-label={`Tel: ${phoneDisplay}`}
              >
                <Phone size={16} />
              </a>
              <a
                href={emailHref}
                className="e3-social-btn"
                aria-label={`Email: ${email}`}
              >
                <Mail size={16} />
              </a>
            </div>
          </div>

          {/* Column 2: Quick links (2-column dashed list) */}
          <div>
            <h3 className="e3-footer__heading">{footer.linksHeading || "About Nurion"}</h3>
            <div className="e3-footer__links">
              {QUICK_LINKS.map((item) =>
                "action" in item ? (
                  <button
                    key={item.label}
                    type="button"
                    className="e3-footer__link"
                    onClick={onOpenBooking}
                    style={{
                      background: "none",
                      border: 0,
                      padding: 0,
                      font: "inherit",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    {bookLabel}
                  </button>
                ) : (
                  <Link key={item.label} to={item.to} className="e3-footer__link">
                    {item.label}
                  </Link>
                ),
              )}
            </div>
          </div>

          {/* Column 3: Contact & Dwarka Lounge */}
          <div>
            <h3 className="e3-footer__heading">{footer.loungeHeading || "Dwarka Lounge"}</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 14 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <MapPin size={16} style={{ color: "var(--e3-gold)", marginTop: 3, flexShrink: 0 }} />
                <span style={{ whiteSpace: "pre-line", color: "rgba(250, 248, 243, 0.82)" }}>
                  {address}
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Clock size={15} style={{ color: "var(--e3-gold)", flexShrink: 0 }} />
                <span style={{ color: "rgba(250, 248, 243, 0.82)" }}>Open {loungeDetails.hours}</span>
              </div>

              <a
                href={phoneHref}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  color: "#faf8f3",
                  fontWeight: 500,
                }}
              >
                <Phone size={15} style={{ color: "var(--e3-gold)", flexShrink: 0 }} />
                <span>Tel: {phoneDisplay}</span>
              </a>

              <a
                href={whatsAppHref}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  color: "rgba(250, 248, 243, 0.86)",
                }}
              >
                <MessageCircle size={15} style={{ color: "var(--e3-gold)", flexShrink: 0 }} />
                <span>{footer.whatsAppLabel || "WhatsApp Concierge"}</span>
              </a>

              <a
                href={emailHref}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  color: "rgba(250, 248, 243, 0.86)",
                }}
              >
                <Mail size={15} style={{ color: "var(--e3-gold)", flexShrink: 0 }} />
                <span>{email}</span>
              </a>

              <Link
                to="/contact#locations"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: "var(--e3-gold)",
                  fontSize: 13,
                  marginTop: 4,
                }}
              >
                <span>{footer.mapCta || "View Map"}</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        <div className="e3-footer__bottom">
          <p
            style={{
              fontSize: 13,
              lineHeight: 1.65,
              color: "rgba(250, 248, 243, 0.58)",
              margin: 0,
            }}
          >
            {careNotice}
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              fontSize: 12.5,
              color: "rgba(250, 248, 243, 0.58)",
              paddingBottom: 38,
            }}
          >
            <span>
              © {new Date().getFullYear()} {brand.name} · {brand.descriptor} · {footer.location || brand.location}
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
              <Link to="/">Home</Link>
              <Link to="/about">About Us</Link>
              <Link to="/services">Services</Link>
              {SHOW_LOUNGE_PAGE ? <Link to="/lounge">The Lounge</Link> : null}
              {SHOW_JOURNAL_PAGE ? <Link to="/blogs">The Nurion Journal</Link> : null}
              <Link to="/contact">Contact &amp; Directions</Link>
              <button
                type="button"
                onClick={onOpenBooking}
                style={{
                  background: "none",
                  border: 0,
                  padding: 0,
                  font: "inherit",
                  color: "inherit",
                  cursor: "pointer",
                }}
              >
                {bookLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
