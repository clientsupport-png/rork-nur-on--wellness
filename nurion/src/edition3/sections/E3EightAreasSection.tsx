import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

interface AreaCardItem {
  num: string;
  title: string;
  description: string;
  href: string;
  image?: string;
  imageAlt?: string;
  imagePosition?: string;
}

const PHOTO_CARDS: { longevity: AreaCardItem; movement: AreaCardItem } = {
  longevity: {
    num: "04",
    title: "Longevity and restoration",
    description:
      "Far-infrared heat, cold immersion, PEMF, red-light photobiomodulation and hyperbaric oxygen. Oxygen follows medical screening.",
    href: "/services/category/wellness-restoration",
    image: "/images/e3-pin-infrared-sauna-v1.webp",
    imageAlt: "Warm cedar far-infrared sauna suite at NURION",
  },
  movement: {
    num: "06",
    title: "Movement",
    description:
      "Posture and movement assessment first. Then reformer Pilates, yoga and strength, programmed by our physio.",
    href: "/services/category/movement-recovery",
    image: "/images/category-movement-client-v1.webp",
    imageAlt: "Guided reformer Pilates and studio movement session at NURION",
  },
};

const CENTER_CARDS: readonly AreaCardItem[] = [
  {
    num: "02",
    title: "Hair and scalp",
    description:
      "Digital scalp analysis first. Then growth-factor therapy and Korean scalp protocols, prescribed by our doctor.",
    href: "/services/category/hair-scalp",
  },
  {
    num: "03",
    title: "Body",
    description:
      "Body composition scan first: fat, muscle and water. Then radiofrequency, focused ultrasound and cavitation, in a planned course.",
    href: "/services/category/body-performance",
  },
];

const BOTTOM_CARDS: readonly AreaCardItem[] = [
  {
    num: "05",
    title: "Ayurveda and rituals",
    description:
      "Constitution assessment first. Then warm-oil therapy and Shirodhara, set by our Ayurveda practitioner.",
    href: "/services/category/ayurveda-holistic",
    image: "/images/eight-areas-ayurveda.jpg",
    imageAlt: "Warm herbal Ayurvedic oil poured into open palm",
    imagePosition: "44% 58%",
  },
  {
    num: "07",
    title: "Mother care",
    description:
      "Individual physio assessment first. Then guided sessions through pregnancy and after birth.",
    href: "/services/body-movement/prenatal-wellness",
    image: "/images/eight-areas-mother-care.jpg",
    imageAlt: "Expectant mother practicing gentle prenatal movement",
    imagePosition: "50% 38%",
  },
  {
    num: "08",
    title: "The Nurion Salon",
    description: "Senior stylists, ammonia-free colour, nails and bridal care.",
    href: "/services/category/hair-scalp",
    image: "/images/eight-areas-salon.jpg",
    imageAlt: "Senior stylist finishing luminous salon hair waves",
    imagePosition: "62% 36%",
  },
];

/**
 * Edition 3 "EIGHT AREAS OF CARE" asymmetric editorial bento section directly below
 * "THE NURION MENU", featuring tall frosted-glass photo cards, stacked ivory clinical
 * cards, and three circular-thumbnail specialty cards.
 */
export function E3EightAreasSection() {
  return (
    <section
      id="areas-of-care"
      className="e3-areas is-opaque"
      data-scene="daylight"
      aria-labelledby="eight-areas-title"
    >
      <div className="e3-areas__wrap">
        <header className="e3-areas__head">
          <div className="e3-areas__head-left">
            <span className="e3-areas__pill">Eight areas of care</span>
            <h2 id="eight-areas-title" className="e3-areas__title">
              First, we understand you.
              <em className="e3-areas__title-accent">Then we treat.</em>
            </h2>
          </div>

          <p className="e3-areas__aside">
            Every area begins with an assessment of you. What we find decides your plan.
          </p>
        </header>

        {/* Top Asymmetric 3-Column Bento: Tall Photo | 2 Stacked Ivory | Tall Photo */}
        <div className="e3-areas__top-grid">
          {/* Left Tall Photo Card: 04 Longevity and restoration */}
          <Link
            to={PHOTO_CARDS.longevity.href}
            className="e3-areas__photo-card"
            aria-label={`${PHOTO_CARDS.longevity.num} ${PHOTO_CARDS.longevity.title}`}
          >
            <img
              src={PHOTO_CARDS.longevity.image}
              alt={PHOTO_CARDS.longevity.imageAlt}
              className="e3-areas__photo-img"
              loading="lazy"
              decoding="async"
            />
            <div className="e3-areas__glass-panel">
              <span className="e3-areas__num">{PHOTO_CARDS.longevity.num}</span>
              <h3 className="e3-areas__card-title">{PHOTO_CARDS.longevity.title}</h3>
              <p className="e3-areas__card-desc">{PHOTO_CARDS.longevity.description}</p>
            </div>
          </Link>

          {/* Center Stacked Ivory Cards: 02 Hair and scalp, 03 Body */}
          <div className="e3-areas__center-stack">
            {CENTER_CARDS.map((card) => (
              <Link
                key={card.num}
                to={card.href}
                className="e3-areas__text-card"
                aria-label={`${card.num} ${card.title}`}
              >
                <div className="e3-areas__text-top">
                  <span className="e3-areas__num">{card.num}</span>
                  <h3 className="e3-areas__card-title">{card.title}</h3>
                </div>
                <p className="e3-areas__card-desc">{card.description}</p>
              </Link>
            ))}
          </div>

          {/* Right Tall Photo Card: 06 Movement */}
          <Link
            to={PHOTO_CARDS.movement.href}
            className="e3-areas__photo-card e3-areas__photo-card--movement"
            aria-label={`${PHOTO_CARDS.movement.num} ${PHOTO_CARDS.movement.title}`}
          >
            <img
              src={PHOTO_CARDS.movement.image}
              alt={PHOTO_CARDS.movement.imageAlt}
              className="e3-areas__photo-img e3-areas__photo-img--movement"
              loading="lazy"
              decoding="async"
            />
            <div className="e3-areas__glass-panel e3-areas__glass-panel--has-cta">
              <span className="e3-areas__num">{PHOTO_CARDS.movement.num}</span>
              <h3 className="e3-areas__card-title">{PHOTO_CARDS.movement.title}</h3>
              <p className="e3-areas__card-desc">{PHOTO_CARDS.movement.description}</p>
              <span className="e3-areas__circle-arrow" aria-hidden="true">
                <ArrowUpRight size={16} strokeWidth={1.85} />
              </span>
            </div>
          </Link>
        </div>

        {/* Bottom 3 Equal-Width Circular-Thumbnail Cards: 05, 07, 08 */}
        <div className="e3-areas__bottom-grid">
          {BOTTOM_CARDS.map((card) => (
            <Link
              key={card.num}
              to={card.href}
              className="e3-areas__mini-card"
              aria-label={`${card.num} ${card.title}`}
            >
              <span className="e3-areas__thumb-wrap">
                <img
                  src={card.image}
                  alt={card.imageAlt}
                  className="e3-areas__thumb-img"
                  style={card.imagePosition ? { objectPosition: card.imagePosition } : undefined}
                  loading="lazy"
                  decoding="async"
                />
              </span>

              <div className="e3-areas__mini-body">
                <span className="e3-areas__num">{card.num}</span>
                <h3 className="e3-areas__mini-title">{card.title}</h3>
                <p className="e3-areas__mini-desc">{card.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
