import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";

import { useSectionScrollProgress } from "../motion/useSectionScrollProgress";

interface PairingCard {
  id: string;
  title: string;
  line: string;
  meta: string;
  details: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
  href: string;
}

const PAIRINGS: readonly PairingCard[] = [
  {
    id: "seoul-glass-skin",
    title: "Seoul Glass Skin Ritual",
    line: "Water-glow facial, red light and a drip.",
    meta: "90 min · 3 modalities",
    details:
      "Mul-gwang hydro-exfoliation clears and deeply hydrates, followed by 633nm red-light photobiomodulation and a doctor-prescribed vitamin infusion for luminous skin with zero downtime.",
    image: "/images/e3-pin-glass-skin-editorial-v1.webp",
    imageAlt: "Luminous glass skin portrait after Seoul Glass Skin Ritual",
    imagePosition: "50% 20%",
    href: "/services/category/facials-peels",
  },
  {
    id: "nordic-recovery-circuit",
    title: "Nordic Recovery Circuit",
    line: "Sauna, cold plunge and the Onsen Cocoon.",
    meta: "75 min · Thermal contrast",
    details:
      "Alternates cedar far-infrared heat with guided cold-plunge immersion, finishing inside the Onsen Cocoon to calm inflammation, deepen sleep and restore circulation.",
    image: "/images/e3-service-cold-plunge-v1.webp",
    imageAlt: "Guest immersed in the Nordic cold plunge bath at NURION",
    imagePosition: "50% 18%",
    href: "/services/category/wellness-restoration",
  },
  {
    id: "kerala-deep-restore",
    title: "Kerala Deep Restore",
    line: "Warm-oil massage and Shirodhara.",
    meta: "90 min · Ayurveda ritual",
    details:
      "Begins with dosha-matched warm herbal oil Abhyanga to release deep muscular holding, concluding with continuous forehead Shirodhara to quiet a restless nervous system.",
    image: "/images/nurion-menu-rest.jpg",
    imageAlt: "Traditional warm herbal oil Shirodhara treatment at NURION",
    imagePosition: "50% 44%",
    href: "/services/category/ayurveda-holistic",
  },
];

/**
 * Edition 3 "OUR FAVOURITE PAIRINGS" 3-card editorial showcase placed directly
 * below "HOW WE WORK · THE SAISEI METHOD". Hovering a card smoothly expands its
 * frosted glass tray upward to reveal duration, modality sequence, and ritual notes.
 */
export function E3FavouritePairingsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionScrollProgress(sectionRef, { enterOffset: 0.1, enterSpan: 0.86 });

  return (
    <section
      ref={sectionRef}
      id="favourite-pairings"
      className="e3-pairings is-opaque"
      data-scene="daylight"
      aria-labelledby="favourite-pairings-title"
    >
      <div className="e3-pairings__wrap">
        <header className="e3-pairings__head">
          <div className="e3-pairings__head-left">
            <span className="e3-pairings__pill">Our favourite pairings</span>
            <h2 id="favourite-pairings-title" className="e3-pairings__title">
              Treatments that{" "}
              <em className="e3-pairings__title-accent">belong together.</em>
            </h2>
          </div>

          <Link to="/services" className="e3-pairings__cta">
            <span>See all rituals</span>
            <span className="e3-pairings__cta-circle" aria-hidden="true">
              <ArrowRight size={15} strokeWidth={1.85} />
            </span>
          </Link>
        </header>

        <div className="e3-pairings__grid">
          {PAIRINGS.map((card) => (
            <Link
              key={card.id}
              to={card.href}
              className="e3-pairings__card"
              aria-label={`${card.title} — ${card.line}`}
            >
              <img
                src={card.image}
                alt={card.imageAlt}
                className="e3-pairings__img"
                style={{ objectPosition: card.imagePosition }}
                loading="lazy"
                decoding="async"
              />
              <div className="e3-pairings__glass">
                <h3 className="e3-pairings__card-title">{card.title}</h3>
                <p className="e3-pairings__card-line">{card.line}</p>

                <div className="e3-pairings__extra" aria-hidden="false">
                  <div className="e3-pairings__extra-inner">
                    <span className="e3-pairings__meta">{card.meta}</span>
                    <p className="e3-pairings__details">{card.details}</p>
                    <span className="e3-pairings__more-link">
                      <span>Explore ritual</span>
                      <ArrowRight size={13} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
