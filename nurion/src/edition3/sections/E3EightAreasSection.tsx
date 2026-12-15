import { ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { prefersReducedMotion } from "@/lib/env";
import { gsap, ScrollTrigger } from "@/lib/gsap";

interface AreaCardItem {
  num: string;
  title: string;
  description: string;
  href: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
}

/**
 * All 7 areas paired with "01 Skin" in THE NURION MENU to complete the 8 areas of care.
 * Initial slot mapping matches the reference bento:
 *   [0] Left Tall Photo | [1] Center Top Ivory | [2] Center Bottom Ivory | [3] Right Tall Photo
 *   [4] Bottom Left Circle | [5] Bottom Center Circle | [6] Bottom Right Circle
 */
const INITIAL_AREAS: readonly AreaCardItem[] = [
  {
    num: "04",
    title: "Longevity and restoration",
    description:
      "Far-infrared heat, cold immersion, PEMF, red-light photobiomodulation and hyperbaric oxygen. Oxygen follows medical screening.",
    href: "/services/category/wellness-restoration",
    image: "/images/e3-pin-infrared-sauna-v1.webp",
    imageAlt: "Warm cedar far-infrared sauna suite at NURION",
    imagePosition: "50% 42%",
  },
  {
    num: "02",
    title: "Hair and scalp",
    description:
      "Digital scalp analysis first. Then growth-factor therapy and Korean scalp protocols, prescribed by our doctor.",
    href: "/services/category/hair-scalp",
    image: "/images/eight-areas-hair-scalp.jpg",
    imageAlt: "Botanical steam mist and Korean head spa scalp care at NURION",
    imagePosition: "50% 44%",
  },
  {
    num: "03",
    title: "Body",
    description:
      "Body composition scan first: fat, muscle and water. Then radiofrequency, focused ultrasound and cavitation, in a planned course.",
    href: "/services/category/body-performance",
    image: "/images/eight-areas-body.jpg",
    imageAlt: "Warm non-surgical body sculpting care in a serene NURION suite",
    imagePosition: "50% 42%",
  },
  {
    num: "06",
    title: "Movement",
    description:
      "Posture and movement assessment first. Then reformer Pilates, yoga and strength, programmed by our physio.",
    href: "/services/category/movement-recovery",
    image: "/images/category-movement-client-v1.webp",
    imageAlt: "Guided reformer Pilates and studio movement session at NURION",
    imagePosition: "50% 26%",
  },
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

const ROTATE_INTERVAL_MS = 5000;
const FLIP_DURATION_MS = 760;

/**
 * Edition 3 "EIGHT AREAS OF CARE" asymmetric editorial bento section directly below
 * "THE NURION MENU". Every 5 seconds the 7 cards smoothly FLIP-glide into rotated
 * slots so every area gets featured in the large left and right photo showcases.
 */
export function E3EightAreasSection() {
  const [areas, setAreas] = useState<AreaCardItem[]>(() => [...INITIAL_AREAS]);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  // The slot rotation waits for the entrance, so the two never move a tile at once.
  const [entered, setEntered] = useState(prefersReducedMotion);
  const bentoRef = useRef<HTMLDivElement>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const cardNodesRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect> | null>(null);

  const bindCardNode = useCallback((num: string) => {
    return (node: HTMLElement | null) => {
      if (node) cardNodesRef.current.set(num, node);
      else cardNodesRef.current.delete(num);
    };
  }, []);

  // Only tick the 5s rotation when the section is near/in the viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Entrance: once a fifth of the grid is in view, the tiles rise 36px into place one after
  // another, left to right and top to bottom. Plays once.
  useLayoutEffect(() => {
    const bento = bentoRef.current;
    if (!bento || prefersReducedMotion()) return undefined;
    const tiles = Array.from(cardNodesRef.current.values())
      .map((node) => ({ node, rect: node.getBoundingClientRect() }))
      .sort((a, b) => (Math.abs(a.rect.top - b.rect.top) > 8 ? a.rect.top - b.rect.top : a.rect.left - b.rect.left))
      .map((item) => item.node);
    if (tiles.length === 0) return undefined;

    // The tiles' own hover transition would fight the tween frame by frame.
    bento.classList.add("is-entering");
    gsap.set(tiles, { opacity: 0, y: 36 });
    let tween: gsap.core.Tween | null = null;
    const settle = () => {
      gsap.set(tiles, { clearProps: "opacity,transform" });
      bento.classList.remove("is-entering");
    };
    const trigger = ScrollTrigger.create({
      trigger: bento,
      start: () => `top+=${Math.round(bento.offsetHeight * 0.2)} bottom`,
      once: true,
      onEnter: () => {
        tween = gsap.to(tiles, {
          opacity: 1,
          y: 0,
          duration: 0.8,
          stagger: 0.08,
          ease: "power3.out",
          onComplete: () => {
            settle();
            setEntered(true);
          },
        });
      },
    });
    return () => {
      trigger.kill();
      tween?.kill();
      settle();
    };
  }, []);

  // Rotate card slots every 5 seconds so every area gets a turn in the big left & right boxes
  useEffect(() => {
    if (paused || !inView || !entered || prefersReducedMotion()) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      // Record current screen positions before state updates (FLIP: First)
      const snapshot = new Map<string, DOMRect>();
      cardNodesRef.current.forEach((node, key) => {
        snapshot.set(key, node.getBoundingClientRect());
      });
      prevRectsRef.current = snapshot;

      setAreas((prev) => {
        const last = prev[prev.length - 1];
        return [last, ...prev.slice(0, prev.length - 1)];
      });
    }, ROTATE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [paused, inView, entered]);

  // FLIP: Last -> Invert -> Play smooth physical glide between bento positions
  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (!prevRects || prefersReducedMotion()) return;
    prevRectsRef.current = null;

    cardNodesRef.current.forEach((node, key) => {
      const from = prevRects.get(key);
      if (!from) return;
      const to = node.getBoundingClientRect();
      if (to.width <= 0 || to.height <= 0) return;

      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const sx = from.width / to.width;
      const sy = from.height / to.height;

      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01) return;

      node.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
            opacity: 0.86,
          },
          {
            transform: "translate3d(0px, 0px, 0) scale(1, 1)",
            opacity: 1,
          },
        ],
        {
          duration: FLIP_DURATION_MS,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    });
  }, [areas]);

  const leftFeatured = areas[0];
  const centerCards = [areas[1], areas[2]];
  const rightFeatured = areas[3];
  const bottomCards = [areas[4], areas[5], areas[6]];

  return (
    <section
      ref={sectionRef}
      id="areas-of-care"
      className="e3-areas is-opaque"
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

        <div
          ref={bentoRef}
          className="e3-areas__bento"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          {/* Top Asymmetric 3-Column Bento: Tall Photo | 2 Stacked Ivory | Tall Photo */}
          <div className="e3-areas__top-grid">
            {/* Left Tall Featured Photo Card */}
            <Link
              key={leftFeatured.num}
              ref={bindCardNode(leftFeatured.num)}
              to={leftFeatured.href}
              className="e3-areas__photo-card"
              aria-label={`${leftFeatured.num} ${leftFeatured.title}`}
            >
              <img
                src={leftFeatured.image}
                alt={leftFeatured.imageAlt}
                className="e3-areas__photo-img"
                style={
                  leftFeatured.imagePosition
                    ? { objectPosition: leftFeatured.imagePosition }
                    : undefined
                }
                loading="lazy"
                decoding="async"
              />
              <div className="e3-areas__glass-panel">
                <span className="e3-areas__num">{leftFeatured.num}</span>
                <h3 className="e3-areas__card-title">{leftFeatured.title}</h3>
                <p className="e3-areas__card-desc">{leftFeatured.description}</p>
              </div>
            </Link>

            {/* Center 2 Stacked Ivory Cards (with horizontal photo between title and body) */}
            <div className="e3-areas__center-stack">
              {centerCards.map((card) => (
                <Link
                  key={card.num}
                  ref={bindCardNode(card.num)}
                  to={card.href}
                  className="e3-areas__text-card"
                  aria-label={`${card.num} ${card.title}`}
                >
                  <div className="e3-areas__text-top">
                    <span className="e3-areas__num">{card.num}</span>
                    <h3 className="e3-areas__card-title">{card.title}</h3>
                  </div>

                  <span className="e3-areas__mid-photo">
                    <img
                      src={card.image}
                      alt={card.imageAlt}
                      className="e3-areas__mid-img"
                      style={card.imagePosition ? { objectPosition: card.imagePosition } : undefined}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>

                  <p className="e3-areas__card-desc">{card.description}</p>
                </Link>
              ))}
            </div>

            {/* Right Tall Featured Photo Card */}
            <Link
              key={rightFeatured.num}
              ref={bindCardNode(rightFeatured.num)}
              to={rightFeatured.href}
              className="e3-areas__photo-card e3-areas__photo-card--movement"
              aria-label={`${rightFeatured.num} ${rightFeatured.title}`}
            >
              <img
                src={rightFeatured.image}
                alt={rightFeatured.imageAlt}
                className="e3-areas__photo-img e3-areas__photo-img--movement"
                style={
                  rightFeatured.imagePosition
                    ? { objectPosition: rightFeatured.imagePosition }
                    : undefined
                }
                loading="lazy"
                decoding="async"
              />
              <div className="e3-areas__glass-panel e3-areas__glass-panel--has-cta">
                <span className="e3-areas__num">{rightFeatured.num}</span>
                <h3 className="e3-areas__card-title">{rightFeatured.title}</h3>
                <p className="e3-areas__card-desc">{rightFeatured.description}</p>
                <span className="e3-areas__circle-arrow" aria-hidden="true">
                  <ArrowUpRight size={16} strokeWidth={1.85} />
                </span>
              </div>
            </Link>
          </div>

          {/* Bottom 3 Equal-Width Circular-Thumbnail Cards */}
          <div className="e3-areas__bottom-grid">
            {bottomCards.map((card) => (
              <Link
                key={card.num}
                ref={bindCardNode(card.num)}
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
      </div>
    </section>
  );
}
