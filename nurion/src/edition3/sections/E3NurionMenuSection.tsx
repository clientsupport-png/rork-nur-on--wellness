import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { prefersReducedMotion } from "@/lib/env";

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

const CATEGORY_BY_ID = new Map<string, MenuCategory>(
  MENU_CATEGORIES.map((category) => [category.id, category]),
);

const MENU_PROMISES = [
  "Consultation first",
  "Doctor-led care",
  "Plans in writing",
] as const;

const SLOT_ANGLES = [-8, -1, 9] as const;
const FLIGHT_DURATION_MS = 540;

interface FlyingCardState {
  key: number;
  image: string;
  imageAlt: string;
  left: number;
  top: number;
  width: number;
  height: number;
  dx: number;
  dy: number;
  sx: number;
  sy: number;
  fromRotate: number;
}

/**
 * Edition 3 "THE NURION MENU" 3-card interactive editorial section placed directly
 * below the Saisei statement & marquee band.
 * Hovering any side photo in the fanned stack physically flies that photo across
 * into the main center card while the previous main card returns into the vacated slot.
 */
export function E3NurionMenuSection() {
  // order[0] = active main card, order[1..3] = the 3 fanned side slots
  const [order, setOrder] = useState<string[]>(() => MENU_CATEGORIES.map((c) => c.id));
  const [flyingCard, setFlyingCard] = useState<FlyingCardState | null>(null);
  const [arrivingSlot, setArrivingSlot] = useState<{ slot: number; key: number } | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const visualCardRef = useRef<HTMLAnchorElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const lockedSlotRef = useRef<number | null>(null);
  const flightCounterRef = useRef(0);
  const flightTimerRef = useRef<number | null>(null);

  const activeCategory = CATEGORY_BY_ID.get(order[0]) ?? MENU_CATEGORIES[0];
  const fannedCategories = order
    .slice(1, 4)
    .map((id) => CATEGORY_BY_ID.get(id) ?? MENU_CATEGORIES[0]);

  useEffect(() => {
    return () => {
      if (flightTimerRef.current !== null) {
        window.clearTimeout(flightTimerRef.current);
      }
    };
  }, []);

  // Run GPU Web Animations API flight whenever a new flying card spawns
  useLayoutEffect(() => {
    if (!flyingCard || !flyerRef.current) return;
    const node = flyerRef.current;

    const anim = node.animate(
      [
        {
          transform: `translate3d(${flyingCard.dx}px, ${flyingCard.dy}px, 0) scale(${flyingCard.sx}, ${flyingCard.sy}) rotate(${flyingCard.fromRotate}deg)`,
          borderRadius: "26px",
          boxShadow: "0 16px 34px rgba(34, 19, 10, 0.24)",
        },
        {
          transform: `translate3d(${flyingCard.dx * 0.44}px, ${flyingCard.dy * 0.44 - 24}px, 0) scale(${(flyingCard.sx + 1) * 0.54}, ${(flyingCard.sy + 1) * 0.54}) rotate(${flyingCard.fromRotate * 0.25}deg)`,
          borderRadius: "24px",
          boxShadow: "0 30px 64px rgba(34, 19, 10, 0.3)",
          offset: 0.44,
        },
        {
          transform: "translate3d(0px, 0px, 0) scale(1, 1) rotate(0deg)",
          borderRadius: "24px",
          boxShadow: "0 18px 46px rgba(59, 36, 20, 0.08)",
        },
      ],
      {
        duration: FLIGHT_DURATION_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      },
    );

    return () => {
      anim.cancel();
    };
  }, [flyingCard]);

  const swapSlotToMain = useCallback(
    (slotIdx: number, sourceEl: HTMLElement | null) => {
      if (lockedSlotRef.current === slotIdx) return;
      lockedSlotRef.current = slotIdx;

      const targetId = order[slotIdx + 1];
      const nextCat = CATEGORY_BY_ID.get(targetId);
      if (!nextCat) return;

      const flightKey = ++flightCounterRef.current;

      if (
        !prefersReducedMotion() &&
        sourceEl &&
        gridRef.current &&
        visualCardRef.current
      ) {
        const gridRect = gridRef.current.getBoundingClientRect();
        const fromRect = sourceEl.getBoundingClientRect();
        const toRect = visualCardRef.current.getBoundingClientRect();

        if (toRect.width > 0 && toRect.height > 0 && fromRect.width > 0) {
          const left = toRect.left - gridRect.left;
          const top = toRect.top - gridRect.top;
          const dx =
            fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
          const dy =
            fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
          const sx = fromRect.width / toRect.width;
          const sy = fromRect.height / toRect.height;

          setFlyingCard({
            key: flightKey,
            image: nextCat.image,
            imageAlt: nextCat.imageAlt,
            left,
            top,
            width: toRect.width,
            height: toRect.height,
            dx,
            dy,
            sx,
            sy,
            fromRotate: SLOT_ANGLES[slotIdx] ?? 0,
          });

          if (flightTimerRef.current !== null) {
            window.clearTimeout(flightTimerRef.current);
          }
          flightTimerRef.current = window.setTimeout(() => {
            setFlyingCard((current) => (current?.key === flightKey ? null : current));
          }, FLIGHT_DURATION_MS);
        }
      }

      setArrivingSlot({ slot: slotIdx, key: flightKey });
      setOrder((prev) => {
        const next = [...prev];
        const outgoingMain = next[0];
        next[0] = next[slotIdx + 1];
        next[slotIdx + 1] = outgoingMain;
        return next;
      });
    },
    [order],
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
        <div ref={gridRef} className="e3-nmenu__grid">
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
            ref={visualCardRef}
            to={activeCategory.href}
            className={`e3-nmenu__card e3-nmenu__card--visual${flyingCard ? " is-receiving" : ""}`}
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

          {/* Card 3 (Right): Hover-Driven 3-Photo Fanned Stack + Category Description */}
          <article className="e3-nmenu__card e3-nmenu__card--stack">
            <div className="e3-nmenu__fan" role="group" aria-label="Hover a card to feature it">
              {fannedCategories.map((cat, idx) => {
                const isArriving = arrivingSlot?.slot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse" || e.pointerType === "pen") {
                        swapSlotToMain(idx, e.currentTarget);
                      }
                    }}
                    onPointerLeave={() => {
                      if (lockedSlotRef.current === idx) {
                        lockedSlotRef.current = null;
                      }
                    }}
                    onPointerUp={(e) => {
                      if (e.pointerType === "touch") {
                        lockedSlotRef.current = null;
                        swapSlotToMain(idx, e.currentTarget);
                      }
                    }}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) {
                        lockedSlotRef.current = null;
                        swapSlotToMain(idx, e.currentTarget);
                      }
                    }}
                    className={`e3-nmenu__fan-item e3-nmenu__fan-item--${idx}`}
                    aria-label={`Preview ${cat.num} ${cat.name}`}
                    title={`Hover to view ${cat.num} ${cat.name}`}
                  >
                    <img
                      key={isArriving ? `${cat.id}-${arrivingSlot.key}` : cat.id}
                      src={cat.image}
                      alt={cat.imageAlt}
                      className={`e3-nmenu__fan-img${isArriving ? " is-arriving" : ""}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                );
              })}
            </div>

            <div className="e3-nmenu__stack-copy">
              <p key={activeCategory.id} className="e3-nmenu__stack-desc">
                {activeCategory.description}
              </p>
            </div>
          </article>

          {/* GPU FLIP Flying Photo Layer (glides physically from side fan -> main card) */}
          {flyingCard ? (
            <div
              key={flyingCard.key}
              ref={flyerRef}
              className="e3-nmenu__flyer"
              style={{
                left: `${flyingCard.left}px`,
                top: `${flyingCard.top}px`,
                width: `${flyingCard.width}px`,
                height: `${flyingCard.height}px`,
              }}
              aria-hidden="true"
            >
              <img
                src={flyingCard.image}
                alt=""
                className="e3-nmenu__flyer-img"
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
