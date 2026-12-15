import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

interface MenuCategory {
  id: string;
  num: string;
  name: string;
  image: string;
  imageAlt: string;
  description: string;
  href: string;
}

const MENU_CATEGORIES: readonly MenuCategory[] = [
  {
    id: "skin",
    num: "01",
    name: "Skin",
    image: "/images/nurion-menu-skin.jpg",
    imageAlt: "Clinical glowing HydraFacial care at NURION",
    description:
      "Facials, lasers and regenerative care, chosen after we read your skin with Hada Mapping.",
    href: "/services/category/facials-peels",
  },
  {
    id: "hair",
    num: "02",
    name: "Hair",
    image: "/images/nurion-menu-hair.jpg",
    imageAlt: "Seoul Head Spa botanical mist and scalp cleansing ritual",
    description:
      "Seoul Head Spa, magnified scalp analysis and clinician-guided hair restoration rituals.",
    href: "/services/category/hair-scalp",
  },
  {
    id: "body",
    num: "03",
    name: "Body",
    image: "/images/nurion-menu-body.jpg",
    imageAlt: "Precision clinical laser and body care treatment",
    description:
      "Laser care, BodySure Sculpt and composition-guided body treatments in private suites.",
    href: "/services/category/body-performance",
  },
  {
    id: "ayurveda",
    num: "04",
    name: "Rest",
    image: "/images/nurion-menu-rest.jpg",
    imageAlt: "Traditional warm herbal oil Shirodhara restoration ritual",
    description:
      "Shirodhara, infrared onsen warmth and quiet recovery rituals paced around your nervous system.",
    href: "/services/category/ayurveda-holistic",
  },
];

const MENU_PROMISES = [
  "Consultation first",
  "Doctor-led care",
  "Plans in writing",
] as const;

/**
 * Edition 3 "THE NURION MENU" 3-card interactive editorial section placed directly
 * below the Saisei statement & marquee band.
 */
export function E3NurionMenuSection() {
  const [activeId, setActiveId] = useState<string>(MENU_CATEGORIES[0].id);

  const activeCategory =
    MENU_CATEGORIES.find((cat) => cat.id === activeId) ?? MENU_CATEGORIES[0];
  const fannedCategories = MENU_CATEGORIES.filter((cat) => cat.id !== activeCategory.id).slice(
    0,
    3,
  );

  return (
    <section
      className="e3-nmenu is-opaque"
      data-scene="daylight"
      aria-labelledby="nurion-menu-title"
    >
      <div className="e3-nmenu__depth-scrim" aria-hidden="true" />
      <div className="e3-nmenu__wrap">
        {/* Top Row: Pill Eyebrow + Mixed Sans/Italic Serif Heading */}
        <header className="e3-nmenu__head">
          <span className="e3-nmenu__pill">The Nurion menu</span>
          <h2 id="nurion-menu-title" className="e3-nmenu__title">
            Everything you need to feel well,{" "}
            <em className="e3-nmenu__title-accent">in one place.</em>
          </h2>
        </header>

        {/* 3-Card Editorial Showcase Grid */}
        <div className="e3-nmenu__grid">
          {/* Card 1 (Left): Brand Summary + 3 Checkmarks + Explore CTA */}
          <article className="e3-nmenu__card e3-nmenu__card--intro">
            <div>
              <span className="e3-nmenu__icon-badge" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20V11" />
                  <path d="M12 13C12 8.8 15.2 6 19 6c0 4-2.8 7-7 7Z" />
                  <path d="M12 15C12 11.4 9.2 9 5.5 9c0 3.6 2.5 6 6.5 6Z" />
                </svg>
              </span>

              <p className="e3-nmenu__lead">
                One menu, under one roof. Wellness, recovery and aesthetics, with a full salon, and
                a plan that fits your skin, body and goals.
              </p>

              <ul className="e3-nmenu__checks" role="list">
                {MENU_PROMISES.map((label) => (
                  <li key={label} className="e3-nmenu__check-item">
                    <CheckCircle2 size={15} strokeWidth={1.7} aria-hidden="true" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="e3-nmenu__cta-row">
              <Link to="/services" className="e3-nmenu__cta-pill">
                Explore the menu
              </Link>
              <Link
                to="/services"
                className="e3-nmenu__cta-circle"
                aria-label="Explore the full NURION menu"
              >
                <ArrowUpRight size={18} strokeWidth={1.85} aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Card 2 (Center): Full-Bleed Active Category Photo + Frosted Glass Badge */}
          <Link
            to={activeCategory.href}
            className="e3-nmenu__card e3-nmenu__card--visual"
            aria-label={`Explore ${activeCategory.name} treatments`}
          >
            {MENU_CATEGORIES.map((cat) => (
              <img
                key={cat.id}
                src={cat.image}
                alt={cat.imageAlt}
                className={`e3-nmenu__visual-img${cat.id === activeCategory.id ? " is-active" : ""}`}
                loading="lazy"
                decoding="async"
              />
            ))}
            <span key={activeCategory.id} className="e3-nmenu__visual-pill">
              <span className="e3-nmenu__visual-num">{activeCategory.num}</span>
              <span className="e3-nmenu__visual-name">{activeCategory.name}</span>
            </span>
          </Link>

          {/* Card 3 (Right): Interactive 3-Photo Fanned Stack + Category Description */}
          <article className="e3-nmenu__card e3-nmenu__card--stack">
            <div className="e3-nmenu__fan" role="group" aria-label="Switch menu category preview">
              {fannedCategories.map((cat, idx) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveId(cat.id)}
                  className={`e3-nmenu__fan-item e3-nmenu__fan-item--${idx}`}
                  aria-label={`Preview ${cat.num} ${cat.name}`}
                  title={`Preview ${cat.num} ${cat.name}`}
                >
                  <img
                    src={cat.image}
                    alt={cat.imageAlt}
                    className="e3-nmenu__fan-img"
                    loading="lazy"
                    decoding="async"
                  />
                </button>
              ))}
            </div>

            <div className="e3-nmenu__stack-copy">
              <p key={activeCategory.id} className="e3-nmenu__stack-desc">
                {activeCategory.description}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
