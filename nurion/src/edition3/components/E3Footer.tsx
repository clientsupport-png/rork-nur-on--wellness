import { ArrowRight, Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { brand, careNotice, imageryNotice, loungeDetails } from "@/content/brand";
import { E3BrandLogo } from "./E3BrandLogo";

interface E3FooterProps {
  onOpenBooking: () => void;
}

const QUICK_LINKS: readonly ({ label: string; to: string } | { label: string; action: "booking" })[] = [
  { label: "Our Philosophy", to: "/about#philosophy" },
  { label: "Our Founders", to: "/about#founders" },
  { label: "All Services", to: "/services" },
  { label: "The Lounge", to: "/lounge" },
  { label: "The NURÍON Journal", to: "/blogs" },
  { label: "Book a Consultation", action: "booking" },
  { label: "Ask a Question", to: "/contact#question" },
];

export function E3Footer({ onOpenBooking }: E3FooterProps) {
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
              Step into NURÍON, a space where beauty, wellness and longevity come together. Discover a
              more considered approach to caring for how you look, how you feel, how you move and how
              you age.
            </p>

            <div style={{ marginTop: 24 }}>
              <button type="button" className="e3-btn e3-btn--white" onClick={onOpenBooking}>
                <span>Book a Consultation</span>
                <ArrowRight size={15} />
              </button>
            </div>

            <div className="e3-social-row">
              <a
                href={loungeDetails.social[0].href}
                target="_blank"
                rel="noreferrer"
                className="e3-social-btn"
                aria-label="Follow NURION on Instagram"
              >
                <Instagram size={17} />
              </a>
              <a
                href={loungeDetails.whatsAppHref}
                target="_blank"
                rel="noreferrer"
                className="e3-social-btn"
                aria-label="WhatsApp Concierge"
              >
                <MessageCircle size={17} />
              </a>
              <a
                href={loungeDetails.phoneHref}
                className="e3-social-btn"
                aria-label={`Tel: ${loungeDetails.phoneDisplay}`}
              >
                <Phone size={16} />
              </a>
              <a
                href={loungeDetails.emailHref}
                className="e3-social-btn"
                aria-label={`Email: ${loungeDetails.email}`}
              >
                <Mail size={16} />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links (2-column dashed list) */}
          <div>
            <h3 className="e3-footer__heading">About NURÍON</h3>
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
                    {item.label}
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
            <h3 className="e3-footer__heading">Dwarka Lounge</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 14 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <MapPin size={16} style={{ color: "var(--e3-gold)", marginTop: 3, flexShrink: 0 }} />
                <span style={{ whiteSpace: "pre-line", color: "rgba(250, 248, 243, 0.82)" }}>
                  {loungeDetails.address}
                </span>
              </div>

              <a
                href={loungeDetails.phoneHref}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  color: "#faf8f3",
                  fontWeight: 500,
                }}
              >
                <Phone size={15} style={{ color: "var(--e3-gold)", flexShrink: 0 }} />
                <span>Tel: {loungeDetails.phoneDisplay}</span>
              </a>

              <a
                href={loungeDetails.whatsAppHref}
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
                <span>WhatsApp Concierge</span>
              </a>

              <a
                href={loungeDetails.emailHref}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 10,
                  color: "rgba(250, 248, 243, 0.86)",
                }}
              >
                <Mail size={15} style={{ color: "var(--e3-gold)", flexShrink: 0 }} />
                <span>{loungeDetails.email}</span>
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
                <span>View Map</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        <div className="e3-footer__bottom">
          <p
            style={{
              fontSize: 12,
              lineHeight: 1.65,
              color: "rgba(250, 248, 243, 0.54)",
              margin: 0,
            }}
          >
            {careNotice} {imageryNotice}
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
              © {new Date().getFullYear()} {brand.name} · {brand.descriptor} · {brand.location}
            </span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>
              <Link to="/services">Services</Link>
              <Link to="/lounge">The Lounge</Link>
              <Link to="/blogs">The NURÍON Journal</Link>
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
                Book a Consultation
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
